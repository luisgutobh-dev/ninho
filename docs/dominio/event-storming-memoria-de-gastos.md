# Event storming: Memória de gastos

30/11/2026 · Big Picture e Process Level, formato do [DDD Crew](https://github.com/ddd-crew/eventstorming-glossary-cheat-sheet) · Rascunho em revisão

Sessão feita pelo mantenedor, a partir do [PRD do módulo](../prd/memoria-de-gastos.md), do [design doc](../design/memoria-de-gastos-design-doc.md) e do [mapa estratégico](../ddd/mapa-estrategico.md). Cobre os contextos Conciliação de gastos e Captura.

## Legenda

| Post-it | Cor | O que é |
| --- | --- | --- |
| Evento de domínio | Laranja | Um fato do negócio, no passado |
| Comando | Azul | Uma intenção, no imperativo |
| Ator | Amarelo | Quem dá o comando |
| Política | Lilás | Uma regra do tipo "sempre que X, faça Y", sem ninguém clicando |
| Sistema externo | Rosa claro | Quem está fora do Ninho |
| Ponto quente | Rosa | Dúvida, risco ou conflito |

## Linha do tempo

```mermaid
flowchart LR
  classDef evento fill:#F9A64A,stroke:#B86E1E,color:#000
  classDef comando fill:#7FB3E8,stroke:#3A6EA5,color:#000
  classDef ator fill:#F7E26B,stroke:#B8A42A,color:#000
  classDef politica fill:#C9A8E8,stroke:#7A55A5,color:#000
  classDef externo fill:#F4C6D7,stroke:#B5738C,color:#000

  banco[Banco]:::externo --> E0[CompraRealizada]:::evento
  E0 -. fase 2 .-> cap[App de captura]:::externo --> E1[CompraCapturada]:::evento
  E1 --> P1[[Sempre que uma compra é capturada, crie a anotação ou junte com a manual]]:::politica --> E2
  A1((Responsável)):::ator --> C1[Anotar]:::comando --> E2[AnotacaoCriada]:::evento
  E2 -. origem capturada .-> P2[[Sempre que uma anotação capturada nasce sem junção, pergunte a quem comprou]]:::politica --> E3[PerguntaCriada]:::evento
  E3 --> P3[[Sempre que uma pergunta é criada, peça o envio a Notificações]]:::politica --> C3[EnviarAviso]:::comando
  A2((Quem comprou)):::ator --> C4[ResponderPergunta]:::comando --> E4[PerguntaRespondida]:::evento
  A3((Administrador)):::ator -. fase 3 .-> C5[ImportarLancamentos]:::comando --> E5[LancamentoRecebido]:::evento
  A1 --> C6[Conciliar]:::comando --> E6[AnotacaoConciliada]:::evento
  A1 --> C10[ExcluirAnotacao]:::comando --> E10[AnotacaoExcluida]:::evento
  A1 --> C7[Desconciliar]:::comando --> E7[AnotacaoDesconciliada]:::evento
  A3 --> C8[FecharMes]:::comando --> E8[MesFechado]:::evento
  A3 --> C9[ReabrirMes]:::comando --> E9[MesReaberto]:::evento
```

## Eventos

| # | Evento | Comando ou política | Ator | Contexto | Fase |
| --- | --- | --- | --- | --- | --- |
| 1 | `CompraRealizada` | Nenhum: acontece no mundo real, fora do Ninho | Quem comprou, no banco | Fora do Ninho | Sempre |
| 2 | `CompraCapturada` | O app de captura lê a notificação do banco | App de captura (sistema) | Captura, entra na Conciliação, que é conformista ([mapa de contextos](mapa-de-contextos.md)) | 2 |
| 3 | `AnotacaoCriada` | `Anotar`, ou a política "sempre que uma compra é capturada, crie a anotação ou junte com a manual parecida" (RF-G-06, RF-G-17) | Responsável (administrador ou Responsável B), ou o sistema na fase 2 | Conciliação | MVP |
| 4 | `PerguntaCriada` | Política "sempre que uma anotação capturada nasce sem junção, pergunte a quem comprou" | Sistema | Conciliação | 2 |
| 5 | `EnviarAviso` (comando, não evento) | Política "sempre que uma pergunta é criada, peça o envio" ([ADR 0003](../adr/0003-notificacoes-recebe-so-comandos.md)) | Sistema | Conciliação → Notificações | 2 |
| 6 | `PerguntaRespondida` | `ResponderPergunta`. Completa a descrição da anotação que nasceu na captura (RF-G-06, RF-G-07) | Quem comprou | Conciliação | 2 |
| 7 | `LancamentoRecebido` | `ImportarLancamentos` | Administrador | Conciliação, software de gestão financeira pela ACL | 3 |
| 8 | `AnotacaoConciliada` | `Conciliar` | Responsável (administrador ou Responsável B) | Conciliação | MVP |
| 9 | `AnotacaoDesconciliada` | `Desconciliar` | Responsável | Conciliação | MVP |
| 10 | `AnotacaoExcluida` | `ExcluirAnotacao`. Antes de fechar, sai a anotação que não corresponde a nenhum lançamento (RF-G-04, RF-G-13) | Responsável | Conciliação | MVP |
| 11 | `MesFechado` | `FecharMes`, que só passa com zero anotações pendentes | Administrador | Conciliação | MVP |
| 12 | `MesReaberto` | `ReabrirMes`. Ao anotar num mês fechado, o app oferece reabrir e o administrador confirma. A Responsável B recebe uma recusa (RF-G-01) | Administrador | Conciliação | MVP |

Na fase 3, a regra "um lançamento casa com uma anotação" passa para o agregado Lançamento, que publica `LancamentoConciliado` ([mapa estratégico](../ddd/mapa-estrategico.md)).

## Decisões da sessão

- Os eventos partem do agregado: `AnotacaoCriada` e `AnotacaoConciliada`, e não `CompraAnotada`. Quem tem estado é a anotação; a compra do mundo real não muda depois que acontece.
- "Lembrete" não entra na Conciliação, porque é termo do contexto Agenda e lembretes.
- A notificação do banco é detalhe técnico. O fato de negócio é `CompraCapturada`. "Notificada" ficaria ambíguo com o contexto Notificações.
- Editar uma anotação conciliada não desfaz a conciliação. Só o comando `Desconciliar` volta a anotação para pendente, e o evento passa de `AnotacaoVoltouAPendente` para `AnotacaoDesconciliada` (PRD RF-G-03 e RF-G-13 ajustados).
- A Responsável B concilia; só o administrador fecha e reabre o mês.
- "Responder depois" segue o PRD (RF-G-07). Responder não cria anotação: completa a que nasceu na captura, e o evento é `PerguntaRespondida`.
- A exclusão de uma anotação sem lançamento é o evento `AnotacaoExcluida`.
- O evento pivô do módulo é `AnotacaoConciliada`.

## Pontos quentes

1. **Conciliada editada continua conciliada (risco aceito em 30/11).** Uma anotação conciliada pode ter o valor ou a data editados e deixar de bater com o lançamento sem que ninguém perceba. Foi aceito porque é difícil decidir automaticamente se uma edição descasa (datas do banco nem sempre são imediatas).
2. **Notificação não lida (fase 2).** Quando o leitor não entende o texto, nasce `NotificacaoNaoLida`, que vai para a tela dos responsáveis (RF-G-08). Não entrou na sessão.
