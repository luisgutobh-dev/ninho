# 3. Notificações recebe só o próprio comando

Data: 28/11/2026

## Status

Aceita. Substitui, no [ADR 0002](0002-hospedagem-e-infraestrutura.md), a fila `notificacoes-entregas` assinando eventos dos outros contextos e os eventos `PerguntaCriada`, `LembreteVencido` e `AlertaConsumo` nos tópicos públicos. O resto do ADR 0002 continua valendo.

## Contexto

No ADR 0002, a fila `notificacoes-entregas` assina os tópicos dos outros contextos e recebe os eventos deles: `PerguntaCriada` da Conciliação, `LembreteVencido` da Agenda e `AlertaConsumo` do Consumo. Com isso, Notificações precisa entender o modelo de três contextos (e da Despensa, quando ela avisar que um item acabou), e uma mudança em qualquer um desses eventos quebra Notificações.

O [mapa de DDD](../ddd/mapa-estrategico.md) diz o contrário: Notificações é um contexto genérico com Open Host Service e Published Language, e os outros contextos mandam comandos no contrato dela ("enviar 'o que foi isso?'", "enviar alerta de consumo", "enviar lembrete", "enviar 'item acabou'").

As duas coisas são verdade em níveis diferentes: dentro de cada contexto, o que acontece é um fato (a pergunta foi criada, o lembrete venceu, o alerta disparou). Esse fato gera, no próprio contexto, a intenção de avisar alguém. A pergunta era quem traduz o fato em aviso.

## Decisão

**Cada contexto traduz os próprios eventos em comandos para Notificações. Notificações recebe só o comando dela, na língua dela, e não assina nenhum tópico.**

- Os eventos `PerguntaCriada`, `LembreteVencido` e `AlertaConsumo` passam a ser **internos** aos seus contextos. Um handler no próprio contexto reage a cada um e grava o comando `EnviarAviso` na outbox, na mesma transação.
- **Transporte:** comando tem um destinatário só, então não passa pelo SNS. O relay da outbox envia o comando direto para a fila SQS `notificacoes-entregas` (Standard, com DLQ, as mesmas regras de retry do ADR 0002).
- **Contrato `EnviarAviso`, versão 1**, com o esquema no repositório, compartilhado entre NestJS e Go:

| Campo | O que é |
| --- | --- |
| `id` | Id único do comando, a chave de idempotência da entrega (RNT-08) |
| `versao` | Versão do contrato. Só se adicionam campos; mudança que quebra vira versão 2 |
| `tipoDeAviso` | `lembrete`, `pergunta_gasto`, `alerta_consumo`, `item_acabou`. É a chave das preferências de cada pessoa (RF-N-02) |
| `destinatarios` | Lista de MembroId: quem recebe é decisão do contexto de origem (RF-N-03) |
| `titulo`, `texto` | Já prontos para mostrar, em português. Notificações não monta texto a partir de dados de outro contexto |
| `link` | Para onde o toque leva no PWA (por exemplo, a pergunta da compra) |
| `urgente` | Fura o horário de silêncio (RF-N-04), como no vazamento |
| `expiraEm` | Opcional. Depois disso, não entrega mais (um lembrete que já passou) |
| `origem` | Contexto e id de correlação, para o histórico (RF-N-06) e para a resposta voltar ao contexto certo |

- **Tópicos:** ficam só os eventos que têm consumidor em outro contexto. `ninho-conciliacao` publica `CompraCapturada` (lida pela própria Conciliação, que é a ACL da captura) e `LancamentoConciliado`. `ninho-consumo` publica `LeituraRegistrada`. O tópico `ninho-agenda` sai, porque não sobra nenhum evento público da Agenda. `ninho-rotina` e `ninho-despensa` não mudam.
- **Respostas** (a pessoa respondeu "o que foi isso?" ou marcou o lembrete como "feito") não passam por Notificações: vão do PWA direto à API do contexto dono, pelo `link`.

## Consequências

- Notificações fica genérica de verdade: um contexto novo que queira avisar alguém só precisa mandar `EnviarAviso`, sem mudança em Notificações.
- Os eventos internos dos contextos mudam de formato livremente, sem contrato a manter.
- O texto do aviso passa a ser responsabilidade de cada contexto. É mais código nos contextos e um pouco de repetição, em troca de nenhum acoplamento de modelo.
- O número de filas e o cálculo de polling do ADR 0002 não mudam (as mesmas 5 filas), e sai um tópico SNS.
- Na versão simplificada, o comando vai para a tabela de jobs no Postgres, com o mesmo contrato.
