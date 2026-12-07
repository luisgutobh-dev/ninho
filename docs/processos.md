# Processo de construção do Ninho

Processo: [processo de construção](https://github.com/luisgutobh-dev/processo-de-construcao/blob/main/processo/processo.md) · versão 1.0.0

O Ninho segue o processo de construção, que fica num repositório próprio para servir a qualquer projeto. Os passos, os portões, as skills e os agentes estão lá; este arquivo guarda só o que é do Ninho: os módulos, as adaptações e onde estamos. **Quando os dois divergem, vale a adaptação daqui.** Antes de qualquer trabalho, o agente lê os dois (skill `processo:processo`).

Quando a prática mudar um passo, uma skill, um artefato ou um portão, a mudança entra aqui como adaptação, no mesmo PR, e vira um PR no repositório do processo. Quando a versão nova do processo sair, a adaptação sai daqui (`/processo:atualizar-processo`).

## Módulos

A ordem e as condições de entrada estão no [roadmap do PRD](prd.md#roadmap).

| Módulo | Modo | Depende de |
| --- | --- | --- |
| Memória de gastos | Estudo (é o gabarito dos outros) | Identidade no ar |
| Rotina | Estudo | Identidade no ar |
| Agenda e lembretes | Produção | Rotina; extrai Notificações como serviço |
| Consumo | Estudo | Notificações (Agenda) |
| Despensa | Produção | Listas da Rotina |

**Estudo:** o mantenedor escreve os artefatos e o agente pergunta e corrige, sem dar respostas prontas, indicando o ramo do mind map pela cor (ver `CLAUDE.md`). **Produção:** o agente `redator-de-passo` escreve o rascunho e o mantenedor decide.

## Adaptações

**Gerais**

- **Contexto do projeto:** [`docs/case.md`](case.md). O Ninho é um case de estudo: cada módulo exercita temas do programa, na [ordem de construção do case](case.md#ordem-de-construção).
- **Dados:** nenhum dado real da família no repositório. Os exemplos usam sempre Responsável A, Responsável B, Dependente, Banco 1 e Banco 2. Logs mascarados (RNT-15). Os nomes reais que o hook deve barrar ficam em `.claude/dados-sensiveis.local.txt`, fora do Git.
- **Aprendizados:** vão para o documento de aprendizados do projeto no Claude, fora do repositório.

**Por passo**

- **Passo 1:** as conversas são com a família. Os dados que já existem são o software de gestão financeira e o painel de consumo.
- **Passo 2:** três famílias de requisito: `RF-*` por módulo, `RNF-P-*` (não funcionais de produto, sem tecnologia) e `RNT-*` (técnicos de estudo, que mantêm a tecnologia como exceção).
- **Passo 3:** o RNT de contextos do PRD fica alinhado ao mapa estratégico.
- **Passo 4:** os protótipos são feitos no canvas de design do Claude; o link e as fontes (`.dc.html`) estão em [`docs/design/`](design/README.md).
- **Passo 7:** o estilo é monólito modular, um módulo por bounded context, hexagonal dentro de cada um (RNT-02). Os níveis 1 e 2 do C4 do Ninho inteiro ficam em [`docs/arquitetura.md`](arquitetura.md).
- **Passo 10:** a fundação do Ninho tem, além do que o processo pede:
  - constitution do Spec Kit;
  - CI no GitHub Actions, com fitness functions no dependency-cruiser (RNT-20);
  - observabilidade com OpenTelemetry e telemetria de tokens do Claude Code;
  - ambiente local espelhando a nuvem pelo [ADR 0005](adr/0005-ambiente-local-espelha-a-nuvem.md): `compose.yaml`, `supabase/config.toml`, `.env.example` e `scripts/dev-up`;
  - infraestrutura base por código pelo [ADR 0002](adr/0002-hospedagem-e-infraestrutura.md): contas, Lightsail, Supabase, segredos e deploy por OIDC; bucket de backups e dump semanal pelo [ADR 0004](adr/0004-backups-no-s3.md);
  - controles de custo de [`docs/infraestrutura.md`](infraestrutura.md): AWS Budgets com alertas e ação em 100%, Cost Anomaly Detection, alertas de cota gratuita e alarmes do CloudWatch;
  - walking skeleton: login → família → tela inicial vazia, com papéis, já em hexagonal.
- **Passo 10, etapa em casa ([ADR 0006](adr/0006-mvp-roda-no-pc-de-casa-antes-da-nuvem.md)):** a Memória de gastos começa rodando no PC do mantenedor, no perfil casa. Nessa etapa, a fundação entrega CI, fitness functions, ambiente local, perfil casa e backup no OneDrive; a infraestrutura de nuvem, o deploy por OIDC e os controles de custo da AWS entram antes da mudança para a nuvem, que acontece quando a fase 2 for começar.
- **Passo 11:** issues no GitHub e o quadro "Ninho" no GitHub Projects.
- **Passo 12:** a spec do card, quando precisar, segue o Spec Kit ou o AgileSpec. A ordem de camadas é a do [ADR 0007](adr/0007-ordem-de-desenvolvimento-de-cada-card.md): casos de uso com adaptadores em memória, tela sobre eles, adaptador real com banco de teste, produção.
- **Passo 13:** as release notes são para a família, e a liberação é pessoa a pessoa.
- **Passo 14:** os SLOs são os dos RNF-P-01 a 03.
- **Passo 15:** uso, funil e retenção por módulo no PostHog.

## Onde estamos (Memória de gastos, 03/12/2026)

| Passo | Situação |
| --- | --- |
| 1 a 4 | Feitos. Descoberta com 1 de 3 conversas; as outras duas podem esperar |
| 5 a 7 | Feitos para o MVP (PRD do módulo, domínio e design doc ainda com status de proposta) |
| 8 | Em andamento: faltam os ADRs de login, front, acesso a dados e fronteira entre módulos; ambiente local no ADR 0005 e MVP no PC de casa no ADR 0006 (propostas) |
| 9 | Próximo: aguarda o apetite do módulo, depois o pitch |
| 10 a 15 | Não começados |
