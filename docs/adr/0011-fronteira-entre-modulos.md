# 11. Cada módulo do monólito expõe só a sua pasta pública, e o dependency-cruiser garante a fronteira

Data: 10/12/2026

## Status

Aceita em 24/12/2026 (issue #70)

## Contexto

O Ninho é um monólito modular NestJS com um módulo por bounded context, hexagonal dentro de cada um (RNT-01, RNT-02; adaptação do passo 7 em [processos.md](../processos.md)). Todos rodam no mesmo processo e usam o mesmo Postgres, então nada impede, a não ser uma regra, que um módulo importe o domínio de outro ou leia as tabelas dele. O RNT-20 pede que o build quebre quando isso acontecer. Falta dizer qual é a fronteira, como os módulos conversam através dela e como ela é verificada. A Memória de gastos é o primeiro módulo a cruzar uma fronteira: a Conciliação pergunta à Identidade quem é o membro.

Forças em jogo:

- **Já decidido no domínio** (10/12/2026, [mapa de contextos](../dominio/mapa-de-contextos.md)): a Identidade é OHS com Published Language. Cada pedido de qualquer módulo consulta a Identidade (`QuemEOMembro`), de forma síncrona, para garantir a remoção imediata (RNF-I-03); os eventos públicos `MembroAdicionado`, `PerfilAlterado` e `MembroRemovido` servem para mostrar nome e cor, não para autorizar. Os outros módulos guardam só o id do membro. Não há Shared Kernel.
- **Captura e Conciliação** só se ligam pelo evento `CompraCapturada` ([design doc da Memória de gastos](../design/memoria-de-gastos-design-doc.md#módulo-captura-fase-2), conformista).
- **Eventos** saem pela outbox, com formato versionado (`tipo`, `versao`, `id`, `ocorridoEm`, `dados`), e o contrato fica no repositório ([ADR 0002](0002-hospedagem-e-infraestrutura.md), RNT-07). Notificações recebe só comandos ([ADR 0003](0003-notificacoes-recebe-so-comandos.md)) e vai virar serviço em Go (RNT-11): o contrato dela já precisa ser independente do código NestJS.
- **Ferramenta já prevista:** fitness functions no dependency-cruiser (adaptação do passo 10 em [processos.md](../processos.md)).
- **Agentes escrevem a maior parte do código** e tendem a importar o que estiver à mão. A fronteira precisa ser verificada no CI, não só descrita.
- **Acesso a dados:** o [ADR 0010](0010-acesso-a-dados-com-prisma.md) usa o Prisma, com um arquivo de esquema por módulo e um cliente único.

## Alternativas consideradas

| Opção | Prós | Contras |
| --- | --- | --- |
| **Pasta `publica/` por módulo, com regras do dependency-cruiser no CI** | Uma regra simples ("de outro módulo, só `publica/`"); a ferramenta já está prevista; um repositório e um build só; a pasta pública é a Published Language em código | A fronteira vive numa configuração, não no empacotamento; o módulo continua podendo ser importado inteiro se a regra for desligada |
| Um pacote do workspace (pnpm) por módulo, com o campo `exports` | A fronteira é do próprio Node: o que não está em `exports` não resolve | Build, testes, `tsconfig` e versão para cada um dos módulos; mais configuração do que o tamanho do Ninho pede; o dependency-cruiser continua necessário para o domínio |
| Nx com `enforce-module-boundaries` | Regras por etiqueta, grafo e cache de build prontos | Uma ferramenta grande só para isso; reorganiza o repositório em torno do Nx |
| Só eventos entre módulos, sem chamada síncrona | Acoplamento mínimo; prepara a extração de qualquer módulo | Contraria a decisão de consultar a Identidade a cada pedido; obriga cada módulo a manter cópia de membro e papel, que é justamente o que o RNF-I-03 evita |
| Só convenção, sem verificação | Nada a configurar | Não atende o RNT-20; a primeira importação "rápida" de um agente passa |

## Decisão

**Cada módulo expõe aos outros só a sua pasta `publica/`. Entre módulos há duas formas de conversa: consulta síncrona a uma interface da `publica/`, ou evento pela outbox. Cada módulo é dono das suas tabelas, num esquema Postgres próprio. O dependency-cruiser verifica as regras no CI.** (Escolha do mantenedor em 10/12/2026.)

### Estrutura

```
src/
  modulos/
    identidade/
      publica/        interfaces das consultas (QuemEOMembro), tipos da Published Language,
                      eventos e comandos públicos; só tipos e tokens de injeção, sem implementação
      dominio/
      aplicacao/
      adaptadores/
        entrada/      controllers e a implementação das consultas públicas
        saida/
      identidade.module.ts   exporta só os provedores das consultas públicas
    conciliacao/
      ...
  plataforma/         código técnico sem domínio nem módulo: logs, configuração
    postgres/         conexão, contexto de transação e o relay genérico das outboxes
```

### Regras

| Regra | O que proíbe |
| --- | --- |
| Fronteira | Um módulo importar de outro qualquer coisa fora de `publica/` |
| Pública sem implementação | `publica/` importar `dominio/`, `aplicacao/` ou `adaptadores/` do próprio módulo (ela só declara) |
| Domínio limpo | `dominio/` importar framework, ORM, `plataforma/` ou outro módulo |
| Aplicação sem adaptador | `aplicacao/` importar `adaptadores/` ([ADR 0007](0007-ordem-de-desenvolvimento-de-cada-card.md)) |
| Plataforma neutra | `plataforma/` importar qualquer módulo (os módulos usam a plataforma, nunca o contrário) |
| ORM contido | O cliente do Prisma fora de `adaptadores/saida/` e de `plataforma/postgres/` ([ADR 0010](0010-acesso-a-dados-com-prisma.md)) |

### Como os módulos conversam

- **Consulta síncrona:** o módulo que pergunta declara a própria porta (por exemplo, `Membros` na Conciliação), e o adaptador de saída dele chama a interface da `publica/` do outro, no mesmo processo. O tipo que atravessa é o da Published Language, e o adaptador o traduz para o modelo de quem pergunta. Hoje, só a Identidade oferece consulta pública.
- **Evento:** o módulo grava o evento na própria outbox (uma tabela no esquema dele, pelo adaptador de saída), na mesma transação da mudança, com o formato do ADR 0002 e o tipo declarado em `publica/eventos/`. O relay genérico da `plataforma/postgres/` lê as outboxes, entrega aos assinantes no próprio processo e, quando a mensageria entrar (fase 2), publica no SNS. Quem assina grava o id da mensagem processada no próprio esquema (RNT-08).
- **Comando para Notificações:** pelo contrato público de Notificações (ADR 0003), já escrito como esquema independente da linguagem, porque o outro lado vai ser Go.
- **Sessão do pedido:** a Identidade registra um guard global do NestJS, em `identidade/adaptadores/entrada/`, que repassa o token à ACL do [ADR 0008](0008-login-com-supabase-auth-atras-da-acl.md) (é ela que valida) e põe a resposta de `QuemEOMembro` (membro, papel, família, ou negado) no contexto do pedido. Os outros módulos não importam o guard: leem o contexto pelo tipo declarado em `identidade/publica/`. O caso de uso confere o papel de novo antes da regra (design doc, seção 10).

### Dados

- Cada módulo tem um esquema Postgres com o nome dele (`identidade`, `conciliacao`, …) e só lê e grava nele. Nenhuma chave estrangeira, consulta ou junção atravessa esquemas: a referência a outro módulo é só o id (por exemplo, `quem_gastou_id` guarda um MembroId sem chave estrangeira).
- A outbox e as mensagens processadas de cada módulo ficam no esquema dele, como as outras tabelas (design doc, seção 5).
- Nenhum desses esquemas fica exposto pela API de dados do Supabase ([ADR 0008](0008-login-com-supabase-auth-atras-da-acl.md)).

## Consequências

- A fronteira é verificada a cada PR, e o erro do dependency-cruiser diz qual regra quebrou: é o harness que os agentes precisam (RNT-20).
- Extrair um módulo (como Notificações, RNT-11) é trocar a implementação da `publica/` por um cliente HTTP ou por mensagens; quem consome não muda.
- A consulta à Identidade em todo pedido é uma chamada em processo, sem rede. O custo é o acoplamento em tempo de execução: se a Identidade falhar, nenhum módulo atende. Isso é aceito, porque sem saber o papel nenhum pedido pode ser atendido mesmo.
- Sem chave estrangeira entre esquemas, o banco não impede um id de membro inexistente. A remoção não apaga o membro (o removido continua resolvível, decisão de 10/12/2026), então o id guardado continua válido. O apagamento a pedido (RNF-P-15) ainda é pergunta aberta no [canvas da Identidade](../dominio/canvas-identidade.md) e, quando for decidido, precisa dizer o que acontece com esses ids.
- Passa a ser obrigatório: as seis regras no `.dependency-cruiser.cjs` desde a fundação, com um teste que prova que cada uma falha quando violada; os modelos do Prisma de cada módulo restritos ao esquema Postgres dele; e o design doc de cada módulo listando o que vai na `publica/` dele.
- Risco aceito: uma consulta SQL escrita à mão, ou um repositório usando um modelo de outro módulo no cliente único do Prisma, pode atravessar esquemas sem o dependency-cruiser ver. A revisão do PR e um teste que dá a cada módulo um usuário do banco só com acesso ao próprio esquema ficam como reforço a avaliar na fundação.

**Revisar quando:** algum módulo precisar de uma consulta síncrona a outro que não seja a Identidade (é sinal de fronteira errada ou de que falta um evento); a configuração do dependency-cruiser ficar maior que o ganho; ou um segundo serviço além de Notificações for extraído.
