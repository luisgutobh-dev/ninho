# 14. O perfil casa roda em Ubuntu, com backup no Google Drive e deploy buscado pelo PC

Data: 28/12/2026

## Status

Aceita em 28/12/2026 (issue #107). Substitui em parte:

- o [ADR 0005](0005-ambiente-local-espelha-a-nuvem.md): a regra "Windows";
- o [ADR 0006](0006-mvp-roda-no-pc-de-casa-antes-da-nuvem.md): a regra "Backup diário", o destino do backup (OneDrive) e, na regra "PC sempre que possível ligado", o que inicia com o Windows.

O resto dos dois continua valendo.

Substituída em parte pelo [ADR 0015](0015-backup-da-casa-espera-a-memoria-de-gastos.md): a seção "Backup", o aviso de falha do backup e o teste de restauração antes de a família começar.

## Contexto

Os ADRs 0005 e 0006 foram escritos para um PC com Windows, WSL 2 e Docker Desktop. Desde 23/12/2026 o PC do mantenedor roda Ubuntu, sem Windows. Três regras deixaram de funcionar: a pilha que inicia com o Windows, o backup pelo Agendador de Tarefas e a pasta sincronizada do OneDrive, que não tem cliente oficial para Linux. E uma pergunta nunca foi respondida: como uma versão nova chega à casa depois do merge.

As três dependem do mesmo fato, o sistema do PC, e são trocadas juntas para o perfil casa ter uma descrição só.

Forças em jogo:

- **Backup (RNF-P-10):** cópia pelo menos semanal, criptografada, com restauração testada e fora do disco do PC.
- **Apagar de verdade (RNF-P-15):** o dado apagado some dos backups quando a cópia expira.
- **Privacidade (RNF-P-08) e segurança (RNF-P-09):** o PC guarda os dados reais da família e nada dele fica exposto na internet.
- **Repositório público (fato):** qualquer pessoa pode abrir um PR a partir de um fork. O GitHub recomenda runner próprio só em repositório privado ([documentação](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/add-runners)).
- **O PC desliga (ADR 0006):** uma tarefa marcada para uma hora em que ele estava desligado não pode ser perdida.
- **Custo:** grátis e sem cartão em terceiros (ADR 0002).
- **Credencial no PC:** o ADR 0006 recusou o S3 para não guardar no PC uma chave de longa duração da AWS, que pode gerar cobrança.

## Alternativas consideradas

### Como a pilha roda e inicia

| Opção | Prós | Contras |
| --- | --- | --- |
| **Docker Engine e systemd** | Roda direto no Linux, como no Lightsail; o serviço do Docker inicia com o PC, antes de alguém entrar na conta; o timer do systemd com `Persistent=true` [recupera a execução perdida](https://www.man7.org/linux/man-pages/man5/systemd.timer.5.html) com o PC desligado | Sem tela gráfica; porta publicada pelo Docker [passa por cima do `ufw`](https://docs.docker.com/engine/install/ubuntu/), o que pede uma regra própria |
| Docker Desktop para Linux e cron | Tela gráfica, a mesma ferramenta de antes | [Roda numa máquina virtual](https://docs.docker.com/desktop/setup/install/linux/), que gasta mais memória; é feito para a sessão gráfica de quem programa; o cron não recupera execução perdida |

### Para onde vai o backup

| Opção | Prós | Contras |
| --- | --- | --- |
| **Google Drive da conta Gmail do Ninho, pelo rclone** | Conta que o ADR 0008 já exige; [15 GB grátis](https://support.google.com/drive/answer/9312312), muito acima do volume; o acesso pode ficar restrito aos arquivos que o próprio rclone criou | Login e backup na mesma conta; exige registrar um aplicativo no Google; credencial de longa duração no PC |
| OneDrive, pelo rclone | Conta separada da do login; [não exige registrar aplicativo](https://rclone.org/onedrive/) | Pela configuração padrão do rclone, a credencial no PC lê e escreve no OneDrive inteiro, então pede uma conta Microsoft só do Ninho; o acesso expira após 90 dias sem uso |
| Bucket S3 do ADR 0004 | O mesmo destino de produção | Chave da AWS no PC, já recusada no ADR 0006, e a AWS começaria antes da hora |
| Outro disco ou pendrive | Sem nuvem nem credencial | Fica na mesma casa; depende de alguém lembrar |

### Como criptografar

| Opção | Prós | Contras |
| --- | --- | --- |
| **`age`, com par de chaves** | O PC só tem a chave pública, que criptografa e não abre; quem levar o PC ou a conta do Google não lê as cópias | Perder a chave privada é perder todas as cópias |
| Criptografia do próprio rclone (`crypt`) | Nada mais para instalar | A senha fica no PC, contra a regra do ADR 0006 de guardar a chave fora dele |

### Como a versão nova chega à casa

| Opção | Prós | Contras |
| --- | --- | --- |
| **O PC busca a `main` sozinho** | Nada entra no PC vindo de fora; sem credencial do GitHub, porque o repositório é público; só instala o que o mantenedor mesclou | Demora até 4 horas, ou o tempo de rodar um comando quando houver pressa; precisa avisar quando falha |
| Runner do GitHub instalado no PC | Deploy na hora, com o registro no GitHub | **Eliminatória:** um PR de um fork poderia executar código na máquina com os dados da família |
| Script rodado à mão | O mais simples | Depende de alguém lembrar; a casa fica para trás da `main` |

## Decisão

**O perfil casa roda em Ubuntu, com Docker Engine e systemd. O backup diário vai criptografado para o Google Drive da conta do Ninho, pelo rclone, e o próprio PC busca e instala cada versão da `main` com o CI verde.** (Destino do backup e forma do deploy decididos pelo mantenedor em 28/12/2026.)

**Inicialização**

- Um serviço do systemd roda `scripts/casa-up` ao ligar o PC, sem precisar de alguém entrar na conta. O `tailscale serve` é configurado com `--bg`, que [volta sozinho](https://tailscale.com/docs/reference/tailscale-cli/serve) depois de reiniciar.
- A suspensão fica desligada na tomada, como no ADR 0006.
- As portas dos contêineres da casa não respondem na rede doméstica, só pelo `tailscale serve`. Como o Docker passa por cima do `ufw`, o bloqueio é feito na cadeia `DOCKER-USER` do firewall ou publicando a porta só em `127.0.0.1`, e é conferido por um teste a partir de outro aparelho da casa.
- O ambiente de desenvolvimento (ADR 0005) usa o mesmo Docker Engine, e o repositório fica em qualquer pasta do usuário.

**Backup**

- Um backup a cada 24 horas (definido pelo mantenedor em 28/12/2026), por um timer do systemd com `Persistent=true`: faz o dump do Postgres (com o esquema de autenticação), copia o Storage quando houver, criptografa com `age` e envia pelo rclone.
- Ficam as cópias de 8 semanas. As mais antigas são apagadas de vez, sem passar pela lixeira (RNF-P-15), e só depois de o envio do dia dar certo.
- **Credencial do rclone:** fica no PC, fora do repositório, legível só pelo usuário do serviço, com o escopo `drive.file`, que só alcança os arquivos criados pelo próprio rclone. Diferente da chave da AWS, ela não gera cobrança, e as cópias estão criptografadas. O pior caso é alguém com acesso ao PC apagar as cópias.
- **Chave privada do `age`:** guardada pelo administrador em dois lugares fora do PC e fora da conta Gmail do Ninho (por exemplo, gerenciador de senhas e papel). Entra no PC só durante um teste de restauração.
- **Mesma conta para login e backup:** a conta tem verificação em duas etapas, códigos de recuperação guardados fora dela e e-mail de recuperação do mantenedor. A senha de app do SMTP e o acesso do rclone são credenciais separadas.
- O rclone usa um aplicativo registrado pelo Ninho no Google, porque o compartilhado [está sendo desligado em 2026](https://rclone.org/drive/). O aplicativo precisa sair do modo de teste: nele, o acesso expira em uma semana.

**Deploy**

- Um timer olha a `main` a cada 4 horas (definido pelo mantenedor em 28/12/2026) e ao ligar o PC. Para não esperar, o mantenedor roda o mesmo script à mão. Se há commit novo e todos os checks obrigatórios dele passaram, o PC instala; se algum ainda roda ou falhou, espera. A consulta é anônima e cabe no [limite de 60 por hora](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api).
- A cópia do repositório usada no deploy é separada da pasta de desenvolvimento e aponta só para a `main`.
- Ordem: construir a imagem, se houver migração fazer uma cópia de segurança do banco no próprio PC, rodar `supabase migration up`, trocar a versão e conferir se a aplicação responde. Se não responder, volta para a imagem anterior.
- Essa cópia não conta como o backup do dia: não vai para o Google Drive e é apagada em 7 dias.
- A migração não é desfeita junto com a imagem. Por isso, toda migração precisa funcionar também com a versão anterior do código.

**Avisos:** backup ou deploy que falha manda e-mail ao mantenedor, pelo SMTP do ADR 0008. Como a própria conta pode ser a causa da falha, `scripts/casa-status` mostra a data do último backup e a versão instalada.

## Consequências

- A casa fica mais parecida com o Lightsail: Linux com Docker, sem máquina virtual no meio.
- Cada merge chega à casa sem trabalho manual, e a proteção da `main` passa a proteger também os dados da família: o que entra nela roda no PC.
- Perder a conta Gmail do Ninho tira o e-mail de login e as cópias ao mesmo tempo. Os dados continuam no PC, e quem já entrou segue com a sessão. Risco aceito nesta etapa.
- Perder o PC e a chave privada do `age` ao mesmo tempo é perder os dados. Por isso a chave fica em dois lugares.
- **Risco em aberto:** há relatos de contas pessoais que [não conseguem publicar o aplicativo](https://forum.rclone.org/t/unable-to-publish-google-drive-client-as-docs-advise/54197) sem uma página inicial e uma política de privacidade. Isso é testado antes do ciclo. Se não der, o destino volta ao mantenedor, com o OneDrive pelo rclone como primeira alternativa.
- Passam a ser obrigatórios antes de a família começar: um teste de restauração numa pilha descartável, o teste das portas na rede de casa, o teste de um deploy que falha e volta, e o aviso de falha recebido de verdade.
- Na mudança para a nuvem, valem os ADRs 0002 e 0004, e as cópias da casa expiram em 8 semanas.

**Revisar quando:** o Google mudar as regras de acesso do aplicativo ou o espaço grátis; o PC trocar de sistema; o repositório deixar de ser público, porque a consulta passa a exigir credencial; ou um deploy automático derrubar a casa mais de uma vez no mesmo mês. Com a mudança para a nuvem, este ADR deixa de valer para a casa.
