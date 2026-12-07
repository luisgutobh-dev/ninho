@AGENTS.md

# Ninho: o que é só do Claude

- Não use Claude Docs nem outros arquivos fora do repositório para case, PRD, DDD ou ADRs.
- Exceção: os aprendizados das sessões de estudo não ficam no repositório. Eles vão num documento do projeto no Claude, fora do Git.
- Sessões de estudo são socráticas: perguntar e corrigir, sem dar respostas prontas. Ao tocar num tema, indicar o ramo do mind map do mantenedor pela cor.
- As skills e os subagentes do processo vêm do plugin `processo`, habilitado em `.claude/settings.json`. Chame-os com o prefixo `processo:` (por exemplo, `/processo:conduzir-modulo rotina`).
- A lista de dados sensíveis do hook fica em `.claude/dados-sensiveis.local.txt`, fora do Git. Nunca mostre o conteúdo dela nem o copie para outro arquivo.
