# Definition of Done

Quando um trabalho está pronto no Ninho. Vale para pessoas e agentes: com um item em aberto, o trabalho não terminou. Se um item não se aplica ao card, o PR diz qual e por quê.

Esta lista junta o que o [processo](processos.md) e os ADRs já decidiram. Se ela e a fonte divergirem, vale a fonte.

## Card

**Comportamento**

- [ ] Cada cenário Dado/Quando/Então do card tem um teste que falhou antes do código e passa agora. O que não dá para automatizar foi conferido à mão, com a evidência no PR.
- [ ] O card que cria ou muda um caso de uso passou pelos quatro passos do [ADR 0007](adr/0007-ordem-de-desenvolvimento-de-cada-card.md#decisão), com os mesmos testes de contrato no adaptador em memória e no real. Card sem tela pula o passo 2.
- [ ] Os testes extras que o design doc do módulo pede na seção "Testes" (mutação, propriedades, acessibilidade) foram feitos.

**Verificação**

- [ ] `scripts/verificar.sh --tudo` passa, e o CI está verde.
- [ ] Nenhum teste foi desligado, pulado ou afrouxado para passar.

**Segurança e dados**

- [ ] Rota nova ou alterada tem a permissão declarada e uma linha na matriz de autorização: cada papel, o membro removido, o pedido sem sessão e, quando o dado tem dono, o pedido de outro dono.
- [ ] PR que cruza uma fronteira de confiança (rota nova, papel, dado da família, integração externa, chamada a LLM) passou pela skill `pipedev:revisao-seguranca-pr`, sem achado alto em aberto, e leva a etiqueta `revisar-seguranca`.
- [ ] Nenhum segredo nem dado real da família no código, nos testes, nos logs ou no PR.

**Documentos**

- [ ] Os documentos que o card muda foram atualizados no mesmo PR.
- [ ] Decisão que alguém pode questionar virou ADR.

**Revisão**

- [ ] O diff respeita o "Limite" e o "Não fazer" do card e cabe numa revisão de 20 a 30 minutos.
- [ ] O `revisor-de-card` leu o diff, e cada lacuna foi corrigida ou respondida no PR.
- [ ] O PR traz a evidência: o comando rodado e o fim da saída.
- [ ] O mantenedor revisou, preencheu "Minutos do mantenedor:" e fez o merge. O agente não faz merge.

**Entrega**

- [ ] O módulo novo entra atrás de uma feature flag, desligada (RNT-19).
- [ ] O último PR do card tem `Closes #N`, e a issue foi fechada pelo merge.

## O que ainda não existe

Alguns itens dependem de cards da fundação. Até o card ser mesclado, o PR diz que o item ainda não se aplica. O card que entrega um item tira a linha dele desta tabela no mesmo PR.

| Item | Chega com |
| --- | --- |
| Verificação do código no CI | [#115](https://github.com/luisgutobh-dev/ninho/issues/115) |
| Revisor automático pela etiqueta `revisar-seguranca` | [#117](https://github.com/luisgutobh-dev/ninho/issues/117) |
| Testes com Docker no `--tudo` | [#118](https://github.com/luisgutobh-dev/ninho/issues/118) |
| Feature flags | [#119](https://github.com/luisgutobh-dev/ninho/issues/119) |
| Matriz de autorização | [#125](https://github.com/luisgutobh-dev/ninho/issues/125) |
| Mutação | Memória de gastos |

## Passo do processo

Um passo de 1 a 14 está pronto quando o "Portão" dele, no [processo do pipedev](https://github.com/luisgutobh-dev/pipedev/blob/main/processo/processo.md), foi cumprido, com as [adaptações do Ninho](processos.md#adaptações), e o "Onde estamos" foi atualizado. O portão que pede aprovação é sempre do mantenedor.
