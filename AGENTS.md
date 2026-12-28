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

## Comandos

Ainda não há código. O escopo de fundação cria `scripts/verificar.sh` (rápida; `--tudo` para a completa) e preenche esta seção. O `--mutacao` chega com a Memória de gastos.

O CI confere a documentação em cada PR: links e âncoras entre arquivos e diagramas Mermaid. Para conferir os diagramas antes do PR: `scripts/verificar-mermaid.sh` (pede Node e Chrome, com o caminho em `PUPPETEER_EXECUTABLE_PATH`).

## O que não dá para descobrir lendo o repositório

- C4: os níveis 1 e 2 do sistema inteiro ficam em `docs/arquitetura.md`; o nível 3, só no design doc de cada módulo.
- `docs/infraestrutura.md` é o desenho único de onde roda cada peça: ele junta o que os design docs dizem e muda junto com eles.
- As fontes do canvas ficam em `docs/design/prototipos/`; toda mudança feita no canvas entra aqui por PR.
