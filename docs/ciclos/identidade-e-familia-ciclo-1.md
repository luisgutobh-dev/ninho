# Identidade e família: pitch do ciclo 1

28/12/2026 · formato Shape Up · status: aprovado em 28/12/2026 · apetite decidido em 28/12/2026: **3 semanas, fundação e login**

Fontes: [PRD do módulo](../prd/identidade-e-familia.md) · [design doc](../design/identidade-e-familia-design-doc.md) · [infraestrutura](../infraestrutura.md#identidade-e-família) · [escopo de fundação do Ninho](../processos.md#adaptações) · ADRs [0005](../adr/0005-ambiente-local-espelha-a-nuvem.md), [0006](../adr/0006-mvp-roda-no-pc-de-casa-antes-da-nuvem.md), [0007](../adr/0007-ordem-de-desenvolvimento-de-cada-card.md), [0008](../adr/0008-login-com-supabase-auth-atras-da-acl.md), [0009](../adr/0009-front-pwa-em-react-com-vite.md), [0010](../adr/0010-acesso-a-dados-com-prisma.md), [0011](../adr/0011-fronteira-entre-modulos.md), [0013](../adr/0013-dependente-entra-no-tailscale-da-casa.md)

É o primeiro ciclo de código do Ninho. Por isso ele inclui o escopo de fundação, que os módulos seguintes já encontram pronto.

## 1. Problema

Nenhum módulo pode mostrar a cada pessoa só o que ela pode ver sem saber quem está usando, de que família ela é e com que papel ([PRD, Problema](../prd/identidade-e-familia.md#problema)). E ainda não existe código da aplicação nem ambiente onde esse primeiro módulo possa rodar; o CI de hoje só confere a documentação.

## 2. Apetite

**3 semanas, num ciclo só, com o corte A** (decidido pelo mantenedor em 28/12/2026). O ciclo começa quando os cards do passo 10 estiverem prontos e o spike S1 respondido.

- **Capacidade:** 15 horas por semana (informada pelo mantenedor em 10/12/2026), das quais cerca de 12 para os cards e 3 para spike, documentação e estudo. O gargalo é revisar e testar: cada PR deve ser revisável em 20 a 30 minutos.
- **Ritmo de referência:** primeiro ciclo de código, sem histórico. Hipótese: **6 cards por semana**, a mesma do [pitch da Memória de gastos](memoria-de-gastos-ciclo-1.md#2-apetite). Este ciclo mede o ritmo real.
- **O que pode baixar o ritmo:** os limites do passo 11 ([adaptações](../processos.md#adaptações)): um card por janela de 5 horas, início só com menos de 50% da janela e de 70% da semana usados no plano Pro, e os 3 primeiros cards acompanhados pelo mantenedor.

## 3. Story map

Jornada da pessoa, do endereço do Ninho até cuidar da família. A fundação sustenta a jornada inteira e fica fora do mapa.

| Entrar | Criar a família | Chamar os outros | Cuidar dos membros | Cuidar do perfil |
| --- | --- | --- | --- | --- |
| Entrar pelo link ou pelo código (RF-I-05) | Criar a família e virar administrador (RF-I-01) | | | |
| Continuar entrado por 30 dias (RNF-I-02) | Só a primeira família pode ser criada (RF-I-01, D5) | | | |
| Pedido sem sessão ou fora do papel é negado (RNF-I-01) | Ver a tela Hoje vazia | | | |
| **— corte A (3 semanas): corte escolhido para este ciclo —** | | | | |
| | | Convidar, cancelar e aceitar (RF-I-02, RNF-I-04) | Ver os membros; remover e sair (RF-I-04, RNF-I-03) | |
| **— corte B (4 semanas): os três com conta —** | | | | |
| | | | Trocar papel (RF-I-03); apagar a pedido (RNF-P-15) | Nome e cor (RF-I-06) |
| **— corte C (5 semanas): o MVP inteiro do PRD —** | | | | |

O corte A não atravessa a jornada inteira, como a regra do story map pede: a fundação toma 13 dos 17 cards. Ele entrega a parte que prova a arquitetura e a esteira, para uma pessoa só, o administrador.

## 4. Solução

Já descrita no design doc, que este pitch não repete:

- **Entrar:** o PWA pede o link e o código ao provedor de login e troca um dos dois pela sessão ([6.1](../design/identidade-e-familia-design-doc.md#61-entrar-e-recuperar-o-acesso-rf-i-05)).
- **Criar a família:** conta sem família informa o nome da família e o próprio nome e vira administrador ([6.2](../design/identidade-e-familia-design-doc.md#62-criar-a-família-rf-i-01)).
- **Cada pedido:** o guarda global nega por padrão e pergunta à Identidade quem é o membro ([o guarda](../design/identidade-e-familia-design-doc.md#o-guarda-de-autorização)).
- **Onde roda:** no PC do mantenedor, no perfil casa, pelo Tailscale ([perfil casa](../infraestrutura.md#perfil-casa-a-família-usa-o-mvp-no-pc-antes-da-nuvem)). A nuvem fica para depois (ADR 0006).
- **Ordem:** o walking skeleton passa pelos quatro passos do ADR 0007 de uma vez, atrás da flag `identidade-e-familia`.

## 5. Rabbit holes

| Risco | Tratamento |
| --- | --- |
| **O link e o código pelo endereço do Tailscale, no Android:** URL de retorno, navegador interno do app de e-mail e PWA instalado nunca foram testados juntos | Spike S1, antes do ciclo |
| Token validado pelas chaves públicas: exige chave de assinatura assimétrica na CLI do Supabase (ADR 0008) | Spike S1; se a CLI não oferecer, o backend valida com o segredo do projeto, como o ADR já prevê |
| **O PC do mantenedor agora é Ubuntu, e os ADRs 0005 e 0006 foram escritos para Windows com WSL:** o Agendador de Tarefas não existe, e o OneDrive não tem cliente oficial para Linux | Inicialização e deploy no [ADR 0014](../adr/0014-perfil-casa-roda-em-ubuntu.md). O backup saiu deste ciclo em 29/12/2026, porque o Google exige site e política de privacidade para publicar o aplicativo ([ADR 0015](../adr/0015-backup-da-casa-espera-a-memoria-de-gastos.md)) |
| A fundação crescer sem fim | Lista fechada na seção 7; o que não está nela não entra neste ciclo |
| Um agente rodar um comando de desenvolvimento na pilha com dados reais | Resolvido no shaping: pilha `ninho-casa` separada, e os scripts de desenvolvimento recusam esse `project_id` (ADR 0006) |
| Prisma e migrações da CLI do Supabase divergirem | Resolvido no shaping: o CI confere que o `prisma migrate diff` sai vazio (ADR 0010) |

## 6. No-gos

Cortados pelo apetite, com destino no ciclo 2 da Identidade e família. O apetite dele é decidido no fim deste, com o ritmo medido:

- Convidar, cancelar e aceitar convite (RF-I-02, RNF-I-04).
- Tela Família, remover e sair (RF-I-04, RNF-I-03).
- Trocar papel (RF-I-03).
- Perfil: nome e cor (RF-I-06). Neste ciclo o administrador recebe a primeira cor livre, sem tela para mudar.
- Apagar membro a pedido e job diário de limpeza (RNF-P-15, D5 e D6).
- Entrada do outro responsável e do dependente, com o teste de usabilidade do primeiro login.

**Consequência:** a Memória de gastos espera o ciclo 2, porque só entra com as 3 contas criadas ([roadmap](../prd.md#roadmap)).

Fora por decisões anteriores:

- Preferências de aviso (RF-I-06): fase 2, com as Notificações.
- Nuvem: Lightsail, Vercel, Supabase da nuvem, deploy por OIDC, S3 e controles de custo da AWS entram antes da mudança para a nuvem (ADR 0006).
- Testes de mutação: chegam com a Memória de gastos.
- Backup da casa ([#123](https://github.com/luisgutobh-dev/ninho/issues/123), era o card 4.3): adiado pelo mantenedor em 29/12/2026 para antes do primeiro gasto real ([ADR 0015](../adr/0015-backup-da-casa-espera-a-memoria-de-gastos.md)). Os outros cards mantêm o número.

## 7. Escopos

A fundação vem antes. O walking skeleton (5) precisa do 1, do 2 e do ambiente local do 3, porque o login usa o Auth e o Postgres locais, e só termina rodando sobre o 4.

| # | Escopo | Requisitos | Mostra funcionando | Cards (estim.) |
| --- | --- | --- | --- | --- |
| 1 | Fundação: repositório que se verifica sozinho | RNT-02, RNT-20 | `scripts/verificar.sh` passa; um import proibido entre módulos faz o build falhar | 3 |
| 2 | Fundação: CI e segurança automática | RNT-20, RNT-21, RNF-P-09 | Um PR com teste quebrado, segredo ou dependência vulnerável não pode ser mesclado; num PR com a etiqueta, o revisor comenta | 3 |
| 3 | Fundação: ambiente local e observabilidade | RNT-15, RNT-19, RNT-24 | `scripts/dev-up` sobe tudo; um pedido aparece como trace, sem dado pessoal no log | 3 |
| 4 | Fundação: a casa no ar (infraestrutura nova) | RNT-21, RNF-P-08, RNF-P-09, RNF-P-11 | O PWA abre no celular pelo Tailscale; um merge na `main` chega à casa sozinho | 3 |
| 5 | Walking skeleton: entrar e criar a família | RF-I-05, RF-I-01, RNF-I-01, RNF-I-02 | No celular, o Responsável A entra pelo código, cria a família e vê a tela Hoje vazia; um pedido sem sessão é negado | 4 |

**O que cada escopo contém** (lista fechada; cada item é um card, com a issue dele):

- **1. Repositório que se verifica sozinho (3 cards)**
  1. [#112](https://github.com/luisgutobh-dev/ninho/issues/112) Estrutura do monólito e do PWA, com `scripts/verificar.sh` (rápida e `--tudo`) e a seção "Comandos" do `AGENTS.md`.
  2. [#113](https://github.com/luisgutobh-dev/ninho/issues/113) As seis regras do ADR 0011 no dependency-cruiser, com um teste que prova que cada uma falha quando violada.
  3. [#114](https://github.com/luisgutobh-dev/ninho/issues/114) Hook `Stop`, `docs/definition-of-done.md` e constitution do Spec Kit. O plugin `pipedev` já está habilitado; skills próprias em `.claude/skills/` só entram quando houver uma necessidade que ele não cubra.
- **2. CI e segurança automática (3 cards)**
  1. [#115](https://github.com/luisgutobh-dev/ninho/issues/115) `verificar.sh --tudo` em todo PR, ao lado do CI da documentação, que continua. Os dois ficam marcados como obrigatórios na regra da `main`.
  2. [#116](https://github.com/luisgutobh-dev/ninho/issues/116) CodeQL, que procura falhas de segurança no próprio código, em todo PR e numa execução agendada; bloqueio de dependência vulnerável, varredura agendada, Dependabot também para o npm e uma varredura de segredos no histórico inteiro (o bloqueio de segredo já está ligado no GitHub).
  3. [#117](https://github.com/luisgutobh-dev/ninho/issues/117) Revisor de PR com a skill `pipedev:revisao-seguranca-pr`: plugin habilitado no CI, credencial como segredo do GitHub e a etiqueta `revisar-seguranca`. Ele roda só nos PRs com a etiqueta, com teto de US$ 1 por revisão (decidido pelo mantenedor em 28/12/2026; o teto é ajustado depois dos 3 primeiros cards). O agente põe a etiqueta ao abrir um PR que cruza uma fronteira de confiança, e o mantenedor confere antes do merge.
- **3. Ambiente local e observabilidade (3 cards)**
  1. [#118](https://github.com/luisgutobh-dev/ninho/issues/118) `supabase/config.toml`, `compose.yaml`, `.env.example`, `scripts/dev-up` e o README de como subir, com a conferência de migrações do ADR 0010 no CI.
  2. [#119](https://github.com/luisgutobh-dev/ninho/issues/119) OpenTelemetry, logs em JSON mascarados e feature flags por variável de ambiente.
  3. [#120](https://github.com/luisgutobh-dev/ninho/issues/120) Telemetria de tokens do Claude Code.
- **4. A casa no ar (4 cards)**
  1. [#121](https://github.com/luisgutobh-dev/ninho/issues/121) Pilha `ninho-casa`, imagem do monólito, Caddy e `scripts/casa-up`.
  2. [#122](https://github.com/luisgutobh-dev/ninho/issues/122) `tailscale serve` com a regra de acesso, SMTP do Gmail, modelo do e-mail em português e URLs de retorno. Do Supabase, publica só `/auth/v1`; e a política de segurança de conteúdo do PWA ganha os endereços da API e do Auth.
  3. [#124](https://github.com/luisgutobh-dev/ninho/issues/124) (card 4.4) Deploy buscado pelo PC a cada merge. Migração na casa é só `supabase migration up` (ADR 0006), com uma cópia local do banco logo antes (ADR 0014). O `casa-up` passa a recusar o que não está na `main`, e a mudança do `casa/supabase/config.toml` chega à casa sem apagar nada.
  4. [#161](https://github.com/luisgutobh-dev/ninho/issues/161) (card 4.5) Papel próprio do monólito no Postgres da casa e a senha padrão da CLI reavaliada, antes das primeiras contas reais (#128).
- **5. Walking skeleton (4 cards)**
  1. [#125](https://github.com/luisgutobh-dev/ninho/issues/125) **Autorização por rota**, que é item da fundação, sobre a primeira rota (`GET /v1/eu`): o guarda global que nega por padrão e o teste que enumera as rotas e quebra o build se faltar uma na matriz. A matriz já cobre os três papéis, o removido e o pedido sem sessão, com membros fictícios nos testes. O card cria `docs/seguranca/modelo-de-ameacas.md` a partir da seção 10 do design doc e faz a configuração de produção recusar adaptador em memória (ADR 0007).
  2. [#126](https://github.com/luisgutobh-dev/ninho/issues/126) Entrar pelo link ou código, com o contrato OpenAPI entre o PWA e a API e o teste de que as tabelas do Ninho não aparecem na API de dados do Supabase (ADR 0008). Um teste num Auth de verdade prova que senha não entra.
  3. [#127](https://github.com/luisgutobh-dev/ninho/issues/127) Criar a família e ver a tela Hoje vazia.
  4. [#128](https://github.com/luisgutobh-dev/ninho/issues/128) Rodar na casa, com o teste E2E, a varredura de acessibilidade e o teste de instalar e entrar nos celulares dos outros dois membros.

## 8. Infraestrutura nova

Nenhuma destas peças existe ainda. Tudo custa US$ 0 e é descrito por código ou script no repositório. Fonte: [infraestrutura](../infraestrutura.md#identidade-e-família).

| Peça | Escopo |
| --- | --- |
| Pilha de desenvolvimento: Postgres e Auth da CLI do Supabase, com caixa de e-mail de teste | 3 |
| `grafana/otel-lgtm`, perfil `obs` (opcional) | 3 |
| Pilha `ninho-casa`: Postgres e Auth, em `casa/supabase/`, com `scripts/casa-up` | 4 |
| Imagem do monólito e Caddy com o build do PWA | 4 |
| `tailscale serve` e a regra de acesso que só libera as portas publicadas (ADR 0013) | 4 |
| SMTP da conta Gmail dedicada, com a senha de app como segredo (ADR 0008) | 4 |
| Deploy a cada merge: um agendador no PC busca a versão nova da `main` com o CI verde e a instala, com aviso quando falhar | 4 |

O Storage não entra: a Identidade não guarda arquivos.

**Por que o PC busca sozinho** (decidido pelo mantenedor em 28/12/2026): o GitHub não alcança o PC, que fica na rede privada, e um runner do GitHub instalado nele deixaria um PR de um fork executar código na máquina com os dados da família, porque o repositório é público.

## 9. Spikes e pré-requisitos

| Pergunta | Prazo | O que muda com a resposta |
| --- | --- | --- |
| S1 ([#111](https://github.com/luisgutobh-dev/ninho/issues/111)). No Android, com o PWA instalado pelo endereço do Tailscale, dá para entrar pelo link e pelo código, e a CLI do Supabase assina o token com chave assimétrica? | 1 dia, antes do ciclo, nos celulares dos três membros (ADR 0008) e numa pilha sem dados reais | Se só o código funcionar, o link fica para o computador; se nenhum funcionar, o ADR 0008 volta a ser discutido antes do ciclo |

**Resposta do S1 (29/12/2026):** link e código funcionam no Android do mantenedor, e o PWA instalado fica com a sessão depois do link aberto no Chrome. A CLI assina com chave assimétrica (ES256). O ADR 0008 não muda. Os celulares dos outros dois membros são testados no card 5.4, por decisão do mantenedor (31/12/2026; antes era no 4.2, quando a tela Entrar ainda não existe). Detalhes e cuidados para a casa na [nota da issue](https://github.com/luisgutobh-dev/ninho/issues/111#issuecomment-8200706525).

- [x] Aceite do [ADR 0014](../adr/0014-perfil-casa-roda-em-ubuntu.md), o PC em Ubuntu: inicialização e deploy (mantenedor, 28/12/2026)
- [x] Conta Gmail dedicada ao Ninho, com verificação em duas etapas e senha de app (mantenedor, antes do spike S1)
- [x] Tailscale no PC e no celular do mantenedor (antes do spike S1)
- [ ] Tailscale nos celulares dos outros dois membros (mantenedor, no card 5.4, com a regra de acesso do 4.2 valendo)
- [x] Pitch aprovado (mantenedor, 28/12/2026)
- [ ] Cards escritos no passo 10 (mantenedor, antes do ciclo)

## 10. Conta do apetite

Ritmo hipotético de 6 cards por semana (seção 2).

| Opção | O que inclui | Cards | Semanas | O que a família ganha |
| --- | --- | --- | --- | --- |
| **A. Fundação e login** | Escopos 1 a 5 | 17 | ~2,8 → apetite de **3 semanas** | O administrador entra e cria a família; a base fica pronta para todos os módulos |
| B. Os três com conta | A, mais convite, tela Família, remoção e a entrada dos três | 22 | ~3,7 → apetite de **4 semanas** | As 3 contas, e a Memória de gastos liberada |
| C. MVP inteiro do PRD | B, mais troca de papel, perfil e apagamento | 27 | 4,5 → apetite de **5 semanas** | O módulo completo |

**Escolhida: A** (mantenedor, 28/12/2026). Cabe: 17 cards ÷ 6 por semana = ~2,8 semanas. A escolha foi feita com uma estimativa de 15 cards; ao listar os cards um a um, a conta subiu para 17, e a folga caiu para cerca de 1 card. Em 29/12/2026 o backup saiu do ciclo: ficam 16 cards, ~2,7 semanas, com folga de cerca de 2. Em 31/12/2026 a revisão de segurança do 4.1 trouxe o card 4.5: 17 cards, com folga de cerca de 1.

**Se faltar tempo**, a proposta é cortar nesta ordem: telemetria de tokens e revisor automático de PR (a revisão de segurança continua sendo feita à mão). Os dois são itens da fundação, então o corte é decidido pelo mantenedor e vira adaptação em [`processos.md`](../processos.md#adaptações). Não se corta a autorização por rota nem o CI.

## 11. Hill chart

Preencher quando o ciclo começar.

| Escopo | Posição | Nota | Data |
| --- | --- | --- | --- |

## 12. Fechamento (circuit breaker)

Preencher no fim do ciclo. O que não terminar em 3 semanas não é prorrogado: volta para o shaping, junto com o ciclo 2.
