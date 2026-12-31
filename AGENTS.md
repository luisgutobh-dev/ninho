# Ninho: instruções para agentes

Vale para qualquer agente de código. O que é só do Claude fica no `CLAUDE.md`.

- Fale em português.
- **Processo:** o Ninho segue o processo de construção descrito em [`docs/processos.md`](docs/processos.md). Ao trabalhar num passo do processo (documento em `docs/`, card ou código), use a skill `pipedev:processo` ou, sem o plugin, leia as adaptações e o "Onde estamos" desse arquivo e, no processo para o qual ele aponta, só a seção do passo. Correção de texto, dúvida e tarefa fora do processo não precisam dessa leitura.
- **Fonte da verdade:** os documentos em `docs/`. Toda mudança neles entra por pull request, com issue antes. A `main` é protegida.
- **Pull requests:** o corpo do PR liga a issue com a palavra-chave em inglês, `Closes #N`, para o GitHub fechá-la no merge. "Fecha #N" não fecha.
- **Dados:** nenhum dado real da família no repositório. Exemplos sempre fictícios (Responsável A, Responsável B, Dependente, Banco 1, Banco 2); logs mascarados.
- **Decisões:** decisão que alguém pode questionar vira ADR em `docs/adr/`. ADR aceito não muda; um novo o substitui.
- **Consolidação:** quando um passo muda uma decisão anterior, o documento anterior é atualizado no mesmo PR.
- **Lições:** não entram nos documentos de modelo.
- **Pronto:** um card só termina com a [Definition of Done](docs/definition-of-done.md) cumprida. Os princípios para o Spec Kit estão na [constitution](.specify/memory/constitution.md).

## Comandos

O monólito NestJS fica em `src/` e o PWA em `pwa/`, no mesmo repositório (npm workspaces). Pede Node 22 (a partir do 22.22.3), 24 (a partir do 24.15) ou 26.

| Comando | O que faz |
| --- | --- |
| `npm ci` | Instala as dependências dos dois e gera o cliente do Prisma |
| `scripts/dev-up` | Sobe o ambiente local: Postgres, Auth e a caixa de e-mail de teste. Com `--obs`, também o Grafana. Pede Docker e não apaga nada |
| `scripts/verificar.sh` | Verificação rápida: tipos, lint, fronteiras do ADR 0011 e testes, sem Docker. Rode antes de todo PR |
| `scripts/verificar.sh --tudo` | A completa: a rápida e os testes com Docker, num Postgres descartável com a imagem do Supabase |
| `npm run start:dev` | Sobe o monólito com recarga, depois do `scripts/dev-up`, em `http://127.0.0.1:3000` (rota de saúde: `/saude`) |
| `npm run dev` | Sobe o PWA em `http://localhost:5173` |
| `scripts/casa-up` | Sobe a pilha da casa, com os dados da família, e só roda em `~/ninho-casa` ([README](README.md#a-casa-o-ninho-que-a-família-usa)). Não apaga nada |
| `scripts/casa-status` | Mostra a versão instalada na casa e se cada peça responde |
| `npm run build` | Gera `dist/` (monólito) e `pwa/dist/` (PWA) |
| `npm run fronteiras` | Só as seis regras de fronteira, em `.dependency-cruiser.cjs`; `testes/fronteiras.test.ts` prova que cada uma falha |

No Claude Code, o hook `Stop` roda a verificação rápida sempre que o agente tenta encerrar e o faz continuar se ela falhar. É um freio, não uma garantia: ele desiste depois de 2 minutos ou de 8 tentativas seguidas, e confere a pasta em que a sessão começou. Por isso, abra o worktree com `claude --worktree`, e não no meio da sessão. Num clone ou worktree novo, rode `npm ci` primeiro.

**Mudar o banco (ADR 0010):** mude o esquema em `prisma/schema/` e gere a migração, com o ambiente local no ar:

```bash
npx supabase migration new nome_da_mudanca   # cria o arquivo em supabase/migrations/
node --env-file=.env node_modules/prisma/build/index.js migrate diff --from-config-datasource --to-schema prisma/schema --script
```

Copie o SQL para o arquivo criado, revise e aplique com `scripts/dev-up`. Nunca use `prisma migrate dev`, `prisma migrate deploy` nem `prisma db push`. Se o esquema mudar sem a migração, o `--tudo` falha e mostra o SQL que falta. O `supabase start` direto abre as portas para toda a rede de casa: use sempre o `scripts/dev-up`.

**A pilha da casa não se reseta (ADR 0006):** ela é o projeto `ninho-casa`, em `casa/`, e guarda os dados da família. Nunca rode com `--workdir casa`, nem de dentro de `casa/`, `supabase db reset` ou `supabase stop --no-backup`, e nunca `supabase stop --all --no-backup` ou `docker volume rm supabase_db_ninho-casa`. Para desenvolver, use só o `ninho-dev`.

**Gravar log (RNT-15):** só pelo `Registro`, de `src/plataforma/observabilidade/`. Cada linha é um JSON com `nivel`, `traceId`, `modulo` e `familiaId`. A mensagem é um texto fixo (variável não compila) e o que varia vai nos dados: `new Registro('identidade').info('convite criado', { familiaId, membroId })`. Só aparecem os campos da lista em `registro.ts`, no formato de cada um, e a mensagem de um erro é omitida. Para ver os traces, suba com `scripts/dev-up --obs` e abra Explore > Tempo no Grafana.

**Feature flags (RNT-19):** `flagLigada('nome-do-modulo')`, lida da variável `FLAG_NOME_DO_MODULO`. Só `true` liga.

O `--mutacao` chega com a Memória de gastos.

O CI roda `scripts/verificar.sh --tudo` em cada PR e na `main` (check `Verificação do código`), e o PR só entra com ele verde. Ele também confere a documentação: links e âncoras entre arquivos e diagramas Mermaid. Para conferir os diagramas antes do PR: `scripts/verificar-mermaid.sh` (pede Node e Chrome, com o caminho em `PUPPETEER_EXECUTABLE_PATH`).

O CI também procura falhas de segurança em cada PR:

- `Dependências vulneráveis` reprova o PR que traz pacote com vulnerabilidade alta ou crítica, inclusive de desenvolvimento. O log do check diz o pacote.
- O CodeQL comenta no PR a falha que achar no código. Alerta de segurança alto ou crítico barra o merge.
- Toda segunda-feira, o CodeQL e a varredura de dependências rodam na `main`, e o que acharem vira alerta na aba de segurança do GitHub.

Corrija o achado. Dispensar um alerta é decisão do mantenedor, com motivo e prazo por escrito.

## O que não dá para descobrir lendo o repositório

- C4: os níveis 1 e 2 do sistema inteiro ficam em `docs/arquitetura.md`; o nível 3, só no design doc de cada módulo.
- `docs/infraestrutura.md` é o desenho único de onde roda cada peça: ele junta o que os design docs dizem e muda junto com eles.
- As fontes do canvas ficam em `docs/design/prototipos/`; toda mudança feita no canvas entra aqui por PR.
