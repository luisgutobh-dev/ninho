# Bounded Context Canvas: Identidade

10/12/2026 · Formato do [Bounded Context Canvas do DDD Crew](https://github.com/ddd-crew/bounded-context-canvas) · Aprovado pelo mantenedor no passo 6 (issue #66, PR #68); revisão de status em 28/12/2026

Contexto do módulo Identidade e família, o primeiro a chegar à família. Fontes: [PRD do módulo](../prd/identidade-e-familia.md), [mapa estratégico](../ddd/mapa-estrategico.md), [mapa de contextos](mapa-de-contextos.md) e o [event storming do módulo](event-storming-identidade-e-familia.md).

## Propósito

Dizer a todos os outros contextos quem está usando o Ninho, de que família é e com que papel, para que cada pessoa veja e altere só o que o papel dela permite. E deixar o administrador cuidar de quem entra, de que papel tem e de quem sai, sem a família nunca ficar sem administrador.

## Classificação estratégica

| Eixo | Valor | Por quê |
| --- | --- | --- |
| Importância | Generic | Família, membros e papéis são iguais em qualquer app; não diferenciam o Ninho ([mapa estratégico](../ddd/mapa-estrategico.md#subdomínios)) |
| Modelo de negócio | Conformidade | Existe para cumprir a privacidade e a segurança (RNF-P-08, RNF-P-09): o dependente não vê finanças nem consumo |
| Evolução | Commodity no login, produto na família | Link mágico e sessão vêm prontos do provedor de login; família, convite e papéis são um modelo conhecido, feito no Ninho por ser pequeno |

## Papel do domínio

- **Aplicação de regras:** responde a cada pedido, de qualquer contexto, se aquela pessoa pode fazer aquilo (RNF-I-01).
- **Execução:** cuida do ciclo de vida da família: criar, convidar, trocar papel, remover.
- **Gateway:** protege o Ninho do modelo do provedor de login, traduzindo "conta autenticada" em membro.

## Comunicação de entrada

| Quem envia | Mensagem | Tipo | Fase |
| --- | --- | --- | --- |
| Provedor de login | `ContaAutenticada` (id da conta, e-mail) | Evento externo, pela ACL | Walking skeleton |
| Pessoa autenticada sem família | `CriarFamilia`, `AceitarConvite` | Comando | Walking skeleton (criar), MVP (aceitar) |
| Administrador | `Convidar`, `CancelarConvite`, `AlterarPapel`, `RemoverMembro` | Comando | MVP |
| Membro | `AlterarPerfil`, `SairDaFamilia` | Comando | MVP |
| Qualquer contexto | `QuemEOMembro` (sessão → membro, papel, família) | Consulta síncrona, API pública do módulo | Walking skeleton |

## Comunicação de saída

| Para quem | Mensagem | Tipo | Fase |
| --- | --- | --- | --- |
| Qualquer contexto | Resposta de `QuemEOMembro`: MembroId, papel, FamiliaId, ou negado | Consulta; Published Language da Identidade | Walking skeleton |
| Todos os contextos que mostram pessoas | `MembroAdicionado`, `PerfilAlterado`, `MembroRemovido`, `MembroApagado` | Evento público, versionado; para mostrar nome e cor, não para autorizar | MVP |
| Todos os contextos | `PapelAlterado` | Evento público, versionado; informativo | MVP |
| Provedor de login | Encerrar as sessões de uma conta; apagar a conta do membro apagado a pedido (D6) | Comando, pela ACL; reforço do RNF-I-03 | MVP |
| Auditoria | `AcessoNegado` (MembroId, papel, rota) | Evento interno; alimenta a métrica "acesso fora do papel" | Walking skeleton |

## Linguagem ubíqua

Conta, família, membro, papel (administrador, responsável, dependente), convite (pendente, usado, cancelado, vencido), perfil (nome, cor), removido, sessão, link mágico, acesso negado. Definições no [glossário](glossario.md#identidade).

## Agregados e invariantes

Padrão Active Record, como no [mapa estratégico](../ddd/mapa-estrategico.md#padrão-de-lógica-de-negócio-por-contexto): a regra fica no serviço de aplicação, e o agregado marca a fronteira de consistência.

| Agregado (raiz) | Dentro dele | Invariantes |
| --- | --- | --- |
| Família | Nome; Membros (entidade: MembroId, ContaId, Papel, Perfil, estado ativo ou removido); Convites (entidade: token, Papel, vence em, estado) | A família tem sempre pelo menos um administrador ativo (RF-I-03). Administrador é sempre responsável: o Papel tem três valores e não existe dependente administrador (RF-I-03). Uma conta é membro de uma família só (RF-I-01). Cada membro ativo tem uma cor que nenhum outro membro ativo usa (RF-I-06). Um convite serve uma vez e só até vencer (RF-I-02, RNF-I-04). |

| Conceito | Tipo | Identidade ou motivo |
| --- | --- | --- |
| Família | Entidade, raiz | FamiliaId |
| Membro | Entidade | MembroId; continua existindo depois de removido, para o nome continuar resolvível (RF-I-04) |
| Convite | Entidade | Token não adivinhável (RNF-I-04); muda de estado |
| Conta | Referência externa | ContaId do provedor de login; a Identidade não guarda senha nem sessão |
| Papel | Objeto de valor | Administrador, responsável ou dependente |
| Perfil | Objeto de valor | Nome e cor; trocar o perfil troca o valor inteiro |
| Cor | Objeto de valor | Uma da paleta de pessoas do design system (`Main`) |

## Decisões de negócio

1. Só uma pessoa autenticada e sem família cria uma família, e vira administrador (RF-I-01).
2. Só o administrador convida, cancela convite, troca papel e remove (RF-I-02 a 04), também pela API (RNF-I-01).
3. O convite já leva o papel; quem o aceita entra com esse papel, sem ninguém configurar depois (RF-I-02).
4. Convite usado, vencido ou cancelado é recusado sem dizer se a família existe (RNF-I-04).
5. O único administrador não sai, não é removido e não deixa de ser administrador (RF-I-03).
6. Membro removido tem o próximo pedido negado, com ou sem sessão aberta (RF-I-04, RNF-I-03).
7. O que o membro removido criou continua nos outros módulos, com o nome dele (RF-I-04).
8. Cada um altera só o próprio perfil, inclusive o administrador (RF-I-06).
9. Todo pedido sem sessão válida, de membro removido ou fora do papel é negado e registrado (RF-I-05, RNF-I-01). Quem foi removido ainda pode entrar, como conta sem família, para aceitar um convite novo (RF-I-04).

## Premissas

- O provedor de login escolhido no [ADR 0008](../adr/0008-login-com-supabase-auth-atras-da-acl.md) (Supabase Auth) entrega link mágico, sessão de 30 dias e recuperação de acesso sem código do Ninho (risco de viabilidade técnica no PRD).
- O dependente entra sozinho pelo link mágico (risco de usabilidade no PRD).

## Métricas de verificação

As do [PRD do módulo](../prd/identidade-e-familia.md#métricas): as 3 pessoas com conta própria e o papel certo antes de a Memória de gastos entrar, e zero acesso fora do papel.

## Perguntas em aberto

- ~~Apagamento a pedido (RNF-P-15) de um membro que criou coisas nos outros módulos: o nome vira "Ex-membro"?~~ Decidido em 23/12: sim, com e-mail, cor e conta apagados (D6 do [design doc](../design/identidade-e-familia-design-doc.md)).
- ~~Qual provedor de login?~~ Decidido em 24/12: Supabase Auth ([ADR 0008](../adr/0008-login-com-supabase-auth-atras-da-acl.md)).
