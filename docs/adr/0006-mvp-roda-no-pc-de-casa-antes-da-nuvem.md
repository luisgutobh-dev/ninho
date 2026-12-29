# 6. O MVP da Memória de gastos roda no PC de casa antes da nuvem

Data: 04/12/2026

## Status

Aceita em 10/12/2026. Não substitui o [ADR 0002](0002-hospedagem-e-infraestrutura.md): a hospedagem de produção continua a mesma. Este ADR cria uma etapa anterior a ela. Substituída em parte pelo [ADR 0013](0013-dependente-entra-no-tailscale-da-casa.md): a regra "Usuários do Tailscale"; e pelo [ADR 0014](0014-perfil-casa-roda-em-ubuntu.md): a regra "Backup diário", o destino do backup (OneDrive) e o que inicia com o Windows; e pelo [ADR 0015](0015-backup-da-casa-espera-a-memoria-de-gastos.md): o backup com teste de restauração antes de a família começar.

## Contexto

O mantenedor decidiu em 04/12/2026 que a família vai usar a Memória de gastos rodando no PC dele, e que a nuvem do [ADR 0002](0002-hospedagem-e-infraestrutura.md) vem depois. O [ADR 0005](0005-ambiente-local-espelha-a-nuvem.md) já define o ambiente local para desenvolver. Usar de verdade, com dados reais da família, pede mais do que ele resolve:

- **Celulares precisam alcançar o PC com HTTPS (fato).** Fora de `localhost`, o navegador só instala o PWA, registra o service worker e aceita Web Push em origem HTTPS com certificado confiável.
- **O PC nem sempre está ligado.** O PWA já anota sem internet e sincroniza depois (RNF-G-01, D2 do [design doc](../design/memoria-de-gastos-design-doc.md)), então o PC desligado atrasa a sincronização mas não perde anotação.
- **Dados reais no mesmo PC do desenvolvimento.** A CLI do Supabase tem comandos que apagam o banco (`supabase db reset`, `supabase stop --no-backup`). Um comando de desenvolvimento não pode apagar os dados da família.
- **Backup (RNF-P-10):** cópia semanal, criptografada e com restauração testada, fora do domínio de falha dos dados. O disco do PC é um domínio de falha só.
- **Privacidade (RNF-P-08):** os dados financeiros ficam só dentro da família. Nada pode ficar exposto na internet aberta.
- **Custo:** a regra do ADR 0002 continua valendo (grátis primeiro, sem cartão em terceiros).
- **O que o MVP precisa (fato):** PWA, monólito, Postgres e Storage (seção 3 do design doc). A captura automática (fase 2) só começa depois de 4 semanas do MVP no ar, se o critério de parada do [PRD do módulo](../prd/memoria-de-gastos.md) não disparar.
- **Máquina (fato):** Windows 64 bits, Docker Desktop com WSL 2 (ADR 0005). A família usa Chrome no Android e no computador.

## Alternativas consideradas

### Como os celulares chegam ao PC

| Opção | Prós | Contras |
| --- | --- | --- |
| **Tailscale, plano Personal gratuito, com `tailscale serve`** | Certificado HTTPS válido no domínio `*.ts.net`, sem instalar autoridade certificadora nos celulares; funciona em casa e na rua; nada fica exposto na internet, só quem está na rede privada da família alcança o PC; até 6 usuários grátis, sem cartão | Mais um ambiente e um app em cada aparelho; o celular precisa estar com o Tailscale ligado para sincronizar |
| Caddy com autoridade certificadora local, só na rede de casa | Sem terceiros; tudo no PC | Instalar o certificado raiz em cada Android; só sincroniza em casa; o IP do PC na rede muda se o roteador não reservar |
| Túnel público (Cloudflare Tunnel, ngrok) | HTTPS público pronto, sem app nos celulares | **Eliminatória:** expõe a API com dados financeiros na internet aberta (RNF-P-08). O Cloudflare também saiu do Ninho no ADR 0004 |

### Onde ficam os dados da família

| Opção | Prós | Contras |
| --- | --- | --- |
| **Uma segunda pilha da CLI do Supabase, só para a casa** (`project_id` e portas próprios), separada da de desenvolvimento | Mesmas imagens do desenvolvimento e da nuvem (ADR 0005); nenhum comando de desenvolvimento alcança os dados da casa | Duas pilhas na mesma máquina somam memória; a CLI é feita para desenvolvimento, então a disciplina de não rodar `db reset` na pilha da casa vira regra escrita |
| Mesma pilha do desenvolvimento | Menos memória, uma pilha só | Um `db reset` apaga os dados da família |
| Supabase auto-hospedado (`docker-compose` oficial) | Feito para rodar dados reais | Mais de dez serviços e segredos; é trabalho que a nuvem vai substituir em poucas semanas |

### Para onde vai o backup

| Opção | Prós | Contras |
| --- | --- | --- |
| **Dump criptografado numa pasta sincronizada do OneDrive** | Já existe no PC; grátis; fora do disco do PC; nenhuma chave de nuvem guardada no PC | Depende do OneDrive sincronizar; o arquivo precisa sair criptografado do PC |
| Bucket S3 de backups do ADR 0004 | O mesmo destino de produção | Exige chave de longa duração no PC, o que o desenho de custo proíbe (risco de credencial vazada em [infraestrutura.md](../infraestrutura.md)) |
| Outro disco ou pendrive | Sem nuvem | Fica na mesma casa; depende de alguém lembrar |

