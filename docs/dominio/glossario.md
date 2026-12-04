# Ninho: glossário

30/11/2026 · Linguagem ubíqua dos bounded contexts, a mesma na interface, no código e nas issues · Rascunho em revisão

Por enquanto cobre a Memória de gastos (Conciliação de gastos e Captura). Migrado do [PRD do módulo](../prd/memoria-de-gastos.md) em 30/11/2026.

Cada termo vale dentro do seu contexto. O mesmo nome em outro contexto pode ter outro sentido (ver "Três palavras testaram as fronteiras" no [mapa estratégico](../ddd/mapa-estrategico.md)).

## Conciliação de gastos

| Termo | Significado | No código |
| --- | --- | --- |
| Anotação | O que a pessoa registrou no Ninho sobre uma compra: valor, o que foi, quem gastou, meio de pagamento, quando. Nasce pendente. | `Anotacao` |
| Anotar | Registrar uma anotação. É o verbo da família. | `Anotar` → `AnotacaoCriada` |
| Pendente, conciliada | Os dois estados de uma anotação. | |
| Conciliar | Confirmar que uma anotação corresponde a um lançamento do software de gestão financeira. | `Conciliar` → `AnotacaoConciliada` |
| Desconciliar | Voltar uma conciliada para pendente, com confirmação. É o único jeito: editar não desconcilia. Na tela, "Voltar para pendente". | `Desconciliar` → `AnotacaoDesconciliada` |
| Lançamento | A linha do software de gestão financeira, que veio do banco. Só existe no Ninho a partir da importação (fase 3); antes disso, a conciliação é a pessoa olhando o software de gestão financeira. | `Lancamento`, `ImportarLancamentos` → `LancamentoRecebido` |
| Meio de pagamento | Cartão de crédito, conta ou dinheiro, com o banco quando houver. Cadastrado pela família com apelidos, sem número de cartão. | `MeioDePagamento` |
| Quem gastou | O responsável que fez a compra. É a mesma pessoa que na Identidade é membro, ligada só pelo id. | |
| Fechamento do mês | O momento em que o administrador termina a classificação do mês e registra o que ficou de fora. Só com zero pendentes. | `FecharMes` → `MesFechado` |
| Reabrir o mês | Voltar a permitir mudanças num mês fechado. Só o administrador. | `ReabrirMes` → `MesReaberto` |
| Não precisa de anotação | Marca que o administrador põe num lançamento importado que não pede anotação (aluguel, condomínio, débito automático, boleto). Sai do denominador da métrica de lançamentos com anotação (RF-G-09, 03/12). | |
| Memória do estabelecimento | O que um estabelecimento costuma ser, aprendido das anotações anteriores e oferecido como sugestão (RF-G-10). O nome normalizado é a identidade, e não muda (03/12). | |
| "O que foi isso?" | A pergunta enviada a quem comprou, logo depois de uma compra capturada. Responder completa a descrição da anotação. | `PerguntaCriada`, `ResponderPergunta` → `PerguntaRespondida` |

Evitar: "lançar" para anotação (é o Lançamento do software de gestão financeira) e "lembrete" (é da Agenda e lembretes).

## Captura

| Termo | Significado | No código |
| --- | --- | --- |
| Notificação | O push do app do banco no celular. Detalhe técnico, não fato de negócio. | |
| App do banco | O app de um banco cadastrado pela família, cujas notificações a Captura lê. As notificações dos outros apps são ignoradas (RF-G-05). | |
| Texto do push | O texto da notificação do banco, como chegou. Guardado por 90 dias e mostrado aos responsáveis quando não é lido (RF-G-08). | |
| Chave de idempotência | O que identifica uma notificação no aparelho, para a mesma notificação recebida duas vezes virar uma captura só (RF-G-06). | |
| Compra capturada | A compra que o app de captura viu numa notificação de banco e traduziu. | `CompraCapturada` |
| Leitor por banco | A tradução do texto de um banco em compra capturada. Versionado. | `leitor_versao` |
| Não lida | Notificação que o leitor não conseguiu traduzir. Vai para os responsáveis com o texto original e o motivo. | `NotificacaoNaoLida` |
| Aparelho pareado | O celular com o app de captura ligado à família por QR code. | |

Evitar: "notificada" para compra (Notificações é outro contexto) e "registrada" (é o que o banco faz, fora do Ninho).
