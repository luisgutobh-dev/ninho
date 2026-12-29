# Memória de gastos: pitch do ciclo 1

10/12/2026 · formato Shape Up · status: rascunho, aguardando aprovação do pitch · apetite decidido em 10/12/2026: **3 semanas, corte B**

Fontes: [PRD do módulo](../prd/memoria-de-gastos.md) · [design doc](../design/memoria-de-gastos-design-doc.md) · [infraestrutura](../infraestrutura.md#memória-de-gastos) · ADRs [0002](../adr/0002-hospedagem-e-infraestrutura.md), [0005](../adr/0005-ambiente-local-espelha-a-nuvem.md), [0006](../adr/0006-mvp-roda-no-pc-de-casa-antes-da-nuvem.md), [0007](../adr/0007-ordem-de-desenvolvimento-de-cada-card.md)

Este pitch responde à pergunta 10 do PRD do módulo (apetite). As três opções de corte ficam registradas na seção 10; o mantenedor escolheu a B.

## 1. Problema

No fechamento do mês no software de gestão financeira, o administrador não lembra o que foram cerca de 5 lançamentos por mês e gasta perto de 1 hora conciliando ([PRD, Problema e Métricas](../prd/memoria-de-gastos.md#problema)). O MVP resolve com anotação rápida na hora da compra e conciliação manual no fim do mês.

## 2. Apetite

**3 semanas, num ciclo só, com o corte B** (decidido pelo mantenedor em 10/12/2026). Datas definidas quando a etapa 1 estiver no ar.

- **Capacidade:** 15 horas por semana (informada pelo mantenedor em 10/12/2026). Com IA gerando o código, o gargalo é revisar e testar: cada PR deve ser revisável em 20 a 30 minutos (seção 14 do design doc). Cerca de 3 dessas horas ficam para ADRs, spike, documentação e estudo; sobram 12 para os cards.
- **Ritmo de referência:** primeiro ciclo de código, sem histórico. Hipótese: **6 cards por semana**. Cada card passa pelos 4 passos do ADR 0007 e costuma virar 2 PRs; com uns 2 h por card entre revisar, testar no celular e corrigir, 12 h dão 6 cards. O ciclo da etapa 1 (Identidade e família) vai medir o ritmo real; recalibrar a conta antes de começar este.
- **Início:** depois da etapa 1 no ar com as 3 contas, e da linha de base de esquecidos medida no fechamento de dezembro (roadmap do PRD geral).

## 3. Story map

Jornada da família, da compra ao mês fechado. As linhas de corte das opções da seção 10 passam pela jornada inteira.

| Preparar | Anotar | Revisar o mês | Conciliar | Fechar o mês |
| --- | --- | --- | --- | --- |
| Cadastrar meios de pagamento (RF-G-12) | Anotar online, com padrões e desfazer (RF-G-01) | Lista do mês com pendentes e conciliadas (RF-G-02, sem filtros) | Conciliar e voltar para pendente (RF-G-03) | Fechar só com zero pendentes, com registro (RF-G-04, RF-G-16) |
| | Excluir anotação (RF-G-13, parte) | | | Reabrir o mês (RF-G-14) |
| **— corte A (2 semanas) —** | | | | |
| | Anotar sem internet e sincronizar (RNF-G-01, D2) | | | |
| | Editar anotação (RF-G-13) | Filtros por pessoa e meio, busca por valor (RF-G-02) | | |
| **— corte B (3 semanas): corte escolhido para este ciclo —** | | | | |
| | Aviso de anotação parecida (RF-G-15) | | | |
| | Foto do cupom (RF-G-01, D4) | | | |
| **— corte C (4 semanas): o MVP inteiro do PRD —** | | | | |

O excluir sobe para o corte A porque o mês só fecha com zero pendentes, e a anotação que não casa com nenhum lançamento é excluída antes de fechar (PRD, pergunta 2). Sem ele, a jornada trava no fechamento.

## 4. Solução

Já descrita no design doc, que este pitch não repete:

- Modelo: Anotação e Fechamento do mês como agregados, regra de "zero pendentes" no caso de uso `FecharMes` com bloqueio da linha (seção 4).
- Fluxos: anotar com ou sem internet (6.1), conciliar e fechar (6.2), API (7).
- Componentes: módulo `conciliacao` em hexagonal (seção 3, C4 nível 3).
- Cada card segue a ordem do ADR 0007: casos de uso com adaptadores em memória, tela sobre o mock, adaptador real, produção atrás da flag `memoria-de-gastos`, primeiro no PC de casa (ADR 0006).

## 5. Rabbit holes

| Risco | Tratamento |
| --- | --- |
| **Sem offline, o PC de casa desligado impede de anotar.** O ADR 0006 conta com o offline para que o PC desligado só atrase a sincronização. No corte A, PC desligado = anotação perdida ou esquecida | Corte A aceita o risco só se o PC ficar ligado no período de uso; senão, o offline sobe para o corte A e o apetite cresce. Decidir junto com o apetite |
| Service worker, IndexedDB e Background Sync pelo HTTPS do Tailscale nos dois Androids: nunca testado | Spike S1 antes do ciclo |
| Bloqueio pessimista do `FecharMes` contra `AnotarGasto` concorrente | Resolvido no shaping: design doc seção 4; teste de integração com Postgres real (passo 3 do ADR 0007) |
| Mês de referência no fuso (compra às 23h do dia 30) | Resolvido no shaping: teste de domínio do Mês de referência (design doc, seção 13) |
| Busca por valor com vírgula e ponto | Resolvido no shaping: normaliza para centavos (design doc, 6.2) |
| Foto: tamanho, formato, retenção de 30 dias e URL assinada | Cortado nos cortes A e B; no C, já decidido na D4 |

## 6. No-gos

Valem para os três cortes:

- Captura automática (RF-G-05 a 08, RF-G-17): fase 2, depois de 4 semanas do MVP no ar sem disparar o critério de parada.
- Importação e memória do estabelecimento (RF-G-09, RF-G-10): fase 3.
- IA (RF-G-11): etapa 10.
- Nuvem (ADR 0002): o ciclo entrega no PC de casa (ADR 0006).
- Versão simplificada e ADR comparativo (design doc, seção 9): outro ciclo.

Cortados pelo apetite escolhido (corte B), com destino num ciclo 2 da Memória de gastos, decidido depois das primeiras semanas de uso:

- Aviso de anotação parecida (RF-G-15), escopo 6.
- Foto do cupom (RF-G-01, D4), escopo 7. A foto é um teste de 4 semanas que pode sair do produto (PRD, pergunta 5); é a primeira a cortar.

Com isso, o bucket `cupons` (seção 9) também sai deste ciclo.

## 7. Escopos

Walking skeleton primeiro; depois, do mais incerto para o menos incerto.

| # | Escopo | Requisitos | Mostra funcionando | Cards (estim.) | Corte |
| --- | --- | --- | --- | --- | --- |
| 1 | Walking skeleton: anotar um gasto online num meio de pagamento da família | RF-G-12, RF-G-01 (sem padrões nem desfazer) | No celular, pelo Tailscale, a Responsável B anota "R$ 45,90, padaria, Banco 1" e a anotação aparece no Postgres da pilha de casa | 3 | A |
| 2 | Anotar sem internet | RNF-G-01, RNF-G-06, RF-G-01 (padrões e desfazer) | Modo avião, anota, liga a rede: a anotação sincroniza uma vez só | 3 | B |
| 3 | Conciliar o mês | RF-G-02 (sem filtros), RF-G-03 | Lista de novembro com pendentes; marca conciliada e volta para pendente com confirmação | 2 | A |
| 4 | Fechar e reabrir o mês | RF-G-04, RF-G-13 (excluir), RF-G-14, RF-G-16 | Fecha só sem pendentes, registra esquecidos e minutos; o administrador reabre; a Responsável B recebe a recusa | 3 | A |
| 5 | Achar e corrigir anotação | RF-G-02 (filtros e busca), RF-G-13 (editar) | Busca "45,90" e acha; edita uma conciliada e ela continua conciliada | 2 | B |
| 6 | Avisar anotação parecida | RF-G-15 | Duas pessoas anotam a mesma compra e a segunda vê o aviso | 2 | C |
| 7 | Foto do cupom | RF-G-01 (foto), D4 | Anexa a foto, abre pela URL assinada; some em 30 dias | 3 | C |
| 8 | Liberar para a família e medir | Métricas do PRD, flag `memoria-de-gastos` | Administrador e depois o outro responsável usando; eventos das métricas chegando | 1 | A |

Ordem neste ciclo (corte B): 1, 2, 3, 4, 5, 8. O 2 vem logo depois do esqueleto, por ser o mais incerto. Os escopos 6 e 7 ficam fora (seção 6).

## 8. Spikes

| Pergunta | Prazo | O que muda com a resposta |
| --- | --- | --- |
| S1. O PWA servido pelo `tailscale serve` instala nos dois Androids e roda service worker, IndexedDB e Background Sync? | 1 dia, antes do ciclo | Se não rodar, o offline (escopo 2) volta para a D2 e o corte B pode não caber; se rodar, vira nota no ADR da D2 |

## 9. Pré-requisitos

- [ ] Etapa 1 no ar: Identidade e família com as 3 contas, sobre o walking skeleton do Ninho (fundação, CI, fitness functions) (mantenedor, antes do ciclo)
- [ ] ADR do login, D8 (mantenedor, antes da etapa 1)
- [ ] ADR do front, D1 (mantenedor, antes do ciclo)
- [ ] ADR de acesso a dados, D3 (mantenedor, antes do ciclo)
- [ ] ADR de fronteira entre módulos: um schema por contexto e teste de arquitetura (mantenedor, antes do ciclo)
- [ ] ADR do offline, D2 (mantenedor, antes do escopo 2): proposta no [ADR 0012](../adr/0012-anotacao-offline-com-fila-propria.md)
- [ ] Linha de base de esquecidos medida no fechamento de dezembro (mantenedor, janeiro de 2027)
- [ ] Destino do backup da casa escolhido num ADR novo ([ADR 0015](../adr/0015-backup-da-casa-espera-a-memoria-de-gastos.md)) (mantenedor, começo do ciclo)
- [ ] Métrica de proteção decidida (PRD, pergunta 9) (mantenedor, antes do escopo 8)

**Infraestrutura nova do módulo** ([infraestrutura.md](../infraestrutura.md#o-que-está-onde)): o Postgres e a pilha de casa vêm da etapa 1. Novo neste ciclo: o backup diário da casa, com restauração testada, adiado do ciclo da Identidade ([ADR 0015](../adr/0015-backup-da-casa-espera-a-memoria-de-gastos.md)). É 1 card de infraestrutura ([#123](https://github.com/luisgutobh-dev/ninho/issues/123)), pronto antes de a flag `memoria-de-gastos` ser ligada para a família (escopo 8): 15 cards no total, ~2,5 semanas, dentro das 3. O bucket `cupons` no Storage fica para o ciclo da foto (escopo 7). Se a etapa 1 não montar o perfil casa (Tailscale, Caddy, pilha `ninho-casa`), ele vira um escopo de infraestrutura no início deste ciclo, com mais 2 cards: 17 no total, ~2,8 semanas, ainda dentro das 3.

## 10. Conta do apetite

Ritmo hipotético de 6 cards por semana (seção 2).

| Opção | Escopos | Cards | Semanas | O que a família ganha |
| --- | --- | --- | --- | --- |
| A. Jornada fina | 1, 3, 4, 8 | 9 | ~1,5 → apetite de **2 semanas** | Anotar online, conciliar e fechar o mês. Só anota com o PC de casa ligado |
| B. Jornada com offline (recomendada) | 1, 2, 3, 4, 5, 8 | 14 | ~2,3 → apetite de **3 semanas** | A, mais anotar sem internet, editar, filtros e busca. Cobre a meta "anotar em segundos, com ou sem internet" |
| C. MVP inteiro do PRD | 1 a 8 | 19 | ~3,2 → apetite de **4 semanas** | B, mais aviso de parecida e foto do cupom |

**Escolhida: B, num ciclo só de 3 semanas** (mantenedor, 10/12/2026). Motivo da recomendação: Com o MVP no PC de casa, o offline deixa de ser luxo: é ele que impede o PC desligado de virar anotação esquecida, que é exatamente a métrica que o módulo quer baixar. A folga de ~0,7 semana absorve o spike S1 e o erro da hipótese de ritmo. A parecida e a foto são as peças com menos evidência de valor (a foto já nasceu como teste): ficam para um ciclo 2, decidido depois das primeiras semanas de uso, e não para este só porque a capacidade permite.

A capacidade cabe em ciclos de 1 a 3 semanas, como a skill recomenda para uma pessoa só. Por isso B é um ciclo único. C passa de 3 semanas e só vale se for dividido em dois ciclos, com circuit breaker entre eles.

## 11. Hill chart

Preencher quando o ciclo começar.

| Escopo | Posição | Nota | Data |
| --- | --- | --- | --- |

## 12. Fechamento (circuit breaker)

Preencher no fim do ciclo.
