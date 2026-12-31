# Processo de construção do Ninho

Processo: [pipedev](https://github.com/luisgutobh-dev/pipedev/blob/main/processo/processo.md) · versão 2.7.1

O Ninho segue o pipedev, o processo de construção que fica num repositório próprio para servir a qualquer projeto. Os passos, os portões, as skills e os agentes estão lá; este arquivo guarda só o que é do Ninho: os módulos, as adaptações e onde estamos. **Quando os dois divergem, vale a adaptação daqui.** Ao trabalhar num passo, o agente lê as adaptações e o "Onde estamos" daqui e a seção desse passo no processo (skill `pipedev:processo`).

Quando a prática mudar um passo, uma skill, um artefato ou um portão, a mudança entra aqui como adaptação, no mesmo PR, e vira um PR no repositório do processo. Quando a versão nova do processo sair, a adaptação sai daqui (`/pipedev:atualizar-processo`).

## Módulos

A ordem e as condições de entrada estão no [roadmap do PRD](prd.md#roadmap).

| Módulo | Modo | Depende de |
| --- | --- | --- |
| Identidade e família | Produção (o primeiro; a fundação e o walking skeleton entram com ele) | Nada; todos os outros dependem dele |
| Memória de gastos | Produção (já passou pelos passos 5 a 7; é o gabarito dos outros) | Identidade e família no ar |
| Rotina | Produção | Identidade e família no ar |
| Agenda e lembretes | Produção | Rotina; extrai Notificações como serviço |
| Consumo | Produção | Notificações (Agenda) |
| Despensa | Produção | Listas da Rotina |

**Produção:** o agente `redator-de-passo` escreve o rascunho e o mantenedor decide. Um módulo pode voltar para **estudo** (o mantenedor escreve e o agente pergunta e corrige, indicando o ramo do mind map pela cor) mudando esta tabela.

## Adaptações

**Gerais**

- **Contexto do projeto:** [`docs/case.md`](case.md). O Ninho é um case de estudo: cada módulo exercita temas do programa, na [ordem de construção do case](case.md#ordem-de-construção).
- **Dados:** nenhum dado real da família no repositório. Os exemplos usam sempre Responsável A, Responsável B, Dependente, Banco 1 e Banco 2. Logs mascarados (RNT-15). Os nomes reais que o hook deve barrar ficam fora do Git: em `.claude/dados-sensiveis.local.txt` quando o Claude Code roda no computador do mantenedor, e na variável `PIPEDEV_DADOS_SENSIVEIS` do ambiente quando roda na nuvem.
- **Aprendizados:** vão para o documento de aprendizados do projeto no Claude, fora do repositório.

**Por passo**

- **Passo 1:** as conversas são com a família. Os dados que já existem são o software de gestão financeira e o painel de consumo.
- **Passo 2:** três famílias de requisito: `RF-*` por módulo, `RNF-P-*` (não funcionais de produto, sem tecnologia) e `RNT-*` (técnicos de estudo, que mantêm a tecnologia como exceção).
- **Passo 3:** o RNT de contextos do PRD fica alinhado ao mapa estratégico.
- **Passo 4:** os protótipos são feitos no canvas de design do Claude; o link e as fontes (`.dc.html`) estão em [`docs/design/`](design/README.md).
- **Passo 7:** o estilo é monólito modular, um módulo por bounded context, hexagonal dentro de cada um (RNT-02). Os níveis 1 e 2 do C4 do Ninho inteiro ficam em [`docs/arquitetura.md`](arquitetura.md).
- **Escopo de fundação (passo 9, no pitch do primeiro ciclo da Identidade e família):** a fundação do Ninho tem, além do que o processo pede:
  - [constitution do Spec Kit](../.specify/memory/constitution.md), que só aponta para os ADRs e documentos, e a [Definition of Done](definition-of-done.md);
  - `scripts/verificar.sh`: a rápida roda tipos, lint, dependency-cruiser e os testes dos passos 1 e 2 do [ADR 0007](adr/0007-ordem-de-desenvolvimento-de-cada-card.md), sem Docker; `--tudo` acrescenta os do passo 3 e é a que o CI roda. O hook `Stop` do `.claude/settings.json` roda a rápida quando o agente tenta encerrar e o faz continuar se ela falhar;
  - CI no GitHub Actions, com fitness functions no dependency-cruiser (RNT-20);
  - segurança automática: bloqueio de segredo no código e de PR que traz dependência vulnerável, e CodeQL no próprio código, com uma varredura agendada;
  - autorização por rota: o guarda que nega por padrão e o teste que enumera as rotas, no walking skeleton ([design doc da Identidade](design/identidade-e-familia-design-doc.md#o-guarda-de-autorização));
  - a mutação não entra na fundação: a Identidade é generic. A ferramenta e o `scripts/verificar.sh --mutacao` chegam com a Memória de gastos, o primeiro módulo core, e a execução semanal no CI começa quando o Ninho estiver em uso;
  - observabilidade com OpenTelemetry e telemetria de tokens do Claude Code;
  - ambiente local espelhando a nuvem pelo [ADR 0005](adr/0005-ambiente-local-espelha-a-nuvem.md): `compose.yaml`, `supabase/config.toml`, `.env.example` e `scripts/dev-up`;
  - infraestrutura base por código pelo [ADR 0002](adr/0002-hospedagem-e-infraestrutura.md): contas, Lightsail, Supabase, segredos e deploy por OIDC; bucket de backups e dump semanal pelo [ADR 0004](adr/0004-backups-no-s3.md);
  - controles de custo de [`docs/infraestrutura.md`](infraestrutura.md): AWS Budgets com alertas e ação em 100%, Cost Anomaly Detection, alertas de cota gratuita e alarmes do CloudWatch;
  - revisor de PR no CI com `opus` e esforço médio, só nos PRs com a etiqueta `revisar-seguranca` e com teto de US$ 1 por revisão (28/12/2026, para poupar os limites do plano Pro; o agente põe a etiqueta quando o PR cruza uma fronteira de confiança, e o mantenedor confere antes do merge), rodando a skill `pipedev:revisao-seguranca-pr` (OWASP: modelo de ameaças com STRIDE e Top 10:2025), que chega pelo plugin a partir da versão 2.1.0 do pipedev ([pipedev#4](https://github.com/luisgutobh-dev/pipedev/pull/4)). O revisor roda uma vez, quando a etiqueta entra: para revisar de novo, tire a etiqueta e ponha outra vez. Ele só lê e comenta, e o workflow (`.github/workflows/revisor-seguranca.yml`) baixa o plugin numa versão presa por commit, que sobe junto com a deste arquivo;
  - walking skeleton: login → família → tela inicial vazia, com papéis, já em hexagonal. Ele é a primeira fatia da Identidade e família, e não uma tela descartável; as fatias seguintes do módulo (convite, troca de papel, remoção, perfil) completam o MVP dele.
- **Escopo de fundação, etapa em casa ([ADR 0006](adr/0006-mvp-roda-no-pc-de-casa-antes-da-nuvem.md)):** a Identidade e família e, em seguida, a Memória de gastos começam rodando no PC do mantenedor, no perfil casa. Nessa etapa, a fundação entrega CI, fitness functions, ambiente local, perfil casa e deploy buscado pelo próprio PC a cada merge ([ADR 0014](adr/0014-perfil-casa-roda-em-ubuntu.md)). O backup da casa sai da fundação e chega antes do primeiro gasto real ([ADR 0015](adr/0015-backup-da-casa-espera-a-memoria-de-gastos.md)); a infraestrutura de nuvem, o deploy por OIDC e os controles de custo da AWS entram antes da mudança para a nuvem, que acontece quando a fase 2 for começar.
- **Numeração:** desde a versão 2.0.0 do pipedev (24/12/2026), a fundação deixou de ser o passo 10 e os passos seguintes desceram um número. Os ADRs aceitos antes disso (0005, 0006, 0007 e 0011) não mudam e citam a numeração antiga: neles, "passo 10" é o escopo de fundação, "passo 11" são os cards e "passo 14" é a operação.
- **Passo 10:** issues no GitHub e o quadro "Ninho" no GitHub Projects. As etiquetas de estado do processo (`card`, `pronto`, `em-andamento`, `em-revisao`) valem desde o primeiro card. Um card nasce só com `card`; `pronto` entra depois que o mantenedor o revisa, e é aí que o lead time começa a contar. Os da fundação levam também `fundacao`. Medido nos 3 primeiros (29/12/2026):

  | Card | Lead time | Minutos do mantenedor |
  | --- | --- | --- |
  | 1.1 ([#131](https://github.com/luisgutobh-dev/ninho/pull/131)) | 13 min | 15 |
  | 1.2 ([#132](https://github.com/luisgutobh-dev/ninho/pull/132)) | 26 min | 20 |
  | 1.3 ([#133](https://github.com/luisgutobh-dev/ninho/pull/133)) | 4h36 | 25 |
  | **Mediana** | **26 min** | **20** |

  A hipótese de 6 cards por semana do [pitch](ciclos/identidade-e-familia-ciclo-1.md#2-apetite) continua: os três foram feitos no mesmo dia, são pequenos, sem tela nem banco, e não representam os próximos. O ritmo é revisto no fim do escopo 3.
- **Passo 11:** a spec do card, quando precisar, segue o Spec Kit ou o AgileSpec. A ordem de camadas é a do [ADR 0007](adr/0007-ordem-de-desenvolvimento-de-cada-card.md): casos de uso com adaptadores em memória, tela sobre eles, adaptador real com banco de teste, produção. Na revisão, todo PR que cruza uma fronteira de confiança (rota nova, papel, dado da família, integração externa, chamada a LLM) passa pela skill `pipedev:revisao-seguranca-pr`, que lê o modelo de ameaças do Ninho; se o PR muda o modelo de ameaças, a atualização entra no mesmo PR.
- **Passo 11, execução sem acompanhamento:** no máximo 60 turnos e US$ 3 por card, com Sonnet e esforço médio. O mantenedor usa o plano Pro e não quer atingir os limites da janela nem da semana, então:
  - um card por vez, e no máximo um por janela de 5 horas;
  - começar só com menos de 50% da janela e menos de 70% da semana usados no `/usage`;
  - créditos de uso desligados na conta;
  - os 3 primeiros cards rodaram com o mantenedor acompanhando (3 de 3, em 29/12/2026), mas numa conversa na nuvem, sem medir turnos, tokens nem custo. Por isso os números acima ainda não foram calibrados, e **o agente continua sem rodar sozinho** até um card ter o consumo medido e anotado aqui.
- **Passo 11, tokens por card:** cada card roda numa sessão própria do Claude Code, aberta na branch do card, com a telemetria ligada e o número da issue na etiqueta `card` ([README](../README.md#ver-os-tokens-e-o-custo-do-claude-code)). A etiqueta vale até a sessão fechar: para mudar de card, abra outra.
- **Passo 12:** as release notes são para a família, e a liberação é pessoa a pessoa.
- **Passo 13:** os SLOs são os dos RNF-P-01 a 03.
- **Passo 14:** uso, funil e retenção por módulo no PostHog.

## Onde estamos (31/12/2026)

O primeiro módulo a passar pela fase B é a Identidade e família, e é no pitch do primeiro ciclo dele (passo 9) que entra o escopo de fundação. A Memória de gastos, que já andou até o passo 8, espera a Identidade e família estar no ar para entrar nos cards.

**Identidade e família**

| Passo | Situação |
| --- | --- |
| 1 a 4 | Cobertos pelo produto: papéis no PRD geral, contexto Identidade no mapa estratégico, protótipo `Familia` |
| 5 | Feito (24/12): [PRD do módulo](prd/identidade-e-familia.md) aceito, com os critérios de aceite dos RF-I-01 a 06 |
| 6 | Feito (24/12): [event storming](dominio/event-storming-identidade-e-familia.md), [canvas da Identidade](dominio/canvas-identidade.md), glossário e mapa de contextos aprovados pelo mantenedor (issue #66, PR #68) |
| 7 | Feito (24/12): [design doc](design/identidade-e-familia-design-doc.md) aceito, com o nível 3 em hexagonal e as decisões D3 a D6 do mantenedor (issue #69) |
| 8 | Feito (24/12): [ADR 0008](adr/0008-login-com-supabase-auth-atras-da-acl.md) aceito, provedor do link mágico (issue #70); [ADR 0013](adr/0013-dependente-entra-no-tailscale-da-casa.md), dependente no Tailscale do perfil casa. [ADR 0014](adr/0014-perfil-casa-roda-em-ubuntu.md), PC de casa em Ubuntu (inicialização e deploy), aceito em 28/12, e [ADR 0015](adr/0015-backup-da-casa-espera-a-memoria-de-gastos.md), backup da casa adiado, em 29/12 |
| 9 | Feito (28/12): pitch do [ciclo 1](ciclos/identidade-e-familia-ciclo-1.md) aprovado, com o escopo de fundação; apetite de 3 semanas, fundação e login (issue #105) |
| 10 | Em andamento (31/12): os 17 cards ([#112](https://github.com/luisgutobh-dev/ninho/issues/112) a [#128](https://github.com/luisgutobh-dev/ninho/issues/128), e o [#161](https://github.com/luisgutobh-dev/ninho/issues/161)) estão no [milestone do ciclo 1](https://github.com/luisgutobh-dev/ninho/milestone/1). O mantenedor revisou os nove dos escopos 1 a 3 e o 4.1; faltam os outros 7. O backup (#123) saiu do ciclo (ADR 0015). O teste rápido S1 está [respondido](https://github.com/luisgutobh-dev/ninho/issues/111#issuecomment-8200706525): link e código funcionam no Android do mantenedor |
| 11 | Em andamento (31/12): os nove cards dos escopos 1 a 3 (verificação, CI e segurança automática, ambiente local e observabilidade) estão mesclados. O 4.1 ([#121](https://github.com/luisgutobh-dev/ninho/issues/121)), que abre o escopo 4 com a pilha da casa, está em revisão; os outros 7 esperam a revisão do mantenedor |
| 12 a 14 | Não começados |

**Memória de gastos (03/12/2026)**

| Passo | Situação |
| --- | --- |
| 1 a 4 | Feitos. Descoberta com 1 de 3 conversas; as outras duas podem esperar |
| 5 a 7 | Feitos para o MVP (PRD do módulo, domínio e design doc ainda com status de proposta) |
| 8 | Feito (24/12): ADRs [0008](adr/0008-login-com-supabase-auth-atras-da-acl.md) (login), [0009](adr/0009-front-pwa-em-react-com-vite.md) (front), [0010](adr/0010-acesso-a-dados-com-prisma.md) (acesso a dados), [0011](adr/0011-fronteira-entre-modulos.md) (fronteira entre módulos) e [0012](adr/0012-anotacao-offline-com-fila-propria.md) (offline da anotação) aceitos; 0005, 0006 e 0007 aceitos antes |
| 9 | Em andamento: apetite decidido em 10/12 (3 semanas, corte B); pitch do [ciclo 1](ciclos/memoria-de-gastos-ciclo-1.md) aguarda aprovação |
| 10 a 14 | Não começados |
