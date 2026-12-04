# Bounded Context Canvas: Conciliação de gastos

30/11/2026 · Formato do [Bounded Context Canvas do DDD Crew](https://github.com/ddd-crew/bounded-context-canvas) · Rascunho em revisão

Fontes: [PRD do módulo](../prd/memoria-de-gastos.md), [design doc](../design/memoria-de-gastos-design-doc.md), [mapa estratégico](../ddd/mapa-estrategico.md) e [event storming](event-storming-memoria-de-gastos.md).

## Propósito

A família ganha um conhecimento correto de onde o dinheiro foi gasto: cada gasto do banco, ao chegar no software de gestão financeira, já tem uma anotação que diz o que foi.

## Classificação estratégica

| Eixo | Valor | Por quê |
| --- | --- | --- |
| Importância | Core | É o que diferencia o Ninho do software de gestão financeira e da agenda, que hoje é a concorrente |
| Modelo de negócio | Redução de custo | O custo é o tempo da família: conciliar o mês leva cerca de 1 hora, e a meta é 30 minutos, sem gastos esquecidos (objetivo do PRD) |
| Evolução | Sob medida | Não existe pronto no mercado do jeito da família |

## Papel do domínio

- **Execução:** conduz o processo de anotar, conciliar e fechar o mês.
- **Auditoria:** confere um registro (a anotação) contra outro (o lançamento do software de gestão financeira) e aponta o que não bate (as pendentes do fechamento).

## Comunicação de entrada

| Quem envia | Mensagem | Tipo | Fase |
| --- | --- | --- | --- |
| Responsável (PWA) | `Anotar`, `Conciliar`, `Desconciliar`, `ExcluirAnotacao` | Comando | MVP |
| Administrador (PWA) | `FecharMes`, `ReabrirMes` | Comando | MVP |
| Quem comprou (PWA ou aviso) | `ResponderPergunta` | Comando | 2 |
| Captura (Conciliação conformista, ver [mapa de contextos](mapa-de-contextos.md)) | `CompraCapturada` | Evento, tópico `ninho-conciliacao` | 2 |
| Software de gestão financeira (ACL) | `ImportarLancamentos` → `LancamentoRecebido` | Comando do administrador | 3 |
| Identidade (OHS) | Quem é o usuário e o papel dele | Consulta | MVP |

## Comunicação de saída

| Para quem | Mensagem | Tipo | Fase |
| --- | --- | --- | --- |
| Notificações | `EnviarAviso` (tipo `pergunta_gasto`) | Comando ([ADR 0003](../adr/0003-notificacoes-recebe-so-comandos.md)) | 2 |
| Métricas e auditoria (interno) | `AnotacaoCriada`, `AnotacaoConciliada`, `AnotacaoDesconciliada`, `AnotacaoExcluida`, `MesFechado`, `MesReaberto`, `PerguntaRespondida` | Evento | MVP e 2 |

## Linguagem ubíqua

Anotação, pendente, conciliada, conciliar, desconciliar, lançamento, meio de pagamento, fechamento do mês, reabrir o mês, compra capturada, "O que foi isso?". Definições no [glossário](glossario.md).

## Decisões de negócio

1. O mês só fecha com zero anotações pendentes (RF-G-04).
2. Só o administrador fecha e reabre o mês (RF-G-14).
3. Anotação de mês fechado não muda sem reabrir o mês. O administrador recebe a oferta de reabrir, e o outro responsável recebe uma recusa (RF-G-01, RF-G-03).
4. Só o comando `Desconciliar` volta uma conciliada para pendente. Editar não desconcilia (RF-G-03, RF-G-13, 30/11).
5. Conciliar duas vezes não muda nada (RF-G-03).
6. Uma anotação parecida (mesmo valor, mesmo meio de pagamento, até 2 horas) gera aviso no MVP e junção na fase 2 (RF-G-15, RF-G-17).
7. Valor maior que zero, com até duas casas, e sem data no futuro (RF-G-01).
8. A exclusão é lógica por 30 dias (RF-G-13).
9. Nunca guarda número de cartão, conta ou agência (RF-G-12).
10. Compra parcelada casa com a primeira parcela (PRD, pergunta 4).
11. Fase 3: um lançamento casa com uma anotação só, regra do agregado Lançamento ([mapa estratégico](../ddd/mapa-estrategico.md)).

## Premissas

- A família anota na hora, ou responde "O que foi isso?" em poucos minutos.
- O software de gestão financeira continua sendo onde se classifica e analisa.
- Cerca de 5 gastos esquecidos por mês é dor suficiente (risco de valor no PRD).

## Métricas de verificação

As do PRD: no máximo 1 esquecido por mês, conciliação em até 30 min, 80% dos lançamentos com anotação e os 2 responsáveis anotando toda semana.

## Perguntas em aberto

- Conciliada editada continua conciliada: risco aceito em 30/11 (event storming, ponto quente 1).
