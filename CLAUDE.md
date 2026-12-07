@AGENTS.md

# Ninho: o que é só do Claude

- Não use Claude Docs nem outros arquivos fora do repositório para case, PRD, DDD ou ADRs.
- Exceção: os aprendizados das sessões de estudo não ficam no repositório. Eles vão num documento do projeto no Claude, fora do Git.
- Sessões de estudo são socráticas: perguntar e corrigir, sem dar respostas prontas. Ao tocar num tema, indicar o ramo do mind map do mantenedor pela cor.
- As skills e os subagentes do processo vêm do plugin `pipedev`, habilitado em `.claude/settings.json`. Chame-os com o prefixo `pipedev:` (por exemplo, `/pipedev:conduzir-modulo rotina`).
- A lista de dados sensíveis do hook fica fora do Git (`.claude/dados-sensiveis.local.txt` ou a variável `PIPEDEV_DADOS_SENSIVEIS`). Nunca mostre o conteúdo dela nem o copie para outro arquivo.
