# Ninho

App da família para o dia a dia, no navegador e no celular (PWA mais um app Android de captura), com seis módulos: Identidade e família (login e pessoas, o primeiro a entrar, porque todos os outros dependem dele), Memória de gastos, Rotina, Agenda e lembretes, Consumo e Despensa. É também um case de estudo de system design.

O código está no começo: por enquanto só o esqueleto do monólito (`src/`) e do PWA (`pwa/`). Os comandos estão no [AGENTS.md](AGENTS.md#comandos).

## Como rodar na sua máquina

Pede Linux com Docker Engine e Docker Compose (testado no Ubuntu) e a versão do Node indicada no [AGENTS.md](AGENTS.md#comandos).

```bash
npm ci
scripts/dev-up      # Postgres, Auth e caixa de e-mail de teste; cria o .env
npm run start:dev   # monólito, em http://127.0.0.1:3000/saude
npm run dev         # PWA, em http://localhost:5173 (em outro terminal)
```

- Os e-mails de login não saem da máquina: aparecem em `http://127.0.0.1:54324`.
- `scripts/dev-up --obs` sobe também o Grafana local, em `http://127.0.0.1:3001`.
- Para parar, `npx supabase stop` e `docker compose --profile obs down`. Os dados do banco e do Grafana ficam guardados.

### A casa: o Ninho que a família usa

Uma segunda pilha, separada da de desenvolvimento, que liga com o PC. Ela só roda de uma cópia própria do repositório, em `~/ninho-casa`, que fica na `main`: assim nenhuma migração em desenvolvimento chega aos dados da família.

```bash
git clone https://github.com/luisgutobh-dev/ninho.git ~/ninho-casa
cd ~/ninho-casa && npm ci
scripts/casa-up       # a primeira vez constrói as imagens e leva alguns minutos
sudo cp casa/ninho-casa@.service /etc/systemd/system/
sudo systemctl enable --now "ninho-casa@$USER"   # daqui em diante, sobe sozinha ao ligar o PC
```

- `scripts/casa-status` mostra a versão instalada e o que está no ar. Se algo falhou ao ligar, `journalctl -u "ninho-casa@$USER"` diz o quê.
- O PWA fica em `http://127.0.0.1:15380` e o monólito em `http://127.0.0.1:15300/saude`, só neste PC. O acesso pelo celular chega com o card #122.
- Mudou o `casa/supabase/config.toml`? O `casa-up` não o aplica numa pilha no ar: em `~/ninho-casa`, rode antes `npx supabase stop --project-id ninho-casa`, sem `--no-backup`, que os dados ficam. O `casa-status` acusa se o login no ar ainda aceitar senha.
- Os segredos são criados na primeira vez, em `~/.config/ninho-casa`. Não os copie para o repositório nem os apague: sem eles, todos precisam entrar de novo.
- Deixe a suspensão automática desligada na tomada, nas configurações de energia do Ubuntu.
- Para conferir que nada responde na rede de casa, com a casa no ar, copie `scripts/casa-portas` para outro computador com Linux no mesmo Wi-Fi e rode `bash casa-portas <IP do PC>`. Num celular, `http://<IP do PC>:15380` não pode abrir.
- **Nunca** use nela `supabase db reset` nem `supabase stop --no-backup`: os dois apagam os dados.

### Ver os tokens e o custo do Claude Code

Com o Grafana local no ar (`scripts/dev-up --obs`), abra o Claude Code na pasta do repositório assim, com o número da issue do card:

```bash
OTEL_RESOURCE_ATTRIBUTES=card=121 claude --settings observabilidade/claude-code.json
```

O painel fica em `http://127.0.0.1:3001/d/ninho-agente` e mostra tokens e custo por sessão, com até 2 minutos de atraso. Ele soma só o período escolhido no alto da tela, que começa em 7 dias: num card mais longo, aumente. Sem o card, a sessão aparece do mesmo jeito, só que sem número.

- **O que é enviado:** só contagens (tokens, custo, tempo, linhas, commits, PRs), e só para o seu PC. Elas vão com o id da sessão, o modelo, o terminal, a versão do sistema e os nomes de skills, agentes e ferramentas usados. Texto de prompt e de resposta não sai, e o coletor apaga o seu e-mail e a sua conta antes de guardar.
- **O custo é uma estimativa** pelo preço da API. No plano Pro ele não é cobrança: serve para comparar cards.
- **Com o Grafana parado**, o Claude Code funciona igual, mas os números daquela hora se perdem.
- **Os números ficam 90 dias.** Para apagar tudo o que o Grafana guardou, inclusive os traces do Ninho, pare-o e rode `docker volume rm ninho-dev_obs`.

## Documentação

Os documentos em `docs/` são a fonte da verdade do projeto. Toda mudança neles entra por pull request.

| Documento | O que tem |
| --- | --- |
| [Case](docs/case.md) | Os seis módulos, a arquitetura completa, ordem de construção, práticas, observabilidade e gestão do trabalho |
| [PRD](docs/prd.md) | Requisitos funcionais (RF), não funcionais de produto (RNF-P) e técnicos de estudo (RNT), riscos e roadmap |
| [Mapa de DDD](docs/ddd/mapa-estrategico.md) | Subdomínios, 8 bounded contexts, mapa de contextos e modelo tático |
| [ADRs](docs/adr/) | Decisões de arquitetura, uma por arquivo |
| [Arquitetura](docs/arquitetura.md) | Diagramas C4 do Ninho inteiro: contexto (nível 1) e contêineres (nível 2) |
| [Infraestrutura](docs/infraestrutura.md) | Desenho único de onde roda cada peça, juntando os design docs dos módulos |
| [PRD da Identidade e família](docs/prd/identidade-e-familia.md) | Login, família, membros e papéis: escopo do MVP, critérios de aceite e permissões do primeiro módulo a entrar |
| [PRD da Memória de gastos](docs/prd/memoria-de-gastos.md) | Problema, métricas, requisitos com critérios de aceite, riscos e perguntas em aberto do módulo |
| [Processo](docs/processos.md) | Módulos, adaptações e onde estamos no [pipedev](https://github.com/luisgutobh-dev/pipedev), o processo de construção que fica num repositório próprio |
| [Design](docs/design/) | Design system v0.1, protótipos dos nove fluxos e o [design doc da Memória de gastos](docs/design/memoria-de-gastos-design-doc.md) |
