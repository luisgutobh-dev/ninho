# 9. O front é um PWA em React com Vite, e o app de captura fica para a fase 2

Data: 10/12/2026

## Status

Aceita em 24/12/2026 (issue #70)

## Contexto

O Ninho precisa de um front para os seis módulos, começando pela Identidade e família (etapa 1) e pela Memória de gastos (etapa 3). É a decisão D1 do [design doc da Memória de gastos](../design/memoria-de-gastos-design-doc.md#d1-front-e-app-de-captura-adr-antes-da-etapa-3) e o "ADR do front" previsto no [PRD geral](../prd.md) e no [ADR 0001](0001-registrar-decisoes-de-arquitetura.md).

Forças em jogo:

- **Plataformas** ([PRD geral](../prd.md)): Chrome no Android, a partir de 360 px, e as duas últimas versões de Chrome, Edge e Firefox no computador. O mesmo front precisa servir aos dois.
- **Offline** (RNF-G-01, RNT-10): a anotação é salva no aparelho e sincronizada depois; o protótipo `salvoOffline` já mostra isso. Precisa de service worker e banco local. O mecanismo de sincronização é a decisão D2, num ADR próprio.
- **Push** (RF-N-01, [ADR 0002](0002-hospedagem-e-infraestrutura.md)): o "o que foi isso?" e os lembretes chegam por Web Push, que exige service worker e origem HTTPS.
- **Atalho de anotar** (pergunta 7 do PRD do módulo, decidida em 28/11): `shortcuts` no `manifest`, que aparece ao segurar o ícone.
- **Tudo atrás de login** (RF-I-05) e com dados da família: não há página pública para indexar.
- **Onde roda:** na casa, o build é servido por um Caddy atrás do Tailscale ([ADR 0006](0006-mvp-roda-no-pc-de-casa-antes-da-nuvem.md)); na nuvem, na Vercel (ADR 0002). Nos dois, o PWA e a API ficam em origens diferentes.
- **Captura (fase 2):** ler as notificações dos bancos exige um app Android nativo (`NotificationListenerService`). Isso só começa depois de 4 semanas do MVP no ar ([PRD do módulo](../prd/memoria-de-gastos.md)), e a forma dele depende de decisões ainda abertas (D6, leitor no app ou no backend; D7, canal da pergunta).
- **Estudo:** o [case](../case.md) prevê React no front.

## Alternativas consideradas

| Opção | Prós | Contras |
| --- | --- | --- |
| **PWA em React com Vite e vite-plugin-pwa (Workbox)** | Um front para celular e computador; build estático, servido igual pelo Caddy e pela Vercel; service worker próprio para offline, Background Sync e Web Push; ferramenta simples e rápida | Sem resposta digitada na notificação no Chrome do Android (só botões); o app de captura vai ser outra base de código |
| Next.js como PWA | Rotas, convenções e SSR prontos | SSR e componentes de servidor não ajudam numa aplicação toda atrás de login e offline; o service worker convive pior com o roteamento do servidor; precisa de servidor Node ou da Vercel, e a casa passa a ter mais um processo |
| App único em React Native (Expo), com módulo nativo de captura | Uma base no celular; notificação local com resposta digitada; widget | O computador perde o app ou ganha um segundo front; instalação fora da loja nos celulares; a captura ainda exige módulo nativo; antecipa para o MVP uma complexidade da fase 2 |
| PWA em Vue ou Svelte | Também leves e com bom suporte a PWA | Fora do que o case quer estudar; sem ganho que justifique |

## Decisão

**Fazer o front como um PWA em React e TypeScript, com build do Vite e service worker do vite-plugin-pwa no modo `injectManifest`. O app de captura da fase 2 é decidido num ADR próprio, antes da fase 2.** (Escolha do mantenedor em 10/12/2026.)

- **Service worker próprio** (`injectManifest`): o Workbox faz o precache do build, e o código nosso cuida da fila de envio offline (forma decidida no ADR do D2), do Background Sync e do Web Push.
- **Manifest:** nome, ícones, `display: standalone`, `start_url` e o atalho "Anotar gasto" em `shortcuts`.
- **Sem servidor de front:** o build é estático. Na casa, o Caddy serve o `dist/`; na nuvem, a Vercel. A mesma configuração de build serve os dois, mudando só o endereço da API por variável de ambiente no build.
- **Contrato com a API:** os tipos do cliente são gerados do OpenAPI da API `/v1`, e o teste de contrato do RNT-20 confere os dois lados (é o contrato que o [ADR 0007](0007-ordem-de-desenvolvimento-de-cada-card.md) usa no passo 2 do card).
- **Login:** pela biblioteca do Auth decidida no [ADR 0008](0008-login-com-supabase-auth-atras-da-acl.md), só para o Auth.
- Bibliotecas de rota, estado e componentes não são decisão de arquitetura: entram no card do walking skeleton e se trocam num PR.

## Consequências

- Uma base de código serve os seis módulos e os dois tipos de aparelho, e o PWA é o mesmo na casa e na nuvem.
- O service worker é nosso: offline, sincronização e push ficam explícitos e testáveis, mas é código a mais e um lugar comum de bug de cache. Passa a ser obrigatório um teste do PWA offline (anotar sem rede, voltar a rede, conferir a sincronização) no CI.
- Atualização do PWA: um service worker novo só assume quando as abas antigas fecham. O PWA mostra "nova versão, recarregar" para não deixar a família presa numa versão velha.
- A troca de origem na mudança para a nuvem obriga a reinstalar o PWA (já registrado no ADR 0006).
- A resposta ao "o que foi isso?" exige abrir o PWA. É o risco medido pelo D7; se a mediana passar de 10 min, a resposta pode vir pelo app de captura, sem mudar esta decisão.
- O Android continua precisando de um app nativo na fase 2. Esse ADR fica pendente e entra no portão do passo 8 do ciclo que levar a captura.

**Revisar quando:** a família precisar de algo que o PWA no Chrome do Android não entregue (por exemplo, a resposta digitada na notificação se mostrar decisiva no D7); o vite-plugin-pwa deixar de ser mantido; ou surgir uma tela pública que precise de SSR.
