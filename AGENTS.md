# Ninho: instruções para agentes

Vale para qualquer agente de código. O que é só do Claude fica no `CLAUDE.md`.

- Fale em português.
- **Processo:** o Ninho segue o processo de construção descrito em [`docs/processos.md`](docs/processos.md). Antes de qualquer trabalho, leia esse arquivo e o processo para o qual ele aponta.
- **Fonte da verdade:** os documentos em `docs/`. Toda mudança neles entra por pull request, com issue antes. A `main` é protegida.
- **Pull requests:** o corpo do PR liga a issue com a palavra-chave em inglês, `Closes #N`, para o GitHub fechá-la no merge. "Fecha #N" não fecha.
- **Dados:** nenhum dado real da família no repositório. Exemplos sempre fictícios (Responsável A, Responsável B, Dependente, Banco 1, Banco 2); logs mascarados.
- **Decisões:** decisão que alguém pode questionar vira ADR em `docs/adr/`. ADR aceito não muda; um novo o substitui.
- **Consolidação:** quando um passo muda uma decisão anterior, o documento anterior é atualizado no mesmo PR.
- **Lições:** não entram nos documentos de modelo.

## Onde fica cada coisa

- Contexto do projeto e PRD: `docs/case.md` e `docs/prd.md`; PRD de cada módulo em `docs/prd/`
- Modelo de DDD (estratégico e tático): `docs/ddd/mapa-estrategico.md`; domínio de cada módulo em `docs/dominio/`
- Decisões de arquitetura: `docs/adr/`, uma por arquivo
- Diagramas C4 do sistema inteiro (níveis 1 e 2): `docs/arquitetura.md`; o nível 3 fica no design doc de cada módulo
- Infraestrutura geral (desenho único de onde roda cada peça, juntando os design docs): `docs/infraestrutura.md`
- Design system, protótipos e design docs: `docs/design/` (fontes do canvas em `docs/design/prototipos/`; toda mudança no canvas entra aqui por PR)
- Processo do Ninho (módulos, adaptações e onde estamos): `docs/processos.md`
