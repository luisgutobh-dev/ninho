# Ninho: mapa de contextos

30/11/2026, revisado em 10/12/2026 · Formato do [Context Mapping do DDD Crew](https://github.com/ddd-crew/context-mapping) · relações da Identidade aprovadas no passo 6 da Identidade e família (issue #66, PR #68); as da Memória de gastos seguem em revisão com ela

Como os 8 bounded contexts do [mapa estratégico](../ddd/mapa-estrategico.md) se relacionam entre si e com os sistemas externos. Migrado do mapa estratégico em 30/11/2026, quando a Captura virou um bounded context próprio.

A regra que decide cada relação externa: ACL onde protege o core, conformista onde o modelo do outro lado é bom o bastante e o contexto é supporting.

```mermaid
flowchart LR
  subgraph Externos
    BANCOS[Bancos]
    SGF[Software de gestão financeira]
    GCAL[Google Calendar]
    LOGIN[Provedor de login]
  end
  BANCOS -- ACL --> CAP[Captura]
  CAP -- Conformista --> CONC[Conciliação de gastos]
  SGF -- ACL --> CONC
  GCAL -- Conformista --> AGENDA[Agenda e lembretes]
  ROTINA[Rotina] -- Conformista --> DESP[Despensa]
  NOTIF[Notificações] -- OHS + PL --> AGENDA
  NOTIF -- OHS + PL --> CONS[Consumo]
  NOTIF -- OHS + PL --> CONC
  NOTIF -- OHS + PL --> DESP
  LOGIN -- ACL --> IDENT
  IDENT[Identidade] -- OHS + PL --> TODOS((todos os contextos))
```

Identidade e Notificações ficam embaixo porque não conhecem nenhum outro contexto do Ninho e servem todos. A Rotina é upstream da Despensa porque não precisa saber que ela existe.

| Upstream | Downstream | Padrão | Por quê |
| --- | --- | --- | --- |
| Bancos | Captura | ACL | Formatos que mudam sem aviso. A Captura traduz o push em "compra capturada"; o RF-G-08 é a Captura dizendo que não conseguiu traduzir. |
| Captura | Conciliação de gastos | Conformista | Com uma equipe só, cliente-fornecedor não se aplica (é padrão de organização de equipes). A Conciliação aceita a `CompraCapturada` como a Captura publica, e isso não ameaça o core porque o formato já nasceu feito para ele. Com um consumidor só, não é OHS. Exceção consciente à regra "ACL onde protege o core". |
| Software de gestão financeira | Conciliação de gastos | ACL | Alimenta o core (RF-G-09). Se o software for trocado, só a ACL muda. |
| Google Calendar | Agenda e lembretes | Conformista | Contexto supporting e modelo de evento que é quase um padrão da indústria. Vira ACL se a Agenda ganhar regra que o Google não representa. |
| Rotina | Despensa | Conformista | A Despensa chama "adicionar à lista" e escuta "item comprado" como a Rotina publica, ignorando o que não é dela. Cliente-fornecedor não se aplica pelo mesmo motivo da linha Captura → Conciliação: é padrão de negociação entre times, e o Ninho tem uma equipe só. |
| Notificações | Agenda, Consumo, Conciliação, Despensa | OHS + Published Language | Um contrato estável (destinatário, canal, texto, quando) para quatro consumidores. |
| Provedor de login | Identidade | ACL | Link mágico e sessão vêm prontos (RF-I-05, RNF-I-02). A Identidade traduz "conta autenticada" em membro, e trocar de provedor (critério de parada do [PRD do módulo](../prd/identidade-e-familia.md#métricas)) mexe só na ACL. Decidido em 10/12/2026; o provedor é o Supabase Auth ([ADR 0008](../adr/0008-login-com-supabase-auth-atras-da-acl.md)). |
| Identidade | Todos | OHS + Published Language | Cada pedido consulta a Identidade (quem é o membro, papel, família), o que garante a remoção imediata (RNF-I-03). Os eventos públicos `MembroAdicionado`, `PerfilAlterado`, `MembroRemovido` e `MembroApagado` servem para mostrar nome e cor, não para autorizar. Os outros guardam só o id; o membro removido continua resolvível (decidido em 10/12/2026). |

Nenhum Shared Kernel: cada contexto modela "pessoa" e "item" do seu jeito.

**Serviço extraído:** Notificações (decidido em 26/11). É o contexto com mais consumidores e o contrato mais estável, não tem regra de negócio do Ninho e concentra o que justifica um processo separado (fila com atraso, retry, DLQ, entrega idempotente, RNF-P-02). A Agenda continua como módulo do monólito.

