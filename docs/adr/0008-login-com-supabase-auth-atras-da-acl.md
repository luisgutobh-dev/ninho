# 8. Login por link mágico com o Supabase Auth, atrás da ACL da Identidade

Data: 10/12/2026

## Status

Aceita em 24/12/2026 (issue #70)

## Contexto

O login do Ninho é por link mágico no e-mail (pergunta 7 do [PRD geral](../prd.md), decidida em 09/12; RF-I-05). Falta escolher quem gera o link, envia o e-mail e mantém a sessão. É a decisão D8 do [design doc da Memória de gastos](../design/memoria-de-gastos-design-doc.md#d8-autenticação-adr-do-login-já-previsto-no-prd-geral) e a condição de entrada da etapa 1 do roadmap: o walking skeleton da Identidade e família começa por ela.

Forças em jogo:

- **Requisitos da Identidade** ([PRD do módulo](../prd/identidade-e-familia.md)): RF-I-05 (entrar e recuperar o acesso sozinho pelo e-mail; link usado ou vencido é recusado), RNF-I-02 (pelo menos 30 dias sem entrar de novo no mesmo aparelho), RNF-I-03 (membro removido tem o próximo pedido negado, sem esperar a sessão expirar) e RNF-P-09 (sessão segura, segredos fora do código).
- **Já decidido no domínio** (10/12/2026, [mapa de contextos](../dominio/mapa-de-contextos.md)): o provedor de login é um contexto externo atrás de uma ACL da Identidade, que traduz "conta autenticada" em membro. A Identidade não guarda senha nem sessão ([canvas da Identidade](../dominio/canvas-identidade.md)). Cada pedido de qualquer módulo consulta a Identidade (`QuemEOMembro`), e é essa consulta que garante o RNF-I-03, não a expiração da sessão.
- **Ambientes:** o desenvolvimento usa a CLI do Supabase, que já sobe o Auth e um servidor de e-mail de teste ([ADR 0005](0005-ambiente-local-espelha-a-nuvem.md)); o MVP roda numa pilha da CLI no PC de casa, acessada pelo Tailscale ([ADR 0006](0006-mvp-roda-no-pc-de-casa-antes-da-nuvem.md)); depois vai para o Supabase da nuvem ([ADR 0002](0002-hospedagem-e-infraestrutura.md)).
- **Custo** (RNF-P-11): grátis primeiro, sem cartão que permita cobrança automática.
- **Origens separadas:** o PWA e a API ficam em origens diferentes, em casa e na nuvem (ADR 0006), então cookie de sessão da API exige configuração entre origens.
- **Fatos sobre o Supabase Auth (consultados em 10/12/2026):** no plano gratuito a sessão não expira sozinha (o refresh token não vence, mas só serve uma vez), e os controles de duração da sessão são do plano Pro; o token de acesso vale 1 hora por padrão ([sessões](https://supabase.com/docs/guides/auth/sessions)). O SMTP padrão só envia para endereços da equipe do projeto, 2 por hora, e não serve para produção; com SMTP próprio o limite sobe para 30 por hora e os modelos de e-mail continuam editáveis no plano gratuito ([SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [modelos](https://supabase.com/changelog/46599-changes-to-email-template-customisation-on-free-tier)).
- **Fatos sobre o envio (10/12/2026):** o Resend tem plano gratuito de 3.000 e-mails por mês e 100 por dia ([preços](https://resend.com/pricing)), mas sem domínio verificado só envia para o e-mail da própria conta ([erro 403](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain)); o Ninho ainda não tem domínio. Uma conta Gmail com senha de app envia por SMTP, de graça, até cerca de 500 e-mails por dia. A família tem três pessoas.

## Alternativas consideradas

| Opção | Prós | Contras |
| --- | --- | --- |
| **Supabase Auth, com SMTP próprio** | Link mágico, sessão, recuperação de acesso e uso único do link prontos; já vem na pilha da CLI usada em dev e na casa, e no Supabase da nuvem, sem peça nova; grátis; a sessão do plano gratuito atende o RNF-I-02 | Acopla a conta ao Supabase além do banco; exige um SMTP próprio em todos os ambientes menos o dev; controles de sessão finos só no plano pago |
| Link mágico próprio no NestJS (token de uso único, sessão própria, envio por SMTP) | Nenhum fornecedor de autenticação; bom para estudar token, sessão e rotação | Código de segurança para escrever, testar e manter (expiração, uso único, rotação, revogação, limite de tentativas); a recuperação de acesso também é nossa |
| Better Auth (biblioteca) no NestJS, com o plugin de link mágico | Dados no nosso Postgres; sem serviço externo além do e-mail | Mais uma dependência a acompanhar; a sessão por cookie entre as origens do PWA e da API precisa de configuração; não vem na pilha local que já existe |
| Serviço hospedado (Clerk, Auth0) | Painel, link mágico e sessão prontos | Mais um fornecedor e mais uma conta; as contas da família ficam fora do nosso banco e da pilha da casa (o PC deixa de funcionar sozinho); limites e preços do plano gratuito mudam sem aviso |

Para o envio do e-mail, que qualquer uma das opções acima precisa:

| Opção | Prós | Contras |
| --- | --- | --- |
| **Conta Gmail dedicada, com senha de app** | Grátis, sem domínio; cerca de 500 por dia, muito acima do uso | Remetente @gmail.com; mais uma conta para guardar; depende da política do Google para senha de app |
| Resend com domínio próprio | Entrega melhor, remetente do Ninho, painel de envios | Exige comprar e manter um domínio |
| Brevo sem domínio | Grátis, 300 por dia | Troca o remetente por um endereço do Brevo e tende a cair no spam |

## Decisão

**Usar o Supabase Auth para o link mágico e a sessão, com e-mail enviado pelo SMTP de uma conta Gmail dedicada ao Ninho. O Auth fica atrás da ACL da Identidade, e o resto do Ninho só conhece membro, papel e família.** (Escolhas do mantenedor em 10/12/2026: provedor e SMTP.)

| Peça | Como fica |
| --- | --- |
| PWA | Usa a biblioteca do Supabase só para o Auth: pede o link e o código (`signInWithOtp`, fluxo PKCE, `emailRedirectTo` no endereço do PWA), troca pela sessão o código do link ou o de 6 dígitos que a pessoa digitar (`verifyOtp`) e renova o token de acesso. Manda o token de acesso em `Authorization: Bearer` em cada chamada à API `/v1`. O PWA não lê nem grava dados pelo Supabase. |
| API (módulo `identidade`, adaptador da ACL) | Recebe o token do guard da Identidade ([ADR 0011](0011-fronteira-entre-modulos.md)) e o valida pelas chaves públicas do projeto (JWKS), sem chamar o Supabase a cada pedido. Isso exige o projeto com chaves de assinatura assimétricas, e não o segredo HS256 antigo; conferir no spike que a CLI e a nuvem as oferecem, e, se não, validar com o segredo do projeto guardado no backend. A ACL e traduz `sub` e e-mail em `ContaAutenticada`. Daí em diante, `QuemEOMembro` responde membro, papel e família, ou negado. Nenhum outro módulo vê o token nem tipos do Supabase. |
| E-mail | SMTP de uma conta Gmail criada só para o Ninho, com verificação em duas etapas e senha de app, e o modelo do link mágico em português, com o link e o código de 6 dígitos. Limite de envio do Auth em 30 por hora. No desenvolvimento, o servidor de e-mail de teste da CLI recebe os links e nada sai da máquina. Trocar para um provedor transacional (Resend com domínio próprio) é só trocar a configuração do SMTP. |
| Sessão | A do Supabase: token de acesso de 1 hora e refresh token que não expira, usado uma vez. Atende o RNF-I-02 sem configuração. "Sair do aparelho" (glossário) encerra só a sessão daquele aparelho. |
| Remoção (RNF-I-03) | Garantida pela consulta à Identidade a cada pedido: membro removido é negado mesmo com token válido. Como reforço, a ACL encerra as sessões da conta no Supabase (comando "encerrar as sessões de uma conta" do canvas). A forma é conferida no spike: a chamada de administração `signOut` pede o token da própria pessoa, então o caminho provável é bloquear a conta pela API de administração ou apagar as sessões dela. |
| Convite (RF-I-02) | É do Ninho, não do Supabase: o link do convite leva ao login, e depois do login a Identidade aceita o convite para a conta. |
| Dados do Supabase fora do alcance do PWA | As tabelas do Ninho não ficam expostas pela API de dados automática do Supabase (esquema próprio fora da lista exposta, ou a API de dados desligada). Só o backend acessa o Postgres. |
| Ambientes | Dev: Auth da CLI. Casa: Auth da pilha `ninho-casa`, com `site_url` e URLs de retorno no endereço do Tailscale e o SMTP da conta Gmail (o servidor de teste da CLI não entrega e-mail de verdade). Nuvem: Auth do projeto Supabase, com as contas migradas pelo `pg_dump` já previsto no ADR 0006. |
| Segredos | Chave de serviço do Supabase e senha do SMTP só no backend e na configuração do Auth, nunca no PWA nem no repositório. |

## Consequências

- O walking skeleton pode começar: login, sessão e recuperação de acesso não têm código próprio, só a ACL e os testes dela.
- O RNF-I-03 não depende do provedor: trocar de provedor (critério de parada do PRD da Identidade) mexe só no adaptador da ACL e no PWA.
- Validar o token pela JWKS evita uma chamada ao Supabase por pedido; o custo é que um token de acesso continua válido por até 1 hora depois de "sair do aparelho". A consulta à Identidade fecha esse buraco para quem foi removido; para quem só saiu do aparelho, o risco é aceito.
- Passa a ser obrigatório: a conta Gmail do Ninho, com a senha de app guardada como segredo, antes de a família começar; o modelo do e-mail em português; a lista de URLs de retorno por ambiente; o teste de que as tabelas do Ninho não aparecem na API de dados do Supabase; e os testes de autorização do RNF-I-01, que tratam token inválido, vencido e de conta sem membro.
- Qualquer pessoa com e-mail pode pedir um link e virar conta no Supabase. Sem membro nem convite, ela só pode criar uma família (RF-I-01). Na casa isso fica atrás do Tailscale; antes da nuvem, avaliar se a criação de família precisa de um convite do mantenedor.
- O link aberto fora do navegador em que foi pedido (por exemplo, no navegador interno de um app de e-mail) falha a troca do PKCE. Por isso o e-mail traz o link e também o código de 6 dígitos, e o PWA aceita os dois (decisão do mantenedor em 10/12/2026; o RF-I-05 passa a dizer "link mágico ou código" no design doc da Identidade). Os dois caminhos são conferidos num spike, nos celulares da família, antes do walking skeleton ir para a casa.
- Risco aceito: o remetente é um @gmail.com e a entrega depende das regras do Google para senha de app. Os limites do Gmail (cerca de 500 por dia) e do Auth (30 por hora) são muito maiores que o uso de uma família, mas mudam com o tempo e entram na lista de cotas a conferir antes de cada deploy.

**Revisar quando:** o Supabase mudar o Auth do plano gratuito (duração de sessão, limite de usuários, modelo de e-mail); o spike do link mágico falhar nos celulares da família; o Google bloquear o envio por senha de app ou o link cair no spam com frequência (aí, Resend com domínio próprio); ou o Ninho trocar o Supabase por outro Postgres.
