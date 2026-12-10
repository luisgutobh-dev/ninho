# Processo de construção do Ninho

Processo: [pipedev](https://github.com/luisgutobh-dev/pipedev/blob/main/processo/processo.md) · versão 1.0.0

O Ninho segue o pipedev, o processo de construção que fica num repositório próprio para servir a qualquer projeto. Os passos, os portões, as skills e os agentes estão lá; este arquivo guarda só o que é do Ninho: os módulos, as adaptações e onde estamos. **Quando os dois divergem, vale a adaptação daqui.** Antes de qualquer trabalho, o agente lê os dois (skill `pipedev:processo`).

Quando a prática mudar um passo, uma skill, um artefato ou um portão, a mudança entra aqui como adaptação, no mesmo PR, e vira um PR no repositório do processo. Quando a versão nova do processo sair, a adaptação sai daqui (`/pipedev:atualizar-processo`).

## Módulos

A ordem e as condições de entrada estão no [roadmap do PRD](prd.md#roadmap).

| Módulo | Modo | Depende de |
| --- | --- | --- |
| Memória de gastos | Produção (já passou pelos passos 5 a 7; é o gabarito dos outros) | Identidade no ar |
| Rotina | Produção | Identidade no ar |
| Agenda e lembretes | Produção | Rotina; extrai Notificações como serviço |
| Consumo | Produção | Notificações (Agenda) |
| Despensa | Produção | Listas da Rotina |

O processo tem três fases. A fase A acontece uma vez para o produto inteiro. A fase B se repete para cada módulo, na ordem do roadmap: Identidade e família (o primeiro, porque todos dependem dele), Memória de gastos, Rotina, Agenda, Consumo e Despensa. A fase C se repete para cada módulo lançado, e o que ela mostrar volta para o começo.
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

    subgraph B["B. Cada módulo"]
        P5[5. PRD do módulo] --> P6[6. Domínio do módulo]
        P6 --> P7[7. Design doc]
        P7 --> P8[8. ADRs]
        P8 --> P9[9. Shaping: apetite e pitch]
        P9 --> P10[10. Fundação e walking skeleton<br/>só no primeiro módulo]
        P10 --> P11[11. Cards]
        P11 --> P12[12. Ciclo de cada card]
        P12 -->|próximo card| P11
    end

    subgraph C["C. Cada lançamento"]
        P13[13. Lançamento] --> P14[14. Operação]
        P14 --> P15[15. Medição]
    end

    P4 --> P5
    P12 --> P13
    P15 -->|módulo sem uso| P1
    P15 -->|próximo módulo| P5
```

### Resumo: entrada, saída, skill e portão

O portão é o que precisa ser verdade para avançar ao passo seguinte. Toda saída em `docs/` entra por pull request revisado pelo mantenedor.

| Passo | Entrada | Saída (artefato) | Skill que apoia | Portão para avançar |
| --- | --- | --- | --- | --- |
| 1. Problema e evidência | Case, hipóteses por módulo | Roteiro, registros e síntese em `docs/discovery/` | `entrevistas-de-descoberta` | Cada hipótese do módulo tem pelo menos uma conversa com fato recente que a confirma ou derruba |
| 2. PRD geral | Síntese da descoberta, case | `docs/prd.md` | `prd` (geral) | Problema, métricas, papéis, RNF e roadmap revisados; perguntas abertas listadas |
| 3. DDD estratégico | PRD geral | `docs/ddd/mapa-estrategico.md` | `ddd` (mapa estratégico) | Subdomínios classificados, bounded contexts e relações aprovados |
| 4. Design system e protótipos | PRD geral, mapa de DDD | Canvas versionado em `docs/design/` | (canvas de design no projeto) | Cada fluxo principal aprovado pelo mantenedor; o que mudou voltou ao PRD |
| 5. PRD do módulo | PRD geral, protótipos, conversas | `docs/prd/<modulo>.md` | `prd` (módulo) | Escopo do MVP, não objetivos, critério de parada e perguntas de produto respondidas |
| 6. Domínio do módulo | PRD do módulo | Event storming, BC Canvas, glossário e mapa de contextos em `docs/dominio/` | `ddd` (event storming, canvas, glossário, mapa de contextos) | Agregados, eventos e invariantes nomeados na linguagem do glossário |
| 7. Design doc | PRD do módulo, domínio | `docs/design/<modulo>-design-doc.md`; contêineres novos em `docs/arquitetura.md`; peças do módulo em `docs/infraestrutura.md` | `design-doc` | C4 (níveis 2 e 3 do módulo em diagrama), fluxos e cada RNF com uma decisão ou um ADR pendente; perguntas técnicas respondidas; desenho de infraestrutura atualizado |
| 8. ADRs | Decisões pendentes do design doc | `docs/adr/NNNN-*.md` | `adr` | Os ADRs que bloqueiam o primeiro ciclo estão aceitos |
| 9. Shaping | PRD do módulo, design doc, ADRs, `docs/infraestrutura.md` | Pitch do ciclo (apetite, story map, escopos, spikes, infraestrutura nova do módulo) em `docs/ciclos/` | `shaping` | Apetite definido pelo mantenedor e pitch aprovado, com a infraestrutura nova listada |
| 10. Fundação | ADRs de base, pitch, `docs/infraestrutura.md` | CI, fitness functions, infraestrutura base por código, controles de custo, walking skeleton no ar | `cards-para-agentes` (cards da fundação) | Deploy automático a cada merge, sensores verdes, alertas de custo ligados, login → família → tela vazia funcionando |
| 11. Cards | Pitch, escopos | Issues no GitHub, uma por fatia vertical | `cards-para-agentes` | Card com IDs de requisito, Dado/Quando/Então e o que não fazer; coluna "Pronto para o agente" |
| 12. Ciclo de cada card | Card pronto | PR com testes, merge, deploy atrás de flag | (skills do projeto em `.claude/skills/`) | Sensores verdes, revisão humana e Definition of Done |
| 13. Lançamento | Módulo completo | Checklist e release notes | | Checklist cumprido |
| 14. Operação | Módulo no ar | SLOs, runbook, postmortems | `adr` (quando um incidente gera decisão) | Contínuo |
| 15. Medição | Um mês de uso | Relatório de impacto do módulo | | Decide: próximo módulo (5) ou volta ao problema (1) |

### O que corre junto com todos os passos

- **Revisão por PR:** todo artefato de `docs/` (inclusive o canvas de protótipos) muda só por pull request, com issue antes. O PR é o momento de revisão do mantenedor.
- **Aprendizados:** o que o mantenedor aprende em cada passo vai para o documento de aprendizados do projeto, fora do repositório. Lições não entram nos documentos de modelo.
- **Sessões de estudo:** quando um passo toca um tema do plano de estudos (DDD, SOLID, hexagonal), a sessão é socrática e acontece antes ou durante o passo, nunca no lugar dele.
- **Consolidação:** quando um passo posterior muda uma decisão anterior, o documento anterior é atualizado no mesmo PR (por exemplo, um protótipo que muda um requisito atualiza o PRD).

### Onde estamos (07/12/2026)

O primeiro módulo a passar pela fase B é a Identidade e família, e é com ele que a fundação (passo 10) acontece. A Memória de gastos, que já andou até o passo 8, espera a Identidade e família estar no ar para entrar nos cards.

**Identidade e família**

| Passo | Situação |
| --- | --- |
| 1 a 4 | Cobertos pelo produto: papéis no PRD geral, contexto Identidade no mapa estratégico, protótipo `Familia` |
| 5 | Próximo: PRD do módulo, com os critérios de aceite dos RF-I-01 a 06 |
| 6 e 7 | Depois do PRD: domínio (contexto genérico, modelo simples) e design doc, com o nível 3 em hexagonal |
| 8 | Falta o ADR do login (pergunta 7 do PRD) |
| 9 a 15 | Não começados; o ciclo inclui a fundação e o walking skeleton |

**Memória de gastos**
## Onde estamos (Memória de gastos, 03/12/2026)

| Passo | Situação |
| --- | --- |
| 1 a 4 | Feitos. Descoberta com 1 de 3 conversas; as outras duas podem esperar |
| 5 a 7 | Feitos para o MVP (PRD do módulo, domínio e design doc ainda com status de proposta) |
| 8 | Em andamento: faltam os ADRs de login, front, acesso a dados e fronteira entre módulos; ambiente local no ADR 0005 e MVP no PC de casa no ADR 0006 (propostas) |
| 9 | Em andamento: apetite decidido em 10/12 (3 semanas, corte B); pitch do [ciclo 1](ciclos/memoria-de-gastos-ciclo-1.md) aguarda aprovação |
| 10 a 15 | Não começados |

---

## Antes do passo 1: o case

- **O quê:** por que o Ninho existe como projeto de estudo, o que cada módulo vai exercitar e em que etapa do programa.
- **Saída:** `docs/case.md`. Muda pouco; os passos seguintes o consultam.

## Fase A. Produto (uma vez)

### 1. Problema e evidência

- **O quê:** quem sofre, em que situação, como saberemos que resolvemos. Uma hipótese de problema por módulo.
- **Como:** conversas curtas com a família, no formato do *The Mom Test* (fatos recentes, nunca a ideia do app); dados que já existem (software de gestão financeira, painel de consumo).
- **IA:** prepara o roteiro e sintetiza as conversas, mantendo as citações como evidência. Não inventa a dor.
- **Skill:** `entrevistas-de-descoberta`.
- **Saída:** `docs/discovery/` (roteiro, registro, síntese), que alimenta o problema e as métricas do PRD.
- **Portão:** cada hipótese tem evidência que a confirma ou derruba. Hipótese derrubada tira o módulo do roadmap ou muda o problema.

### 2. PRD geral

- **O quê:** problema, métricas, papéis, requisitos funcionais por módulo (`RF-*`), não funcionais de produto sem tecnologia (`RNF-P-*`), técnicos de estudo (`RNT-*`, que mantêm a tecnologia como exceção), fora de escopo, riscos, roadmap e perguntas em aberto.
- **IA:** sparring. Pedir riscos, contra-argumentos e casos de borda; não pedir o texto pronto.
- **Skill:** `prd` (PRD geral).
- **Saída:** `docs/prd.md`.
- **Para features de IA:** o critério de qualidade e o limite de autonomia entram aqui.

### 3. DDD estratégico

- **O quê:** subdomínios (núcleo, suporte, genérico), bounded contexts, relações entre eles e o modelo tático de cada contexto em alto nível.
- **Skill:** `ddd` (mapa estratégico).
- **Saída:** `docs/ddd/mapa-estrategico.md`. O RNT de contextos do PRD fica alinhado a ele.

### 4. Design system e protótipos

- **O quê:** design system (tokens, componentes, escrita) e um protótipo clicável de cada fluxo principal, mostrado para quem vai usar antes de qualquer arquitetura.
- **IA:** gera o canvas de design no projeto, a partir dos prompts de cada fluxo.
- **Saída:** `docs/design/README.md` e as fontes do canvas em `docs/design/prototipos/`. O protótipo não vira código: é referência de fluxo e de tela, e o código nasce do zero no passo 12.
- **Portão:** cada fluxo aprovado pelo mantenedor; suposições registradas; o que mudou entra no PRD.

## Fase B. Cada módulo

### 5. PRD do módulo

- **O quê:** um PRD curto que detalha só o módulo: resumo, evidência classificada, objetivos e não objetivos, cenários, requisitos, dados e privacidade, dependências, critério de parada e perguntas em aberto. O PRD geral continua valendo para o que é comum.
- **Skill:** `prd` (PRD de módulo).
- **Saída:** `docs/prd/<modulo>.md`. Fluxo novo que surgir aqui ganha protótipo (volta ao passo 4 só para ele).

### 6. Domínio do módulo

- **O quê:** event storming do módulo, Bounded Context Canvas de cada contexto envolvido, glossário (linguagem ubíqua) e mapa de contextos atualizado.
- **Skill:** `ddd` (event storming, canvas, glossário, mapa de contextos).
- **Saída:** `docs/dominio/`.

### 7. Design doc

- **O quê:**
  - C4 do módulo: o recorte do nível 2 em diagrama e o nível 3 com portas, adaptadores e as relações entre eles (diagrama, além da árvore de pastas). Os níveis 1 e 2 do Ninho inteiro ficam em [`docs/arquitetura.md`](arquitetura.md), atualizado quando o módulo traz contêiner ou sistema externo novo;
  - estilo: monólito modular, um módulo por bounded context, hexagonal dentro de cada um;
  - fluxos principais, modelo de dados e integrações;
  - cada requisito não funcional vira uma decisão (fila, cache, SQL ou NoSQL, tempo real), com estimativa de capacidade;
  - modelo de ameaças;
  - decisões com alternativas e perguntas técnicas em aberto.
- **IA:** propõe alternativas e aponta riscos; a escolha é humana.
- **Skill:** `design-doc`.
- **Saída:** `docs/design/<modulo>-design-doc.md`; contêineres novos em [`docs/arquitetura.md`](arquitetura.md); as peças do módulo acrescentadas ao desenho de implantação de [`docs/infraestrutura.md`](infraestrutura.md).

### 8. ADRs

- **O quê:** cada decisão do design doc que alguém pode questionar vira um ADR, com contexto, alternativas e consequências. ADR aceito não muda; uma decisão nova o substitui.
- **Skill:** `adr`.
- **Saída:** `docs/adr/NNNN-*.md`.
- **Portão:** os ADRs que o primeiro ciclo precisa (por exemplo login, front, acesso a dados, fronteira entre módulos) estão aceitos. Os outros podem esperar o ciclo em que fazem diferença.

### 9. Shaping: apetite e pitch

- **O quê:** o mantenedor define o apetite (quantas semanas aceita investir no módulo). Com ele, o pitch do ciclo: problema, solução em alto nível, story map, corte de escopo, escopos verticais, spikes para os riscos técnicos, buracos de coelho e circuit breaker. O progresso do ciclo é acompanhado num hill chart.
- **Skill:** `shaping`.
- **Saída:** pitch em `docs/ciclos/<modulo>-ciclo-N.md`.
- **Infraestrutura do módulo:** o pitch lista as peças da seção do módulo em [`docs/infraestrutura.md`](infraestrutura.md) que ainda não existem (por exemplo, uma fila nova, um bucket, um banco de documentos). Cada uma vira um escopo de infraestrutura, provisionado por código antes da primeira fatia que depende dela, e o tempo dela conta no apetite.
- **Portão:** apetite decidido e pitch aprovado, com a infraestrutura nova do módulo listada. O apetite manda no escopo, não o contrário.

### 10. Fundação: harness e walking skeleton (só no primeiro módulo)

O primeiro módulo é a Identidade e família. A fundação e o MVP dele andam juntos: o walking skeleton já é login, família e papéis de verdade, e não uma tela de mentira.

Antes da primeira feature, o repositório precisa ter:

- `CLAUDE.md` e `AGENTS.md`, constitution (Spec Kit) e `docs/definition-of-done.md`;
- skills do projeto em `.claude/skills/`;
- CI no GitHub Actions: testes, lint, fitness functions (dependency-cruiser), revisor automático e teto de custo por execução de agente;
- observabilidade básica: OpenTelemetry, política de logs com mascaramento, telemetria de tokens do Claude Code;
- feature flags e ambientes (local espelhando a nuvem pelo [ADR 0005](adr/0005-ambiente-local-espelha-a-nuvem.md): `compose.yaml`, `supabase/config.toml`, `.env.example` e `scripts/dev-up`; produção);
- infraestrutura base provisionada por código (ADR 0002): contas, Lightsail, Supabase, bucket de backups e dump semanal (ADR 0004), segredos e deploy por OIDC;
- controles de custo de [`docs/infraestrutura.md`](infraestrutura.md) ligados antes do primeiro deploy: AWS Budgets com alertas e ação em 100%, Cost Anomaly Detection, alertas de cota gratuita e alarmes do CloudWatch.

**Etapa em casa (ADR 0006):** a Identidade e família e, em seguida, a Memória de gastos começam rodando no PC do mantenedor, no perfil casa do [ADR 0006](adr/0006-mvp-roda-no-pc-de-casa-antes-da-nuvem.md). Nessa etapa, a fundação entrega CI, fitness functions, ambiente local, perfil casa e backup no OneDrive; a infraestrutura de nuvem, o deploy por OIDC e os controles de custo da AWS entram antes da mudança para a nuvem, que acontece quando a fase 2 for começar.

Depois, um **walking skeleton**: uma fatia fina de ponta a ponta já no ar (login → família → tela inicial vazia, com papéis, já em hexagonal), com deploy automático a cada merge. Ele é a primeira fatia da Identidade e família; as fatias seguintes do módulo (convite, troca de papel, remoção, perfil) completam o MVP dele. Toda feature nasce em cima dele. A fundação também é quebrada em cards (passo 11).

### 11. Cards

- **O quê:** cada escopo do pitch vira cards de fatia vertical, que servem de prompt para o agente: IDs de requisito, critérios Dado/Quando/Então, limite de camadas, o que não fazer, INVEST. Issues no GitHub com label de contexto e de tipo e milestone da etapa.
- **Skill:** `cards-para-agentes`.
- **Saída:** quadro "Ninho" no GitHub Projects (Backlog → Pronto para o agente → Em andamento → Em revisão → Feito).

### 12. Ciclo de cada card

1. **Spec do card:** critérios de aceite (casos normais e de borda) e design, no formato do Spec Kit ou do AgileSpec, quando o card não bastar.
2. **Testes antes do código**, com DDD tático: agregados, invariantes, eventos de domínio. Pirâmide: muitos testes de domínio, integração com containers reais, contrato entre front e API, poucos E2E.
3. **O agente implementa** na ordem do [ADR 0007](adr/0007-ordem-de-desenvolvimento-de-cada-card.md): casos de uso com adaptadores em memória, tela sobre eles, adaptador real com banco de teste, produção. Pede esclarecimento quando o card conflitar com os documentos do projeto.
4. **Sensores:** testes, lint, fitness functions, revisor automático e teto de custo. Vermelho em qualquer um é trabalho não terminado.
5. **Revisão humana** com a rubrica de review, e merge.
6. **Deploy** atrás de feature flag.
7. **Consolidação:** as decisões do card atualizam ADRs, glossário, design doc e `CLAUDE.md`.

## Fase C. Cada lançamento

### 13. Lançamento

- Checklist de lançamento; release notes para a família.
- Liberação gradual por feature flag, pessoa a pessoa, com o que observar em cada etapa e o critério do kill switch.

### 14. Operação

- SLOs com alerta e error budget (ver PRD, RNF-P-01 a 03).
- Runbook para fila parada, DLQ cheia e integração fora do ar.
- Postmortem sem culpados para todo incidente real, mesmo pequeno.
- Agente de operação: investiga e propõe; ação irreversível só com aprovação humana.

### 15. Medição e aprendizado

- **Produto:** uso semanal, funil e retenção por módulo (PostHog); métricas de sucesso do PRD do módulo.
- **Engenharia:** DORA do repositório; custo em tokens por PR e por módulo.
- **Saída:** relatório de impacto de 1 página por módulo, um mês depois do lançamento.
- **Portão:** o critério de parada do PRD do módulo decide. Módulo sem uso volta para o passo 1; módulo que cumpriu as métricas libera o próximo módulo no passo 5.

---

## Features de IA: o que muda

- **Passo 2 e 5:** critério de qualidade e limite de autonomia no PRD; o conjunto dourado de evals nasce antes do código.
- **Passo 7:** o modelo fica atrás de uma porta, separado da lógica de negócio; dados privados, conteúdo não confiável e capacidade de agir nunca juntos no mesmo agente.
- **Passos 10 e 14:** tracing com as convenções de GenAI do OpenTelemetry, guardrails, versionamento de prompt e modelo, orçamento mensal com alerta.
