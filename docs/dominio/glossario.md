# Ninho: glossário

30/11/2026, revisado em 10/12/2026 · Linguagem ubíqua dos bounded contexts, a mesma na interface, no código e nas issues · seção Identidade aprovada no passo 6 da Identidade e família (issue #66, PR #68); as seções da Conciliação de gastos e da Captura seguem em revisão com a Memória de gastos

Cobre a Memória de gastos (Conciliação de gastos e Captura) e a Identidade e família (Identidade, desde 10/12/2026). Migrado do [PRD do módulo](../prd/memoria-de-gastos.md) em 30/11/2026.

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

## Identidade

Termos do [event storming](event-storming-identidade-e-familia.md) e do [canvas](canvas-identidade.md) da Identidade, de 10/12/2026.

| Termo | Significado | No código |
| --- | --- | --- |
| Conta | Quem se autentica no provedor de login, pelo e-mail. Ainda não é membro: uma conta sem família só pode criar uma família ou aceitar um convite. | `ContaId`, `ContaAutenticada` |
| Link mágico | O link de entrada que o provedor de login manda para o e-mail da pessoa. Serve para entrar e para recuperar o acesso (RF-I-05). | `PedirLinkMagico` |
| Código de entrada | Os 6 dígitos que chegam no mesmo e-mail do link mágico, para digitar no Ninho quando o link abre fora dele (RF-I-05, 10/12/2026). | |
| Sessão | O tempo em que a pessoa continua entrada no mesmo aparelho sem pedir outro link (RNF-I-02). É do provedor de login. | |
| Família | A casa que usa o Ninho. Uma conta é membro de uma família só. | `Familia`, `CriarFamilia` → `FamiliaCriada` |
| Membro | Uma conta dentro da família, com papel e perfil. Ativo, removido ou apagado (Ex-membro). | `Membro`, `MembroId` |
| Papel | O que o membro pode fazer: administrador, responsável ou dependente. O administrador é sempre um responsável. | `Papel`, `AlterarPapel` → `PapelAlterado` |
| Administrador | O responsável que cuida dos membros. A família tem sempre pelo menos um. | |
| Convite | O link que o administrador manda para alguém entrar na família, já com o papel. Pendente, usado, cancelado ou vencido (7 dias). | `Convite`, `Convidar` → `ConviteCriado`, `CancelarConvite` → `ConviteCancelado`, `AceitarConvite` → `MembroAdicionado` |
| Removido | O membro que saiu ou foi removido. Perde o acesso na hora, mas continua na família para o nome aparecer no que ele criou. | `RemoverMembro` ou `SairDaFamilia` → `MembroRemovido` |
| Ex-membro | O nome que fica no lugar do membro apagado a pedido (RNF-P-15): e-mail, cor e conta somem, e o que ele criou continua com esse nome (23/12/2026). | `ApagarMembro` → `MembroApagado` |
| Perfil | Nome e cor de um membro. Cada um muda só o próprio. | `Perfil`, `AlterarPerfil` → `PerfilAlterado` |
| Cor | A cor da pessoa na paleta do design system, usada na Agenda. Dois membros ativos não têm a mesma cor. | `Cor` |
| Quem é o membro | A pergunta que cada contexto faz à Identidade a cada pedido: que membro é esse, com que papel e de que família. A resposta pode ser "negado". | `QuemEOMembro` |
| Acesso negado | Pedido recusado por falta de sessão, por membro removido ou por papel. Vai para a auditoria. | `AcessoNegado` |

Evitar: "usuário" (é a conta ou o membro; diga qual), "admin" (é administrador) e "sair" para encerrar a sessão (sair é sair da família; encerrar a sessão é "sair do aparelho").
