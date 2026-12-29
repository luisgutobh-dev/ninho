# Constitution do Ninho

**Versão:** 1.0.0 | **Ratificada:** com o merge do PR do card [#114](https://github.com/luisgutobh-dev/ninho/issues/114) | **Última mudança:** 2026-12-29

Os princípios que toda spec, plano e tarefa do Spec Kit respeita. Cada um é uma frase e aponta para onde a regra está; o detalhe e o motivo ficam lá.

## Princípios

1. **Os documentos mandam.** Spec que contradiz `docs/` para e pergunta. Fonte: [AGENTS.md](../../AGENTS.md) e o passo 11 do [processo](../../docs/processos.md).
2. **Nenhum dado real da família entra no repositório.** Fonte: [adaptações do processo](../../docs/processos.md#adaptações), RNF-P-08.
3. **O domínio não conhece framework, e um módulo só vê a pasta pública do outro.** Fonte: [ADR 0011](../../docs/adr/0011-fronteira-entre-modulos.md).
4. **O card nasce pelo caso de uso, com os testes antes do código.** Fonte: [ADR 0007](../../docs/adr/0007-ordem-de-desenvolvimento-de-cada-card.md).
5. **Rota sem permissão declarada é negada, no servidor.** Fonte: [design doc da Identidade](../../docs/design/identidade-e-familia-design-doc.md#o-guarda-de-autorização), RNF-P-09.
6. **Pronto é o que a Definition of Done diz.** Fonte: [Definition of Done](../../docs/definition-of-done.md).
7. **O agente propõe e o mantenedor decide:** apetite, escopo, ADR e merge. Fonte: [processo](../../docs/processos.md).

As escolhas de tecnologia estão nos [ADRs](../../docs/adr/) aceitos. Dependência de arquitetura nova pede ADR antes.

## Governança

- A constitution muda por PR, com issue antes, e a regra muda primeiro na fonte.
- Versão: maior quando um princípio sai ou muda de sentido, menor quando entra um, correção quando só o texto melhora.
- Se a constitution e a fonte divergirem, vale a fonte.