## Decisão

**Rodar o MVP da Memória de gastos no PC do mantenedor, numa pilha "casa" separada do desenvolvimento, acessada pelos celulares através do Tailscale, com backup criptografado no OneDrive, até a mudança para a nuvem do ADR 0002.**

| Peça | No PC, perfil casa |
| --- | --- |
| Postgres, Storage e Auth | Segunda pilha da CLI do Supabase em `casa/supabase/`, com `project_id` `ninho-casa` e portas diferentes das do desenvolvimento |
| Monólito NestJS | A mesma imagem Docker do Lightsail, com `restart: unless-stopped`, apontando para a pilha da casa |
| PWA | O build de produção do Vite, servido por um container Caddy, com `restart: unless-stopped` |
| Entrada HTTPS | `tailscale serve` publica o PWA em `https://<pc>.<tailnet>.ts.net` e a API e o Storage em portas próprias do mesmo nome, só dentro da rede privada da família |
| Sentry, PostHog, Grafana | Desligados; logs no Docker. O PostHog entra se a medição do MVP precisar dele antes da nuvem |
| Fase 2 (filas, MongoDB, Redis, captura) | Não roda na casa: a captura começa já na nuvem |

Regras:

- **Origens separadas, como na nuvem.** PWA e API ficam em origens diferentes (como Vercel e Lightsail), para o CORS e as URLs assinadas se comportarem como em produção.
- **URL assinada alcançável pelos celulares.** O endereço público do Storage na pilha da casa é o do Tailscale, não `127.0.0.1`. Isso é confirmado num spike antes de a família começar.
- **A pilha da casa não se reseta.** O `scripts/casa-up` sobe a pilha sem nenhum comando destrutivo, e os scripts de desenvolvimento recusam rodar com o `project_id` `ninho-casa`. Migração de esquema na casa é só `supabase migration up`.
- **PC sempre que possível ligado:** suspensão desligada quando está na tomada, Docker Desktop e Tailscale iniciando com o Windows. Desligado, as anotações esperam no celular (RNF-G-01).
- **Backup diário:** uma tarefa do Agendador de Tarefas do Windows faz o dump do Postgres e copia o Storage, criptografa com uma chave que fica fora do PC (guardada pelo administrador) e grava numa pasta do OneDrive. Ficam as cópias de 8 semanas. A restauração é testada uma vez, numa pilha descartável, antes de a família começar.
- **Usuários do Tailscale:** só os responsáveis (o mantenedor e a Responsável B). O dependente não precisa: a Memória de gastos não tem tela para ele.

### Mudança para a nuvem

Acontece no que vier primeiro:

1. O critério de parada do PRD do módulo foi avaliado (4 semanas do MVP no ar) e a fase 2 vai começar;
2. o PC ficou indisponível por tempo suficiente para atrapalhar o uso da família;
3. o mantenedor decide antes.

Passos: fundação de nuvem do passo 10 do [processo](../processos.md) pronta; `pg_dump` da pilha da casa restaurado no Supabase da nuvem (inclui o esquema de autenticação, se o login for o Supabase Auth); arquivos do bucket `cupons` copiados; PWA instalado de novo no endereço da Vercel, porque a origem muda; pilha da casa desligada e mantida como cópia por 30 dias.

## Consequências

- A família usa o MVP sem esperar a fundação de nuvem, e o custo da AWS só começa quando a fase 2 se aproxima. As 4 semanas do critério de parada podem correr no PC.
- O ambiente da casa usa as mesmas imagens do desenvolvimento e da nuvem (ADR 0005), então o que roda na casa é o que vai para a nuvem; a mudança é de dados e de endereço, não de código.
- Mais um ambiente: o Tailscale, num plano gratuito, com app em dois celulares e no PC. Se o celular estiver com o Tailscale desligado, a anotação espera no aparelho até ele ligar.
- A disponibilidade depende do PC e da internet de casa. Isso fica abaixo do RNF-P-07, e é aceito só nesta etapa e só para a Memória de gastos, que funciona offline. Módulos que precisam do servidor sempre ligado (lembretes da Agenda, RNF-P-02) não rodam na casa.
- A troca de origem na mudança para a nuvem obriga a reinstalar o PWA. As anotações ainda na fila do aparelho precisam ser sincronizadas antes da troca; o roteiro da mudança confere a fila vazia nos dois celulares.
- Passam a ser obrigatórios antes de a família começar: `casa/supabase/config.toml`, `scripts/casa-up`, a tarefa de backup com um teste de restauração, e o spike da URL assinada pelo Tailscale.
- Duas pilhas do Supabase no mesmo PC disputam memória. A de desenvolvimento só sobe quando o mantenedor está programando.

**Revisar quando:** o Tailscale mudar o plano gratuito; a URL assinada não funcionar pelo Tailscale no spike; o PC não der conta das duas pilhas; ou a família quiser outro módulo que precise de servidor sempre ligado antes da nuvem.
