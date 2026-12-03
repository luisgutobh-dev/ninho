# Template: design doc de módulo

Ponto de partida para o design doc de cada módulo do Ninho (passo 5 de [`docs/processos.md`](../processos.md)). Copie para `docs/design/<modulo>-design-doc.md`, troque os textos entre `<>` e apague as notas em itálico. O exemplo completo é o [design doc da Memória de gastos](memoria-de-gastos-design-doc.md).

**De onde vem esta estrutura.** Não segue um template pronto. O esqueleto é o design doc no estilo do Google (resumo, objetivos e não objetivos, visão geral, alternativas, segurança, observabilidade, plano, perguntas em aberto). A visão geral usa o C4 (níveis 1 a 3, descendo até as portas e os adaptadores da arquitetura hexagonal). O modelo de domínio segue o DDD tático do [mapa de DDD](../ddd/mapa-estrategico.md), separado por fase. As decisões seguem o formato de ADR (alternativas, prós e contras, recomendação). Versão simplificada, capacidade e testes existem porque o Ninho é um case de estudo.

**Regras que valem para todo design doc**

- O design doc diz **como** construir o que o PRD do módulo pede. Ele não repete os requisitos: cita os IDs (`RF-*`, `RNF-*`, `RNT-*`).
- Tecnologia só aparece como **decisão com alternativas** (seção 8), nunca como requisito. Cada decisão aberta vira ADR em `docs/adr/` antes da etapa em que entra.
- A recomendação é ponto de partida. A escolha é do mantenedor.
- Separe o que está **decidido** (com data e link para ADR, PR ou issue) do que é **proposta** ou **inferência**. Nada de comportamento, rota ou número inventado sem dizer que é estimativa.
- Quando duas fontes discordam (PRD, mapa de DDD, ADR, protótipo), não escolha em silêncio: registre o conflito na seção 15.
- Sem dados reais da família nem nomes de bancos em exemplos.

---

# Design doc: <Módulo>

<DD/MM/AAAA> · Proposta, versão 0.1

<Uma ou duas frases: como construir o que o [PRD do módulo](../prd/<modulo>.md) pede. Liste do que este doc parte (ADRs, mapa de DDD, protótipos dos fluxos N) e diga que cada decisão aberta vira ADR.>

