# Ninho

App da família para o dia a dia, no navegador e no celular (PWA mais um app Android de captura), com seis módulos: Identidade e família (login e pessoas, o primeiro a entrar, porque todos os outros dependem dele), Memória de gastos, Rotina, Agenda e lembretes, Consumo e Despensa. É também um case de estudo de system design.

O código está no começo: por enquanto só o esqueleto do monólito (`src/`) e do PWA (`pwa/`). Os comandos estão no [AGENTS.md](AGENTS.md#comandos).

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
