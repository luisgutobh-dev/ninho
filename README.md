# Ninho

App da família para o dia a dia, no navegador e no celular (PWA mais um app Android de captura), com cinco módulos: Memória de gastos, Rotina, Agenda e lembretes, Consumo e Despensa. É também um case de estudo de system design.

Por enquanto este repositório guarda só a documentação. O código entra na primeira etapa de construção.

## Documentação

Os documentos em `docs/` são a fonte da verdade do projeto. Toda mudança neles entra por pull request.

| Documento | O que tem |
| --- | --- |
| [Case](docs/case.md) | Os cinco módulos, a arquitetura completa, ordem de construção, práticas, observabilidade e gestão do trabalho |
| [PRD](docs/prd.md) | Requisitos funcionais (RF), não funcionais de produto (RNF-P) e técnicos de estudo (RNT), riscos e roadmap |
| [Mapa de DDD](docs/ddd/mapa-estrategico.md) | Subdomínios, 7 bounded contexts, mapa de contextos e modelo tático |
| [ADRs](docs/adr/) | Decisões de arquitetura, uma por arquivo |
| [Arquitetura](docs/arquitetura.md) | Diagramas C4 do Ninho inteiro: contexto (nível 1) e contêineres (nível 2) |
| [Infraestrutura](docs/infraestrutura.md) | Desenho único de onde roda cada peça, juntando os design docs dos módulos |
| [PRD da Memória de gastos](docs/prd/memoria-de-gastos.md) | Problema, métricas, requisitos com critérios de aceite, riscos e perguntas em aberto do módulo |
| [Processo](docs/processos.md) | Módulos, adaptações e onde estamos no [processo de construção](https://github.com/luisgutobh-dev/processo-de-construcao), que fica num repositório próprio |
| [Design](docs/design/) | Design system v0.1, protótipos dos nove fluxos e o [design doc da Memória de gastos](docs/design/memoria-de-gastos-design-doc.md) |