**Status:** <proposta em revisão | aprovado | substituído> (issue #<N>).
**Para quem e que pergunta responde:** <por exemplo: o mantenedor e o agente que vai escrever as specs das stories; responde "que peças, em que ordem, e o que ainda falta decidir">.

## 1. Resumo

_Um tópico por fase. Quem só ler esta seção precisa saber o que entra em cada fase e onde mora._

- **MVP (etapa <N>):** <o essencial do desenho>
- **Fase 2 (<nome>):** <o que muda>
- **Fase 3 (<nome>):** <o que muda>

## 2. Objetivos e não objetivos

**Objetivos**

- <objetivo, com os IDs de requisito que ele atende>
- <objetivos de estudo: que RNT este módulo exercita num caso real>

**Não objetivos**

- <o que fica de fora de propósito, e onde fica, se fica em algum lugar>

## 3. Visão geral

### Contexto (C4 nível 1)

_Pessoas, sistemas externos e o Ninho. Mermaid `flowchart`._

```mermaid
flowchart LR
  P[<Pessoa>] -- <faz o quê> --> PWA[PWA do Ninho]
  PWA -- REST --> API[Ninho: monólito]
```

### Contêineres envolvidos (C4 nível 2)

| Contêiner | Papel neste módulo | Fase |
| --- | --- | --- |
| <contêiner> | <papel> | <MVP, Fase 2…> |

### Componentes do módulo (C4 nível 3, hexagonal)

_Pastas do módulo no monólito: domínio sem framework nem ORM, casos de uso e portas na aplicação, adaptadores de entrada e de saída. Diga que fitness function protege a fronteira._

```
<modulo>/
  dominio/          <agregados, objetos de valor, eventos>
  aplicacao/        <casos de uso> e portas
  adaptadores/
    entrada/        <controllers, consumidores, jobs>
    saida/          <repositórios, clientes, publicadores>
```

## 4. Modelo de domínio

_Por fase, porque o modelo do MVP pode ser menor que o do mapa de DDD. Quando ele diverge do mapa, diga por quê._

### MVP

| Bloco | Tipo | Guarda | Regras |
| --- | --- | --- | --- |
| <nome> | <Agregado (raiz), Entidade, Objeto de valor, Active Record> | <atributos> | <invariantes> |

_Regras que cruzam agregados: onde moram (caso de uso, serviço de domínio, saga) e como a concorrência é tratada._

```mermaid
stateDiagram-v2
  [*] --> <Estado>
```

### Fase 2

<blocos novos>

### Eventos

| Mensagem | Tipo | Alcance | Fase |
| --- | --- | --- | --- |
| `<Nome>` | <Evento ou Comando> | <interno, tópico, fila; contrato de quem> | <fase> |

## 5. Dados

_Uma subseção por armazenamento. Tabelas com colunas principais, índices e restrições. Retenção e exclusão de cada dado._

| Tabela | Colunas principais | Índices e restrições |
| --- | --- | --- |
| `<tabela>` | <colunas> | <índices> |

## 6. Fluxos

_Um fluxo por subseção, na ordem dos protótipos. Mermaid `sequenceDiagram` quando houver mais de dois participantes ou falha a tratar._

### 6.1 <Fluxo>

```mermaid
sequenceDiagram
  participant P as PWA
  participant A as API
```

## 7. API

_Convenções (versão, autenticação, formato de erro), depois uma linha por rota com o RF que ela atende._

| Método e rota | Faz | RF |
| --- | --- | --- |
| `<MÉTODO /v1/...>` | <faz> | RF-<X>-<NN> |

## 8. Decisões e alternativas

Cada decisão marcada com ADR é registrada antes da etapa em que entra. A recomendação é um ponto de partida, não a decisão.

### D1. <Tema> (ADR, antes da <etapa>)

| Opção | Prós | Contras |
| --- | --- | --- |
| **<opção recomendada>** | <prós> | <contras> |
| <alternativa> | <prós> | <contras> |

**Recomendação:** <qual e por quê; o que faria mudar de ideia>.

### Já decidido, sem alternativa aberta

- <decisão> (<RNT ou ADR>).

## 9. Versão completa e versão simplificada

| Peça | Completa | Simplificada | Muda só o adaptador? |
| --- | --- | --- | --- |
| <peça> | <completa> | <simplificada> | <Sim (porta `<Porta>`) ou Não> |

## 10. Segurança e privacidade

| Ameaça | Controle |
| --- | --- |
| <ameaça> | <controle> |

_O modelo de ameaças completo fica em `docs/seguranca/modelo-de-ameacas.md`._

## 11. Observabilidade

- **Traces:** <o que atravessa o quê; atributos sem dado sensível>
- **SLIs:** <ligados aos RNF do PRD do módulo>
- **Alertas:** <condição e janela>
- **Eventos de produto:** <os que medem as métricas do PRD do módulo>

## 12. Capacidade

**Uma família:** <volume real>.

**10 mil famílias** (RNT-17):

| Grandeza | Conta | Resultado |
| --- | --- | --- |
| <grandeza> | <conta> | <resultado; marque como estimativa> |

Conclusão: <o que a escala pressiona primeiro>.

## 13. Testes

- **Domínio:** <invariantes e casos de borda dos protótipos>
- **Integração com containers reais:** <bancos, filas>
- **Contrato:** <OpenAPI, esquema de eventos>
- **E2E (poucos):** <fluxos>
- **Falha:** <o que derrubar e o que conferir>

## 14. Plano de entrega

Stories na ordem, uma por PR, atrás da feature flag `<modulo>`:

1. <story> (RF-<X>-<NN>).

## 15. Perguntas em aberto

_Numeradas. Quando decidida, risque e diga quando, quem e onde ficou registrada. Conflitos entre fontes entram aqui também._

1. <pergunta>

---

## Antes de abrir o PR

- [ ] Todo link relativo abre e todo ID citado (`RF-*`, `RNT-*`, ADR, issue) existe.
- [ ] Nenhuma tecnologia aparece como requisito; cada uma está numa decisão da seção 8 ou em "já decidido", com a fonte.
- [ ] Estimativas e inferências estão marcadas como tais; nada foi dado como testado sem ter sido.
- [ ] Coerente com o PRD do módulo, o mapa de DDD, os ADRs e os protótipos; o que não bate está na seção 15.
- [ ] Sem repetir o PRD: o design doc cita, não copia.
- [ ] `docs/design/README.md` aponta para o novo design doc.
