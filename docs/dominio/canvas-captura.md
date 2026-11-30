# Bounded Context Canvas: Captura

30/11/2026 · Formato do [Bounded Context Canvas do DDD Crew](https://github.com/ddd-crew/bounded-context-canvas) · Rascunho em revisão · Fase 2

Bounded context próprio desde 30/11/2026: tem linguagem própria, muda quando um banco troca o texto do push e roda num app Android separado. Fontes: [PRD do módulo](../prd/memoria-de-gastos.md) (RF-G-05 a 08), [design doc](../design/memoria-de-gastos-design-doc.md) (fluxo 6.3, D5 e D6) e [mapa de contextos](mapa-de-contextos.md).

## Propósito

Transformar o push de compra dos bancos, que muda sem aviso, numa compra capturada que a Conciliação entende, logo depois da compra, para que a pergunta "O que foi isso?" chegue enquanto a pessoa ainda lembra.

## Classificação estratégica

| Eixo | Valor | Por quê |
| --- | --- | --- |
| Importância | Supporting | Não existe pronto, mas a regra é traduzir texto e não diferencia o Ninho |
| Modelo de negócio | Redução de custo | Tira da família o trabalho de anotar à mão |
| Evolução | Sob medida | Depende dos bancos e dos celulares da família |

## Papel do domínio

- **Gateway:** traduz o formato externo dos bancos para o modelo do Ninho e protege a Conciliação dele.

## Comunicação de entrada

| Quem envia | Mensagem | Tipo |
| --- | --- | --- |
| Apps dos bancos cadastrados (Android) | Notificação de compra | Externo, lido pelo `NotificationListenerService` |
| Administrador (PWA) | Parear o aparelho, revogar o token | Comando |

## Comunicação de saída

| Para quem | Mensagem | Tipo |
| --- | --- | --- |
| Conciliação de gastos | `CompraCapturada` (valor, estabelecimento, meio de pagamento, dono do celular, data e hora, chave) | Evento, cliente-fornecedor: o formato atende ao que a Conciliação precisa |
| Administrador | `NotificacaoNaoLida`, com o texto original e o motivo (RF-G-08) | Evento |

## Linguagem ubíqua

Notificação, app do banco, texto do push, leitor por banco, chave de idempotência, compra capturada, não lida, aparelho pareado. Definições no [glossário](glossario.md).

## Decisões de negócio

1. Lê só as notificações dos apps de banco cadastrados; as outras são ignoradas e não são guardadas (RF-G-05).
2. A mesma notificação recebida duas vezes gera uma captura só (RF-G-06).
3. O que não é compra (saldo, Pix recebido, propaganda) é descartado (RF-G-06).
4. O que não dá para ler vira "não lida", com o motivo, e não é erro (RF-G-08).
5. O texto original some depois de 90 dias (RF-G-08).
6. Sem internet, guarda no aparelho e reenvia na ordem, sem duplicar (RF-G-05).

## Premissas

- O Android permite ler notificações de um app instalado fora da loja (risco de viabilidade no PRD).
- Os bancos mudam o texto do push raramente.

## Métricas de verificação

95% ou mais das compras capturadas e lidas (PRD).

## Perguntas em aberto

- Onde roda o leitor por banco: no app de coleta, com o backend validando o formato (inclinação de 30/11), ou num módulo da Captura no backend. Decide no ADR do D6.
