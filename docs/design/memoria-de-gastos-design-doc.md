# Design doc: Memória de gastos

28/11/2026 · Proposta, versão 0.3 (07/12/2026: níveis 2 e 3 do C4 em diagrama, com a Captura como módulo próprio)

Como construir o que o [PRD da Memória de gastos](../prd/memoria-de-gastos.md) pede. Parte do que já foi decidido (o [ADR 0002](../adr/0002-hospedagem-e-infraestrutura.md), o [mapa de DDD](../ddd/mapa-estrategico.md) e os protótipos dos fluxos 1, 2, 3 e 10 em [prototipos/](prototipos/)) e, para cada decisão ainda aberta, mostra as alternativas e uma recomendação. A escolha é do mantenedor e cada uma vira ADR (seção 8).

**Status:** proposta em revisão (issue #24).
**Para quem e que pergunta responde:** o mantenedor e quem vai escrever as stories; responde "que peças, em que ordem, e o que ainda falta decidir".

## 1. Resumo

- **MVP (etapa 3):** o PWA salva a anotação primeiro no aparelho, com um id gerado ali, e sincroniza com a API por uma chamada idempotente. A conciliação é manual: a pessoa olha o software de gestão financeira e marca a anotação. Tudo mora no Postgres, dentro do módulo Conciliação de gastos do monólito NestJS, em arquitetura hexagonal. Não há fila nem push no MVP.
- **Fase 2 (captura):** um app Android lê as notificações dos bancos cadastrados, guarda numa fila local e envia à API. A API guarda o texto bruto por 90 dias, grava o evento pela outbox e responde rápido. Um consumidor da fila lê o texto com um adaptador por banco, cria a anotação pendente e pede a Notificações que envie "o que foi isso?".
- **Fase 3 (importação):** o relatório do software de gestão financeira vira lançamentos, e um serviço de domínio sugere o casamento com as anotações. É aqui que o agregado Lançamento do mapa de DDD passa a existir.

## 2. Objetivos e não objetivos

**Objetivos**

- Anotar em segundos, com ou sem internet, sem nunca duplicar (RNF-G-01, RNF-G-06).
- Conciliar o mês com filtros e busca por valor, e fechar o mês com registro do que ficou de fora (RF-G-02 a 04, RF-G-16).
- Deixar a captura automática pronta para entrar sem reescrever o MVP: as portas da fase 2 já existem no desenho do MVP.
- Exercitar os requisitos técnicos de estudo onde eles têm um caso real: outbox, fila com DLQ, idempotência de ponta a ponta, documento com TTL, rate limit.

**Não objetivos**

- Categorizar gastos, orçamento ou relatórios (ficam no software de gestão financeira).
- Sincronização em tempo real entre aparelhos: a lista atualiza ao abrir e ao puxar para baixo.
- Ler bancos que a família não cadastrou ou notificações que não são de compra.

## 3. Visão geral

### Contexto (C4 nível 1)

```mermaid
flowchart LR
  RESP[Responsáveis] -- anotam, conciliam, fecham o mês --> PWA[PWA do Ninho]
  RESP -- recebem push dos bancos --> CEL[Celular Android]
  CEL -- notificação de compra --> CAP[App de captura]
  CAP -- compras capturadas --> API[Ninho: monólito]
  PWA -- REST --> API
  API -- "o que foi isso?" --> NOTIF[Notificações]
  NOTIF -- Web Push --> PWA
  ADM[Administrador] -- relatório exportado --> API
  ADM -- classifica --> SGF[Software de gestão financeira]
```

### Contêineres envolvidos (C4 nível 2)

Recorte do [nível 2 do Ninho](../arquitetura.md#nível-2-contêineres) com o que a Memória de gastos usa. Mesma notação: borda tracejada é fase 2 ou 3.

```mermaid
flowchart TB
  RESP["<b>Responsáveis</b><br/>[Pessoa]"]
  BANCOS["<b>Apps dos bancos</b><br/>[Sistema externo]"]
  SGF["<b>Software de Gestão Financeira</b><br/>[Sistema externo]"]

  subgraph NINHO["Ninho · sistema de software"]
    PWA["<b>PWA</b><br/>[Contêiner: React, service worker, IndexedDB]<br/>Fluxos 1, 2, 3 e 10; banco local e fila de envio offline"]
    CAPAPP["<b>App de captura</b><br/>[Contêiner: Android]<br/>Lê as notificações, fila local, envio idempotente"]

    subgraph MONO["Monólito modular · [Contêiner: NestJS]"]
      IDENT["<b>identidade</b><br/>sessão, membro e papel"]
      CONC["<b>conciliacao</b><br/>anotações, conciliação,<br/>fechamento, perguntas"]
      CAPT["<b>captura</b><br/>recebe as compras,<br/>guarda o texto bruto"]
    end

    NOTIF["<b>Notificações</b><br/>[Contêiner: módulo do monólito, depois Go]<br/>Envia o &quot;o que foi isso?&quot;"]
    PG[("<b>Banco transacional</b><br/>[Contêiner: PostgreSQL]<br/>Anotações, meios de pagamento, fechamentos,<br/>capturas, outbox, auditoria")]
    OBJ[("<b>Armazenamento de objetos</b><br/>[Contêiner: object storage]<br/>Fotos dos cupons, 30 dias")]
    MONGO[("<b>Banco de documentos</b><br/>[Contêiner: MongoDB]<br/>Texto bruto, TTL de 90 dias")]
    REDIS[("<b>Cache</b><br/>[Contêiner: Redis]<br/>Rate limit da captura")]
    MSG[["<b>Mensageria</b><br/>[Contêiner: SNS e SQS]<br/>Tópico ninho-conciliacao; filas<br/>conciliacao-compras e notificacoes-entregas, com DLQ"]]
  end

  PUSH["<b>Serviço de push do navegador</b><br/>[Sistema externo]"]

  RESP -- "anotam, conciliam, fecham o mês,<br/>enviam o XLS [HTTPS]" --> PWA
  RESP -- "exportam o relatório" --> SGF
  BANCOS -. "notificação de compra" .-> CAPAPP
  PWA -- "login e sessão<br/>[REST/JSON]" --> IDENT
  PWA -- "anotações, meses, perguntas<br/>[REST/JSON, /v1]" --> CONC
  PWA -- "foto do cupom<br/>[HTTPS, URL assinada]" --> OBJ
  CAPAPP -. "POST /v1/capturas<br/>[REST/JSON, token do aparelho]" .-> CAPT
  CONC -- "membro e papel<br/>[chamada em processo]" --> IDENT
  CONC -- "lê e grava [SQL]" --> PG
  CONC -- "gera URLs assinadas" --> OBJ
  CAPT -. "captura e outbox [SQL]" .-> PG
  CAPT -. "texto bruto" .-> MONGO
  CAPT -. "rate limit" .-> REDIS
  CAPT -. "CompraCapturada<br/>[outbox, SNS]" .-> MSG
  MSG -. "fila conciliacao-compras<br/>[SQS]" .-> CONC
  CONC -. "EnviarAviso<br/>[outbox, SQS]" .-> MSG
  MSG -. "fila notificacoes-entregas" .-> NOTIF
  NOTIF -. "Web Push" .-> PUSH

  classDef pessoa fill:#08427B,stroke:#052E56,color:#fff
  classDef conteiner fill:#438DD5,stroke:#2E6295,color:#fff
  classDef conteinerDepois fill:#438DD5,stroke:#2E6295,color:#fff,stroke-dasharray:5 5
  classDef modulo fill:#85BBF0,stroke:#5D82A8,color:#000
  classDef moduloDepois fill:#85BBF0,stroke:#5D82A8,color:#000,stroke-dasharray:5 5
  classDef externo fill:#999999,stroke:#6B6B6B,color:#fff
  class RESP pessoa
  class PWA,PG,OBJ conteiner
  class CAPAPP,NOTIF,MONGO,REDIS,MSG conteinerDepois
  class IDENT,CONC modulo
  class CAPT moduloDepois
  class BANCOS,SGF,PUSH externo
  style NINHO fill:#ffffff,stroke:#444444,stroke-dasharray:6 4
  style MONO fill:#F4F8FD,stroke:#2E6295
```

| Contêiner | Papel na Memória de gastos | Fase |
| --- | --- | --- |
| PWA | Telas dos fluxos 1, 2, 3 e 10; banco local e fila de envio para o modo offline; atalho "Anotar gasto" no ícone | MVP |
| Monólito modular, módulo `conciliacao` | Domínio, API, regras de permissão, outbox | MVP |
| Monólito modular, módulo `identidade` | Sessão, membro e papel, consultados pela `conciliacao` | MVP (vem da fundação) |
| Monólito modular, módulo `captura` | Recebe as compras capturadas, guarda o texto bruto, publica `CompraCapturada` e mantém as não lidas (RF-G-08) | Fase 2 |
| Banco transacional (PostgreSQL) | Anotações, meios de pagamento, fechamentos, capturas, outbox, auditoria | MVP |
| Armazenamento de objetos | Fotos dos cupons | MVP |
| App de captura (Android) | Leitura das notificações, fila local, envio idempotente | Fase 2 |
| Banco de documentos (MongoDB) | Texto bruto das notificações, com expiração em 90 dias | Fase 2 |
| Mensageria (SNS e SQS) | Tópico `ninho-conciliacao` e filas `conciliacao-compras` e `notificacoes-entregas`, cada uma com DLQ (ADR 0002, ADR 0003) | Fase 2 |
| Cache (Redis) | Rate limit da API de captura | Fase 2 |
| Notificações | Envio de "o que foi isso?" por Web Push e e-mail | Fase 2 (módulo do monólito até ser extraído na etapa 5) |

### Componentes dos módulos (C4 nível 3, hexagonal)

Desde 30/11 a Captura é um bounded context próprio ([mapa de contextos](../dominio/mapa-de-contextos.md)), então o desenho tem dois módulos: `conciliacao`, no MVP, e `captura`, na fase 2. As setas seguem a convenção do C4 e mostram quem chama quem em tempo de execução: adaptador de entrada → caso de uso → porta → adaptador de saída → contêiner. A dependência de código vai no sentido contrário nas portas de saída: o adaptador importa a porta, e a porta não conhece o adaptador. É isso que deixa o domínio e a aplicação sem nenhuma dependência de fora. Os nomes das portas que não aparecem na seção 9 são proposta deste doc.

#### Módulo `conciliacao`

```mermaid
flowchart LR
  subgraph ENT["Adaptadores de entrada"]
    REST["<b>Controllers REST</b><br/>[Componente: NestJS]<br/>/v1/anotacoes, /meses, /meios-de-pagamento,<br/>/fotos, /perguntas, /importacoes;<br/>conferem sessão e papel"]
    CONSU["<b>Consumidor de compras</b><br/>[Componente: consumidor SQS]<br/>Fila conciliacao-compras;<br/>descarta mensagem já processada"]
    JOB["<b>Job diário de retenção</b><br/>[Componente: agendador]<br/>Apaga fotos e exclusões<br/>com mais de 30 dias"]
  end

  subgraph APP["Aplicação"]
    UC["<b>Casos de uso</b> · portas de entrada<br/>AnotarGasto, EditarAnotacao, ExcluirAnotacao,<br/>Conciliar, Desconciliar, FecharMes, ReabrirMes,<br/>CadastrarMeioDePagamento, PedirUrlDeFoto,<br/>ResponderPergunta<br/>fase 2: CriarAnotacaoDeCompra<br/>fase 3: ImportarRelatorio"]
    PREPO["<b>Repositórios</b> · porta<br/>AnotacaoRepositorio, FechamentoRepositorio,<br/>MeioDePagamentoRepositorio"]
    PPUB["<b>PublicadorDeEventos</b> · porta"]
    PAVI["<b>Avisos</b> · porta"]
    PFOTO["<b>ArmazenamentoDeFotos</b> · porta"]
    PMEM["<b>Membros</b> · porta"]
    PREL["<b>LeitorDeRelatorio</b> · porta"]
  end

  subgraph DOM["Domínio · sem NestJS nem ORM"]
    D1["<b>MVP</b><br/>Anotação e Fechamento do mês (agregados),<br/>Meio de pagamento, Dinheiro, Mês de referência"]
    D3["<b>Fase 3</b><br/>Lançamento (agregado),<br/>SugestaoDeCasamento (serviço de domínio)"]
  end

  subgraph SAI["Adaptadores de saída"]
    APG["<b>Repositórios Postgres</b><br/>[Componente: biblioteca do D3]"]
    AOUT["<b>Outbox e relay</b><br/>[Componente]<br/>Grava o evento na mesma transação;<br/>o relay publica no SNS"]
    AAVI["<b>EnviarAviso pela outbox</b><br/>[Componente]<br/>Comando na fila notificacoes-entregas"]
    AFOTO["<b>Cliente do armazenamento</b><br/>[Componente]<br/>URLs assinadas de 5 min"]
    AMEM["<b>Cliente da Identidade</b><br/>[Componente: API pública do módulo]"]
    AXLS["<b>Leitor de XLS</b><br/>[Componente]<br/>Aba Despesas do relatório"]
  end

  PG[("<b>Banco transacional</b><br/>[Contêiner: PostgreSQL]")]
  OBJ[("<b>Armazenamento de objetos</b><br/>[Contêiner]")]
  MSG[["<b>Mensageria</b><br/>[Contêiner: SNS e SQS]"]]
  IDENT["<b>Módulo identidade</b><br/>[mesmo contêiner]"]
  MSGIN[["<b>Mensageria</b><br/>[Contêiner: SQS]<br/>fila conciliacao-compras"]]

  REST -- chama --> UC
  CONSU -. chama .-> UC
  JOB -- chama --> UC
  UC -- usa --> D1
  UC -. usa .-> D3
  UC -- usa --> PREPO
  UC -- usa --> PPUB
  UC -. usa .-> PAVI
  UC -- usa --> PFOTO
  UC -- usa --> PMEM
  UC -. usa .-> PREL
  PREPO -- "implementada por" --> APG
  PPUB -- "implementada por" --> AOUT
  PAVI -. "implementada por" .-> AAVI
  PFOTO -- "implementada por" --> AFOTO
  PMEM -- "implementada por" --> AMEM
  PREL -. "implementada por" .-> AXLS
  APG -- SQL --> PG
  AOUT -- "outbox [SQL]" --> PG
  AOUT -. "relay [HTTPS]" .-> MSG
  AAVI -. "outbox [SQL]" .-> PG
  AFOTO -- "assina URLs" --> OBJ
  AMEM -- "chamada em processo" --> IDENT
  MSGIN -. "CompraCapturada" .-> CONSU

  classDef comp fill:#85BBF0,stroke:#5D82A8,color:#000
  classDef compDepois fill:#85BBF0,stroke:#5D82A8,color:#000,stroke-dasharray:5 5
  classDef porta fill:#ffffff,stroke:#2E6295,color:#000
  classDef portaDepois fill:#ffffff,stroke:#2E6295,color:#000,stroke-dasharray:5 5
  classDef dom fill:#FFF4D6,stroke:#B38B00,color:#000
  classDef domDepois fill:#FFF4D6,stroke:#B38B00,color:#000,stroke-dasharray:5 5
  classDef conteiner fill:#438DD5,stroke:#2E6295,color:#fff
  classDef conteinerDepois fill:#438DD5,stroke:#2E6295,color:#fff,stroke-dasharray:5 5
  class REST,JOB,UC,APG,AOUT,AFOTO,AMEM comp
  class CONSU,AAVI,AXLS compDepois
  class PREPO,PPUB,PFOTO,PMEM porta
  class PAVI,PREL portaDepois
  class D1 dom
  class D3 domDepois
  class PG,OBJ,IDENT conteiner
  class MSG,MSGIN conteinerDepois
  style ENT fill:#ffffff,stroke:#999999
  style APP fill:#ffffff,stroke:#999999
  style DOM fill:#ffffff,stroke:#999999
  style SAI fill:#ffffff,stroke:#999999
```

Uma linha por porta de saída, com as duas versões da seção 9:

| Porta | Adaptador da versão completa | Adaptador da versão simplificada | Fase |
| --- | --- | --- | --- |
| Repositórios | Postgres, com a biblioteca de acesso a dados do D3 | O mesmo | MVP |
| `PublicadorDeEventos` | Outbox no Postgres, relay para o SNS | Outbox lida direto por um worker | MVP (eventos internos); SNS na fase 2 |
| `ArmazenamentoDeFotos` | URLs assinadas do armazenamento de objetos (D4) | O mesmo | MVP |
| `Membros` | API pública do módulo `identidade`, no mesmo processo | O mesmo | MVP |
| `Avisos` | Comando `EnviarAviso` pela outbox, na fila `notificacoes-entregas` (ADR 0003) | Lista de perguntas no PWA, sem push | Fase 2 |
| `LeitorDeRelatorio` | Leitor do XLS (aba Despesas) | O mesmo | Fase 3 |

#### Módulo `captura` (fase 2)

```mermaid
flowchart LR
  CAPAPP["<b>App de captura</b><br/>[Contêiner: Android]"]

  subgraph ENT["Adaptadores de entrada"]
    CTRL["<b>Controller de captura</b><br/>[Componente: NestJS]<br/>POST /v1/capturas com token do aparelho;<br/>GET e ações das não lidas (RF-G-08)"]
  end

  subgraph APP["Aplicação"]
    UC["<b>Casos de uso</b> · portas de entrada<br/>ReceberCaptura, CriarAnotacaoDeNaoLida,<br/>DescartarNaoLida"]
    PREP["<b>CapturaRepositorio</b> · porta"]
    PARQ["<b>ArquivoDeNotificacoes</b> · porta"]
    PLIM["<b>LimiteDeTaxa</b> · porta"]
    PLEI["<b>LeitorDeNotificacao</b> · porta"]
    PPUB["<b>PublicadorDeEventos</b> · porta"]
  end

  subgraph DOM["Domínio · sem NestJS nem ORM"]
    D["<b>Compra capturada</b><br/>recebida, lida, não lida, descartada;<br/>identidade = chave de idempotência"]
  end

  subgraph SAI["Adaptadores de saída"]
    APG["<b>Repositório Postgres</b><br/>[Componente]"]
    AMON["<b>Documento MongoDB</b><br/>[Componente]<br/>TTL de 90 dias"]
    ARED["<b>Contador Redis</b><br/>[Componente]<br/>Por aparelho"]
    ALEI["<b>Leitores por banco</b><br/>[Componente: um por banco, versionado]<br/>Aqui ou no app de captura: D6"]
    AOUT["<b>Outbox e relay</b><br/>[Componente]"]
  end

  PG[("<b>Banco transacional</b><br/>[Contêiner: PostgreSQL]")]
  MONGO[("<b>Banco de documentos</b><br/>[Contêiner: MongoDB]")]
  REDIS[("<b>Cache</b><br/>[Contêiner: Redis]")]
  MSG[["<b>Mensageria</b><br/>[Contêiner: SNS e SQS]"]]

  CAPAPP -- "[REST/JSON]" --> CTRL
  CTRL -- chama --> UC
  UC -- usa --> D
  UC -- usa --> PREP
  UC -- usa --> PARQ
  UC -- usa --> PLIM
  UC -- usa --> PLEI
  UC -- usa --> PPUB
  PREP -- "implementada por" --> APG
  PARQ -- "implementada por" --> AMON
  PLIM -- "implementada por" --> ARED
  PLEI -- "implementada por" --> ALEI
  PPUB -- "implementada por" --> AOUT
  APG -- SQL --> PG
  AMON --> MONGO
  ARED --> REDIS
  AOUT -- "outbox [SQL]" --> PG
  AOUT -- "CompraCapturada no tópico<br/>ninho-conciliacao" --> MSG

  classDef comp fill:#85BBF0,stroke:#5D82A8,color:#000,stroke-dasharray:5 5
  classDef porta fill:#ffffff,stroke:#2E6295,color:#000,stroke-dasharray:5 5
  classDef dom fill:#FFF4D6,stroke:#B38B00,color:#000,stroke-dasharray:5 5
  classDef conteiner fill:#438DD5,stroke:#2E6295,color:#fff,stroke-dasharray:5 5
  class CTRL,UC,APG,AMON,ARED,ALEI,AOUT comp
  class PREP,PARQ,PLIM,PLEI,PPUB porta
  class D dom
  class CAPAPP,PG,MONGO,REDIS,MSG conteiner
  style ENT fill:#ffffff,stroke:#999999
  style APP fill:#ffffff,stroke:#999999
  style DOM fill:#ffffff,stroke:#999999
  style SAI fill:#ffffff,stroke:#999999
```

A `captura` e a `conciliacao` não se importam: a única ligação entre as duas é o evento `CompraCapturada`, no formato que a Captura publica (a Conciliação é conformista). Se o ADR do D6 puser o leitor no app de captura, o `ALEI` sai do backend e a porta `LeitorDeNotificacao` vira uma validação do formato da `CompraCapturada`.

#### Onde cada peça mora no código

```
conciliacao/
  dominio/          Anotacao, FechamentoDoMes, MeioDePagamento, Dinheiro, MesDeReferencia, eventos;
                    fase 3: Lancamento, SugestaoDeCasamento
  aplicacao/        casos de uso (AnotarGasto, Conciliar, FecharMes, ResponderPergunta…) e portas
                    (repositórios, PublicadorDeEventos, Avisos, ArmazenamentoDeFotos, Membros, LeitorDeRelatorio)
  adaptadores/
    entrada/        controllers REST, consumidor SQS, job de retenção
    saida/          repositórios Postgres, outbox, cliente do armazenamento, cliente da Identidade, leitor de XLS
captura/            (fase 2)
  dominio/          CompraCapturada
  aplicacao/        ReceberCaptura e portas (CapturaRepositorio, ArquivoDeNotificacoes, LimiteDeTaxa,
                    LeitorDeNotificacao, PublicadorDeEventos)
  adaptadores/
    entrada/        controller de captura e das não lidas
    saida/          repositório Postgres, documento MongoDB, contador Redis, leitores por banco, outbox
```

Pela fronteira do [ADR 0011](../adr/0011-fronteira-entre-modulos.md) (proposta), cada módulo tem ainda uma pasta `publica/` e um esquema Postgres próprio (`conciliacao`, `captura`), onde ficam também a outbox e as mensagens processadas dele. A `conciliacao/publica/` começa vazia: no MVP ninguém consulta a Conciliação, e o comando `EnviarAviso` segue o contrato de Notificações (ADR 0003). A `captura/publica/eventos/` declara a `CompraCapturada`.

As fitness functions do RNT-20 garantem que `dominio/` não importa nada de fora, que `adaptadores/` só é importado pela composição do módulo, e que nenhum outro módulo importa o domínio da Conciliação ou da Captura.

## 4. Modelo de domínio

### MVP: a Anotação faz tudo

O mapa de DDD põe a invariante "um lançamento casa com uma anotação só" no agregado Lançamento. Só que, no MVP, o Ninho não conhece os lançamentos: a conciliação é a pessoa olhando o software de gestão financeira. Por isso o MVP tem só o agregado Anotação, que guarda a invariante do RF-G-03, e o Lançamento entra na fase 3, sem mudar a Anotação.

| Bloco | Tipo | Guarda | Regras |
| --- | --- | --- | --- |
| Anotação | Agregado (raiz) | id (gerado no aparelho), família, Dinheiro, descrição, quem gastou (MembroId), meio de pagamento (id), ocorrida em, origem (manual, capturada), estado, conciliada por e em, versão, foto | Valor maior que zero. Conciliar é idempotente. Voltar a pendente exige o comando explícito. Não muda se o mês estiver fechado. |
| Fechamento do mês | Agregado (raiz) | família, mês, estado (aberto, fechado), fechado por e em, esquecidos e minutos informados, histórico de reaberturas | Só fecha com zero anotações pendentes no mês (consulta feita no caso de uso, ver abaixo). Reabrir registra quem e quando. |
| Meio de pagamento | Entidade (Active Record basta) | apelido, tipo, ativo | Desativado, não apagado, se tiver anotações. |
| Dinheiro | Objeto de valor | centavos (inteiro), BRL | Nunca ponto flutuante. |
| Mês de referência | Objeto de valor | ano e mês no fuso America/Sao_Paulo | A anotação das 23h30 de 31/12 é de dezembro, mesmo que em UTC seja janeiro. |

Só o administrador fecha e reabre o mês (decidido em 28/11), porque é ele quem classifica no software de gestão financeira; o caso de uso confere o papel antes de qualquer regra. "Só fecha com zero pendentes" envolve dois agregados. A regra mora no caso de uso `FecharMes`, que conta as pendentes e fecha na mesma transação, com bloqueio da linha do fechamento (`SELECT … FOR UPDATE`). Do outro lado, `AnotarGasto` e `Conciliar` leem o estado do mês na mesma transação. Para uma família, o bloqueio pessimista é mais simples e correto que uma saga.

```mermaid
stateDiagram-v2
  [*] --> Pendente: anotar / captura lida
  Pendente --> Conciliada: conciliar
  Conciliada --> Pendente: voltar para pendente (confirmado)
  Pendente --> Excluida: excluir
  Excluida --> Pendente: desfazer (até 30 dias)
  Excluida --> [*]: 30 dias
```

### Fase 2: Compra capturada

| Bloco | Tipo | Regras |
| --- | --- | --- |
| Compra capturada | Entidade na ACL da Captura | Identidade = chave de idempotência gerada no celular (seção 6.3). Estados: recebida, lida, não lida, descartada. |
| Notificação bruta | Documento (MongoDB) | Texto original, pacote do app, horário; expira em 90 dias. Nunca sai da ACL. |
| Leitor por banco | Adaptador (porta `LeitorDeNotificacao`) | Recebe texto e devolve `CompraLida` (Dinheiro, estabelecimento, meio de pagamento) ou `NaoLida(motivo)`. Um por banco, versionado. |
| Pergunta | Parte da Anotação (estado `aguardando resposta`) | Respondida, adiada ou expirada. Não precisa de agregado próprio. |

### Fase 3: Lançamento

Entra como no mapa de DDD: o Lançamento é a raiz que diz não ao segundo casamento e publica `LancamentoConciliado`, que a Anotação escuta. O desfazer de um casamento é uma compensação (o padrão Saga apontado no mapa). Um serviço de domínio `SugestaoDeCasamento` pontua candidatos por valor, meio de pagamento e distância em dias.

### Eventos

| Mensagem | Tipo | Alcance | Fase |
| --- | --- | --- | --- |
| `AnotacaoCriada`, `AnotacaoConciliada`, `AnotacaoDesconciliada`, `MesFechado` | Evento | Interno, só para métricas e auditoria | MVP |
| `CompraCapturada` | Evento | Tópico `ninho-conciliacao` (ADR 0002), lido pela própria Conciliação | Fase 2 |
| `NotificacaoNaoLida` | Evento | Interno (tela dos responsáveis, RF-G-08) | Fase 2 |
| `PerguntaCriada` | Evento | Interno; o handler dele manda o comando abaixo | Fase 2 |
| `EnviarAviso` (tipo `pergunta_gasto`) | Comando para Notificações | Público, no contrato de Notificações (ADR 0003), direto na fila `notificacoes-entregas` | Fase 2 |
| `LancamentoConciliado` | Evento | Interno | Fase 3 |

Decidido em 28/11 ([ADR 0003](../adr/0003-notificacoes-recebe-so-comandos.md)): "pergunta criada" é um evento interno da Conciliação. Um handler da própria Conciliação reage a ele e grava na outbox o comando `EnviarAviso` (tipo `pergunta_gasto`), que vai direto para a fila `notificacoes-entregas`, no contrato de Notificações. Notificações não assina nenhum evento da Conciliação.

## 5. Dados

### Postgres

Todas as tabelas têm `familia_id` e todas as consultas filtram por ele.

| Tabela | Colunas principais | Índices e restrições |
| --- | --- | --- |
| `meio_pagamento` | id, familia_id, apelido, tipo (`credito`, `conta`, `beneficio`, `dinheiro`), conta_externa, dia_fatura (só crédito), membro_padrao_id, ativo | único (familia_id, apelido) |
| `anotacao` | id (uuid do aparelho), familia_id, valor_centavos, descricao, quem_gastou_id, meio_pagamento_id, ocorrida_em (timestamptz), mes_ref (date, 1º dia do mês local), origem, estado, conciliada_por, conciliada_em, foto_chave, captura_id, versao, criada_por, criada_em, atualizada_em, excluida_em | check valor_centavos > 0; índice (familia_id, mes_ref, estado); índice (familia_id, valor_centavos); único (captura_id) quando não nulo |
| `fechamento_mes` | familia_id, mes_ref, estado, fechado_por, fechado_em, esquecidos, minutos | chave (familia_id, mes_ref) |
| `auditoria_conciliacao` | id, familia_id, anotacao_id ou mes_ref, acao, membro_id, em | só inserção |
| `outbox` | id, tipo, versao, dados (jsonb), ocorrido_em, enviado_em | índice parcial onde enviado_em é nulo |
| `mensagem_processada` | consumidor, mensagem_id, em | chave (consumidor, mensagem_id) |
| `captura` (fase 2) | id (chave de idempotência), familia_id, membro_id, pacote, recebida_em, estado, motivo, leitor_versao | chave primária já impede duplicar |
| `lancamento`, `importacao` (fase 3) | id (gerado pelo Ninho), hash da linha (o software de gestão financeira não traz id), valor, data, descrição, meio, parcela, precisa_anotacao, anotacao_id | único (familia_id, hash); único (anotacao_id) quando não nulo |

A anotação fica enquanto a família usar o Ninho. A foto do cupom é apagada 30 dias depois da anotação (pergunta 6 do PRD, decidida em 28/11), e a anotação continua sem ela. A exclusão lógica de uma anotação vira física depois de 30 dias. Os dois prazos rodam no mesmo job diário.

### MongoDB (fase 2)

Coleção `notificacoes_brutas`: `{ _id: chave, familiaId, membroId, pacote, titulo, texto, postadaEm, recebidaEm }`, com índice TTL em `recebidaEm` de 90 dias e criptografia em repouso do próprio Atlas. Na versão simplificada, é uma tabela com `jsonb` e um job que apaga o que passou de 90 dias.

### Fotos

Chave `familia/{familiaId}/cupons/{anotacaoId}.webp`. O PWA comprime para WebP com cerca de 1.600 px no maior lado (em torno de 150 KB) e envia direto ao armazenamento por uma URL assinada que vale 5 minutos. A leitura também é por URL assinada curta. A API nunca recebe os bytes da foto.

## 6. Fluxos

### 6.1 Anotar, com ou sem internet

```mermaid
sequenceDiagram
  participant P as PWA
  participant L as Banco local (IndexedDB)
  participant A as API
  participant DB as Postgres
  P->>L: salva anotação com id = uuid v7, estado "a enviar"
  P-->>P: "Gasto anotado" (ou "Salvo no aparelho")
  loop quando houver conexão
    L->>A: PUT /v1/anotacoes/{id} (corpo completo, versão 0)
    A->>DB: insere se não existe, e se já existe igual, não faz nada
    A-->>L: 201 ou 200 com a versão atual
    L-->>P: marca "sincronizado"
  end
```

- O id gerado no aparelho é a chave de idempotência: reenviar o mesmo PUT não duplica (RNF-G-06).
- Mês fechado: a API recusa a anotação com 409 (`mes_fechado`). Para o administrador, o PWA oferece reabrir o mês; para o outro responsável, mostra "Novembro já foi fechado. Peça ao administrador para reabrir." Uma anotação feita offline que só sincroniza depois do fechamento recebe a mesma recusa e fica no aparelho, marcada, até o mês ser reaberto ou a pessoa mudar a data ou excluir.
- A foto vai depois, numa segunda etapa da fila local, e a anotação já fica válida sem ela.
- O atalho é o do próprio PWA: o `manifest` declara `shortcuts` com "Anotar gasto", que aparece ao segurar o ícone na tela inicial e abre direto no valor. O widget do app de captura só entra se a meta de até 3 toques não se cumprir no uso (pergunta 7 do PRD, decidida em 28/11).
- Edição: `PATCH` com `If-Match: versão`. Se outra pessoa mudou antes, a API responde 409 com a versão atual, e o PWA aplica "última escrita vence por campo" e avisa ("Responsável B mudou a descrição"). Na anotação, o conflito é raro: quase sempre só quem comprou mexe nela.
- O aviso de anotação parecida (RF-G-15) roda no aparelho sobre as anotações já baixadas e de novo no servidor, que devolve as candidatas na resposta.

### 6.2 Conciliar e fechar o mês

- `GET /v1/anotacoes?mes=2026-11&estado=pendente&pessoa=…&meio=…&valor=45,90`: a busca por valor normaliza vírgula e ponto e converte para centavos antes de consultar.
- `POST /v1/anotacoes/{id}/conciliar` e `/desconciliar`: idempotentes, com auditoria.
- `POST /v1/meses/2026-11/fechar` com `{ esquecidos, minutos }`: bloqueia a linha do fechamento, conta as pendentes, recusa com 409 e a lista das pendentes se houver alguma.
- Sem cache no MVP: são poucas linhas por família, e o índice por mês resolve dentro do RNF-G-03.

### 6.3 Captura automática (fase 2)

```mermaid
sequenceDiagram
  participant C as App de captura
  participant A as API (monólito)
  participant M as MongoDB
  participant DB as Postgres (outbox)
  participant Q as SNS → SQS conciliacao-compras
  participant W as Consumidor (Conciliação)
  participant N as Notificações
  C->>C: NotificationListenerService filtra os apps cadastrados
  C->>C: fila local (Room) com chave de idempotência
  C->>A: POST /v1/capturas (token do aparelho, chave)
  A->>A: rate limit por aparelho (Redis)
  A->>M: grava o texto bruto (chave como _id)
  A->>DB: insere captura + CompraCapturada na outbox, na mesma transação
  A-->>C: 202 (ou 200 se a chave já existia)
  DB->>Q: relay da outbox publica no tópico
  Q->>W: entrega (at-least-once)
  W->>W: mensagem já processada? descarta
  W->>W: leitor do banco extrai valor, estabelecimento e meio
  alt lida
    W->>DB: junta com anotação manual parecida (RF-G-17) ou cria anotação pendente
    W->>DB: PerguntaCriada → EnviarAviso na outbox
    DB->>N: relay envia o comando à fila notificacoes-entregas
  else não lida
    W->>DB: captura "não lida" com o motivo (RF-G-08)
  end
```

- **Chave de idempotência:** hash de `pacote + id e tag da notificação + postTime + texto`. Duas compras iguais no mesmo minuto têm `postTime` diferentes, então não se juntam; a mesma notificação reenviada pelo app do banco tem o mesmo texto e o mesmo `postTime`. Uma notificação atualizada pelo banco (mesmo id, texto novo, como estorno ou valor corrigido) vira outra captura e outra anotação pendente, ligada à original e marcada como atualização do banco. Ela não corrige a anotação original, e o RF-G-15 não junta as duas: a família vê as duas e concilia cada uma (decidido em 30/11, para dar visibilidade).
- **Orçamento dos 10 s (RNF-G-04):** relay da outbox a cada 1 s, long polling da SQS de 20 s (a mensagem chega na hora, o long polling só segura a conexão vazia), leitura em milissegundos, entrega do Web Push em 1 a 3 s.
- **Falhas:** erro no leitor ou no banco de dados devolve a mensagem à fila com visibility timeout crescente; depois de 5 recebimentos, vai para a DLQ, que dispara alarme (ADR 0002). Texto que o leitor não entende não é erro: vira "não lida" e não vai para a DLQ.
- **Token do aparelho:** o app de captura é pareado pelo PWA (QR code com um código de uso único), recebe um token que só pode chamar `POST /v1/capturas` e que o administrador revoga na tela da família.

### 6.4 Importação do software de gestão financeira (fase 3)

1. O administrador envia o XLS do software de gestão financeira; a API guarda o arquivo e cria a `importacao`. A ACL lê a aba "Despesas": a data vem como texto `dd/mm/aaaa`, o valor como número com sinal, e a última linha é o total, que a ACL descarta. As compras da fatura aberta já aparecem com a data futura da fatura e a Situação "Pendente".
2. Um job lê as linhas pela ACL do software de gestão financeira, descarta receitas (valor positivo) e a categoria Fatura, traduz a Conta do software de gestão financeira para o meio de pagamento pelo de-para, cria os lançamentos (o id é gerado pelo Ninho; o hash de data, valor, descrição, conta e ordem entre linhas iguais do mesmo dia só evita duplicar ao reimportar, porque o software de gestão financeira não traz id) e roda a `SugestaoDeCasamento`. No relatório de out–nov/2026 houve 15 grupos de linhas idênticas no mesmo dia.
3. A tela mostra os pares sugeridos; o administrador confirma em lote ou corrige um a um.
4. Cada confirmação é `Lançamento.conciliarCom(anotacaoId)`, que publica `LancamentoConciliado`; a Anotação escuta e se marca conciliada.
5. Compra parcelada: a anotação casa com a primeira parcela, que o software de gestão financeira mostra separada; as parcelas seguintes não pedem anotação (pergunta 4 do PRD, decidida em 28/11). A `SugestaoDeCasamento` precisa reconhecer a marca de parcela da linha, que vem com dois dígitos, como "01/03", e sugerir só a primeira.
6. Compra no cartão: o Open Finance lança cada compra no software de gestão financeira com a data da fatura e na conta corrente. O XLS não traz a data original (conferido em 03/12), então a ACL reconhece a linha da conta com a data da fatura de um cartão cadastrado (`dia_fatura`) e a `SugestaoDeCasamento` procura anotação desse cartão, de mesmo valor, no ciclo da fatura em vez de até 2 dias.
7. O administrador marca "não precisa de anotação" em lançamentos como aluguel, débito automático e boleto; eles saem do denominador da métrica (decidido em 03/12).

## 7. API

REST com contrato em OpenAPI no repositório, usado nos testes de contrato entre o PWA e a API (RNT-20). Tudo sob `/v1`, sessão do usuário (exceto a captura) e papel conferido no backend em cada rota: o Dependente recebe 404, para não revelar que o módulo existe.

| Método e rota | Faz | RF |
| --- | --- | --- |
| `GET /v1/meios-de-pagamento`, `POST`, `PATCH /{id}` | Cadastro (escrita só do administrador) | RF-G-12 |
| `PUT /v1/anotacoes/{id}` | Cria de forma idempotente | RF-G-01 |
| `PATCH /v1/anotacoes/{id}` | Edita com `If-Match` | RF-G-13 |
| `DELETE /v1/anotacoes/{id}`, `POST /{id}/restaurar` | Exclusão lógica e desfazer | RF-G-13 |
| `GET /v1/anotacoes` | Lista com filtros e busca por valor, paginada por cursor | RF-G-02 |
| `POST /v1/anotacoes/{id}/conciliar`, `/desconciliar` | Conciliação | RF-G-03 |
| `GET /v1/meses/{mes}`, `POST /{mes}/fechar`, `POST /{mes}/reabrir` | Fechamento (fechar e reabrir só o administrador; o outro responsável recebe 403) | RF-G-04, 14, 16 |
| `POST /v1/fotos/upload-url`, `GET /v1/anotacoes/{id}/foto-url` | URLs assinadas | RF-G-01 |
| `POST /v1/aparelhos/pareamento`, `DELETE /v1/aparelhos/{id}` | Pareamento do app de captura | RF-G-05 |
| `POST /v1/capturas` | Recebe a notificação (token do aparelho) | RF-G-05, 06 |
| `GET /v1/perguntas`, `POST /v1/perguntas/{anotacaoId}/resposta`, `/adiar` | "O que foi isso?" | RF-G-07 |
| `GET /v1/capturas/nao-lidas`, `POST /{id}/criar-anotacao`, `/descartar` | Tela dos responsáveis (o dependente recebe 404) | RF-G-08 |
| `POST /v1/importacoes`, `GET /{id}/sugestoes`, `POST /v1/lancamentos/{id}/conciliar` | Importação | RF-G-09 |

Erros no formato `application/problem+json`, sem valor, estabelecimento nem texto de notificação na mensagem (RNF-G-07).

## 8. Decisões e alternativas

Cada linha marcada com ADR é uma decisão a registrar antes da etapa em que ela entra. A recomendação é um ponto de partida para a decisão, não a decisão.

### D1. Front e app de captura (ADR, antes da etapa 3)

| Opção | Prós | Contras |
| --- | --- | --- |
| **PWA em React (Vite + Workbox) e app de captura nativo em Kotlin** (o que o case prevê) | PWA serve celular e computador; o Kotlin acessa o `NotificationListenerService`, o Room e o WorkManager sem ponte; o app de captura fica pequeno | Duas bases de código; a pergunta "o que foi isso?" no PWA depende de Web Push |
| App único em React Native (Expo) com módulo nativo de captura | Uma base só no celular; notificação local com resposta inline; widget de atalho | O computador perde o app (ou exige um segundo front); módulo nativo do mesmo jeito; build e instalação fora da loja mais pesados |
| PWA e app de captura em React Native | Reaproveita React | Ponte nativa só para ler notificações; mais peso sem ganho |
| Next.js no lugar do Vite | SSR, rotas prontas | O Ninho é atrás de login e offline-first; SSR não ajuda e complica o service worker |

**Recomendação:** PWA com Vite e Workbox, app de captura em Kotlin. O app único em Expo é a alternativa forte se a pergunta pelo Web Push não bater a meta de 10 min (ver D7). Antecipa parte do "ADR do front" do roadmap, que precisa estar decidido antes da etapa 3.

**ADR:** [0009](../adr/0009-front-pwa-em-react-com-vite.md) (aceito em 24/12/2026): o PWA; o app de captura ganha um ADR próprio antes da fase 2.

### D2. Offline e sincronização da anotação (ADR do conflito offline, antes da etapa 3)

| Opção | Prós | Contras |
| --- | --- | --- |
| **Fila de envio própria no IndexedDB (Dexie) + PUT idempotente + Background Sync quando houver** | Pouco código; idempotência explícita; fácil de testar | Cada tela cuida do próprio estado local; sem sincronia em tempo real |
| Motor de sincronia (RxDB, PowerSync, ElectricSQL) | Replicação e conflito prontos | Mais uma peça, acoplada ao banco ou a um serviço; pouco a aprender sobre o problema |
| CRDT (Automerge, Yjs) | Conflito sem perda, por definição | Exagero para uma anotação que quase só uma pessoa edita |
| Bloquear edição sem internet (versão simplificada) | Zero conflito | Quebra o RNF-G-01 e o protótipo `salvoOffline` |

**Recomendação:** fila própria com PUT idempotente e "última escrita vence por campo" com versão. O mesmo ADR decide as listas da Rotina, onde o conflito é real e o CRDT pode valer a pena.

**ADR:** [0012](../adr/0012-anotacao-offline-com-fila-propria.md) (aceito em 24/12/2026). Só a anotação: as listas da Rotina ficam para um ADR próprio, antes da etapa 4.

### D3. Acesso a dados no NestJS (ADR, antes da etapa 3)

| Opção | Prós | Contras |
| --- | --- | --- |
| **Prisma** | Produtivo, tipado, migrações prontas; agentes conhecem bem | Modelo gerado vaza para o domínio se o repositório não mapear; SQL fino (`FOR UPDATE`, índice parcial) por SQL cru |
| Drizzle | Perto do SQL, leve, tipado | Ecossistema mais novo |
| Kysely + migrações à parte | SQL explícito, ótimo para `FOR UPDATE SKIP LOCKED` e outbox | Mais código de mapeamento |
| TypeORM | O mais comum em projetos NestJS | Active Record e decorators puxam o domínio para o ORM, contra o Domain Model |

**Recomendação:** Prisma ou Drizzle, sempre atrás do repositório, com o domínio sem nenhum tipo do ORM. A fitness function do RNT-20 pega o vazamento.

**ADR:** [0010](../adr/0010-acesso-a-dados-com-prisma.md) (aceito em 24/12/2026).

### D4. Fotos dos cupons (ADR curto, antes da etapa 3)

| Opção | Prós | Contras |
| --- | --- | --- |
| **Supabase Storage com URL assinada** | Nenhum ambiente novo para gerenciar: mesma conta e mesmo painel do Postgres; 1 GB grátis, suficiente para a família (cerca de 5 MB por mês, com retenção de 30 dias) | Cota menor; acopla ao Supabase além do banco; sem regra de ciclo de vida nativa, então a retenção depende só do job |
| Cloudflare R2 com URL assinada | 10 GB grátis, sem custo de saída, regra de ciclo de vida nativa | Mais um ambiente, um segredo e uma política de acesso para gerenciar |
| Postgres (`bytea`) ou GridFS no MongoDB | Nenhuma peça nova | Infla banco e backup; a API passa a carregar os bytes |

**Decisão (mantenedor, 03/12/2026):** Supabase Storage, para não ter mais um ambiente a gerenciar. Bucket privado `cupons`, acessado só pelo backend com a chave de serviço; o PWA envia por URL de upload assinada e lê por URL assinada de 5 minutos. O job diário apaga as fotos com mais de 30 dias e é a única garantia da retenção, então ele precisa de alerta se falhar. Para uma família, são poucos megabytes por mês, bem abaixo de 1 GB. O armazenamento fica atrás da porta de fotos, e trocar para o R2 é só trocar o adaptador se a cota apertar.

A foto entra no MVP como teste: se em 4 semanas ninguém anexar, ela sai (pergunta 5 do PRD). Por isso a story 4 do plano é isolada atrás da própria flag `foto-cupom`.

### D5. Texto bruto das notificações (RNT-04, ADR do MongoDB, antes da fase 2)

| Opção | Prós | Contras |
| --- | --- | --- |
| **MongoDB Atlas com índice TTL de 90 dias** | Expiração nativa; esquema livre para formatos que mudam; separa o dado mais sensível | Mais um banco e mais uma credencial; transação com o Postgres não existe (a outbox resolve) |
| Postgres `jsonb` + job de limpeza (versão simplificada) | Uma peça a menos; mesma transação da captura | A expiração depende de um job; mistura o dado mais sensível com o resto |

**Recomendação:** MongoDB, porque é o caso de documento com TTL que o RNT-04 procura. A versão simplificada fica pronta atrás da mesma porta.

### D6. Leitor das notificações (ADR, antes da fase 2)

| Opção | Prós | Contras |
| --- | --- | --- |
| **Um adaptador por banco, com expressões regulares e testes sobre exemplos anonimizados** | Determinístico, barato, testável; a falha é explícita (RF-G-08) | Quebra quando o banco muda o texto |
| Modelos de texto configuráveis (sem deploy) | Ajuste sem nova versão | Mais um formato para validar; pouca diferença com dois bancos |
| Extração por IA | Aguenta variações | Custo, latência, dado financeiro saindo para um provedor; fica para a fase de IA, como reserva do adaptador |

**Recomendação:** adaptador por banco com regex, versionado (`leitor_versao` na captura), com alerta quando a taxa de leitura cair abaixo de 95%.

**Inclinação do mantenedor (30/11, para o ADR):** com a Captura como bounded context próprio, o leitor fica no app de coleta e o backend só valida o formato da `CompraCapturada`. Pesar no ADR: quando um banco muda o texto, a correção exige nova versão do app nos dois celulares (instalado fora da loja), e o RF-G-08 ainda precisa do texto original no backend.

### D7. Canal de "o que foi isso?" (ADR da extração de Notificações, antes da fase 2)

| Opção | Prós | Contras |
| --- | --- | --- |
| **Web Push pelo serviço de Notificações, abrindo o PWA na pergunta** (ADR 0002 e ADR 0003) | Um canal para todos os módulos; exercita outbox, fila e entrega idempotente | No Chrome do Android a notificação web não aceita texto, só botões: responder exige abrir o PWA |
| Notificação local do app de captura, com resposta inline | Na hora, sem servidor, funciona sem internet, responde sem abrir nada | A pergunta sai do fluxo de Notificações; preferências e horário de silêncio ficam duplicados no app |
| Push nativo (FCM) para o app de captura, enviado por Notificações | Resposta inline e ainda passa por Notificações | Mais uma dependência (Firebase) e mais um canal para manter |

**Recomendação:** começar pelo Web Push (o desenho do ADR 0002) e medir a mediana da resposta. Se passar de 10 min, testar a notificação local por duas semanas antes de qualquer mudança maior.

### D8. Autenticação (ADR do login, já previsto no PRD geral)

O módulo só precisa de uma sessão que diga família, membro e papel. As opções (Supabase Auth, login com Google, e-mail com link mágico, ou próprio) ficam no ADR do RF-I-05. O token do aparelho de captura (6.3) é separado da sessão do usuário em qualquer opção, porque tem escopo de uma rota só e é revogável.

**ADR:** [0008](../adr/0008-login-com-supabase-auth-atras-da-acl.md) (aceito em 24/12/2026). A fronteira entre os módulos, inclusive a consulta à Identidade, está no [ADR 0011](../adr/0011-fronteira-entre-modulos.md).

### Já decidido, sem alternativa aberta

- Postgres no Supabase como banco transacional (RNT-03, ADR 0002).
- SNS e SQS com outbox e DLQ, versão simplificada na tabela de jobs (RNT-06, RNT-07, ADR 0002).
- Rate limit da captura no Redis do Upstash, versão simplificada em memória (RNT-05).
- Monólito NestJS, hexagonal, com o módulo `conciliacao` isolado (RNT-01, RNT-02).

## 9. Versão completa e versão simplificada

| Peça | Completa | Simplificada | Muda só o adaptador? |
| --- | --- | --- | --- |
| Fila da captura | Outbox → SNS → SQS com DLQ | Outbox lida direto por um worker com `FOR UPDATE SKIP LOCKED` | Sim (porta `PublicadorDeEventos`) |
| Texto bruto | MongoDB com TTL | Postgres `jsonb` + job | Sim (porta `ArquivoDeNotificacoes`) |
| Rate limit | Redis | Contador em memória | Sim |
| Fotos | Supabase Storage | Supabase Storage (igual) | Não se aplica |
| Pergunta | Notificações por Web Push | Lista de perguntas no PWA, sem push | Sim (porta `Avisos`) |

As duas versões rodam a mesma suíte de testes de aplicação. O ADR comparativo mede latência da captura, linhas de código e custo das duas.

## 10. Segurança e privacidade

| Ameaça | Controle |
| --- | --- |
| Dependente ou outra família lendo anotações | Papel e `familia_id` conferidos no caso de uso, não só no controller; testes de autorização por rota; RLS no Supabase como segunda barreira se a Data API ficar ligada |
| Token do aparelho vazado | Escopo de uma rota, rate limit, revogação pelo administrador, rotação a cada 90 dias |
| Notificação forjada (alguém chama a API de captura com texto falso) | Só aparelhos pareados; a compra capturada só vira pendente, nunca conciliada |
| Texto de notificação em log ou trace | Mascaramento antes de gravar (RNT-15); o texto só existe no MongoDB; testes que procuram valores de exemplo nos logs |
| Foto acessada por link vazado | URL de 5 minutos; bucket sem leitura pública |
| App de captura lendo mais do que deve | Lista de pacotes permitidos no código e no cadastro da família; o resto é ignorado antes de qualquer gravação |
| Repositório público com dado real | Fixtures fictícias; os exemplos de texto dos bancos são reescritos com valores e estabelecimentos inventados antes de virar teste |

O modelo de ameaças completo entra em `docs/seguranca/modelo-de-ameacas.md`, como prevê o processo.

## 11. Observabilidade

- **Traces (OpenTelemetry):** um trace da captura atravessa API, outbox, SNS, SQS e consumidor, com o trace id propagado nos atributos da mensagem. Atributos só com ids e estados, nunca valores.
- **SLIs:** latência da captura até a pergunta (RNF-G-04); taxa de leitura por leitor e versão; profundidade da fila e idade da mensagem mais antiga; mensagens na DLQ; erros de sincronização do PWA; p95 por rota.
- **Alertas:** DLQ com mensagem; taxa de leitura abaixo de 95% em 24 h; nenhuma captura de um aparelho pareado em 3 dias (permissão perdida ou bateria matando o serviço).
- **Eventos de produto (PostHog):** `anotacao_criada` (origem, offline, com foto, toques), `anotacao_conciliada`, `mes_fechado` (esquecidos, minutos), `compra_capturada`, `anotacao_respondida` (minutos desde a compra), `pergunta_adiada`. São as métricas do PRD do módulo.

## 12. Capacidade

**Uma família:** cerca de 150 compras por mês, ou 5 por dia. Algumas dezenas de requisições por dia e cerca de 5 MB de fotos por mês. Cabe com folga em qualquer plano gratuito; nenhuma peça extra se justifica pelo volume.

**10 mil famílias** (exercício do RNT-17):

| Grandeza | Conta | Resultado |
| --- | --- | --- |
| Anotações | 10 mil × 150 por mês | 1,5 milhão por mês, cerca de 0,6 por segundo em média e uns 6 por segundo no pico |
| Linhas no Postgres | 1,5 milhão × 0,5 KB | Cerca de 750 MB por mês; particionar `anotacao` por `mes_ref` passa a valer a pena |
| Fotos | 20% com foto × 150 KB | Cerca de 45 GB por mês; com a retenção de 30 dias, o total guardado fica perto disso, e não cresce mês a mês |
| Texto bruto | 1,5 milhão × 1 KB, guardado por 90 dias | Cerca de 4,5 GB, estável graças ao TTL |
| Mensagens na fila | 1,5 milhão de capturas + 1,5 milhão de perguntas | Cerca de 3 milhões por mês: passa da cota gratuita da SQS |

Conclusão: a escala real pressiona fotos e fila antes de CPU ou banco. O teste de carga com k6 deve mirar a rota de captura no pico e a lista do mês com 12 meses de dados.

## 13. Testes

- **Domínio:** a maior parte. Anotação (estados, valor, mês fechado), Dinheiro, Mês de referência no fuso, regra de anotação parecida, leitores por banco (tabela de exemplos anonimizados, incluindo os do protótipo: texto sem valor, valor com letra O no lugar de zero).
- **Casos de uso com adaptadores em memória:** cada porta de saída tem um adaptador em memória e uma suíte de contrato que roda contra ele e contra o real ([ADR 0007](../adr/0007-ordem-de-desenvolvimento-de-cada-card.md)).
- **Integração com containers reais:** Postgres (bloqueio no fechamento, idempotência do PUT), MongoDB (TTL), emulador de SNS e SQS do [ADR 0005](../adr/0005-ambiente-local-espelha-a-nuvem.md) (outbox → SNS → SQS → DLQ).
- **Contrato:** OpenAPI entre PWA e API; esquema dos eventos compartilhado com o serviço de Notificações.
- **E2E (poucos):** anotar offline e sincronizar; fechar o mês; captura de ponta a ponta com um aparelho simulado.
- **Falha (RNT-18):** derrubar o SQS e o MongoDB e conferir que nenhuma captura se perde.
- **Autorização por rota:** cada rota da seção 7 entra na matriz que o CI exige ([design doc da Identidade](identidade-e-familia-design-doc.md#o-guarda-de-autorização)): administrador, outro responsável (403 em fechar e reabrir o mês e na escrita de meios de pagamento), Dependente (404), membro removido, sem sessão e membro de outra família. Na fase 2, `POST /v1/capturas` tem a linha própria: só o token de um aparelho pareado e não revogado passa.
- **Mutação:** `conciliacao/dominio/`, porque a Conciliação de gastos é core no [mapa estratégico](../ddd/mapa-estrategico.md#subdomínios). Roda uma vez no fim do card, nos arquivos alterados. A Captura é supporting e fica de fora.

| Teste opcional | Neste módulo | Motivo da recomendação |
| --- | --- | --- |
| Propriedades | A decidir (recomendação: sim) | Dinheiro em centavos, Mês de referência no fuso e anotação parecida no MVP; o casamento com o lançamento na fase 3. São regras com muitas combinações de valor e data |
| Acessibilidade nos E2E | A decidir (recomendação: sim) | Anotar é uma tela de uso diário no celular; a varredura aproveita os E2E de anotar e de fechar o mês |

## 14. Plano de entrega

Stories na ordem, cada uma atrás da feature flag `memoria-de-gastos`. Uma story pode virar mais de um PR: cada PR deve ser revisável em 20 a 30 minutos, e os PRs da mesma story entram em sequência, atrás da mesma flag (por exemplo, a 6 em conciliar, editar e excluir; a 7 em fechar, reabrir e registro do fechamento).

1. Meios de pagamento da família (RF-G-12).
2. Anotar online, com os padrões e o desfazer (RF-G-01, sem offline e sem foto).
3. Anotar offline com fila local e sincronização (RNF-G-01).
4. Foto do cupom (RF-G-01, D4), atrás da flag `foto-cupom`, em teste por 4 semanas.
5. Lista do mês com filtros e busca (RF-G-02).
6. Conciliar e voltar para pendente (RF-G-03), editar e excluir (RF-G-13).
7. Fechar e reabrir o mês com o registro do fechamento (RF-G-04, 14, 16).
8. Aviso de anotação parecida (RF-G-15).
9. Liberação para o administrador, depois para o outro responsável; medir 4 semanas.

Fase 2, só se o critério de parada do PRD não disparar: spike de permissão nos dois celulares; app de captura com fila local e pareamento; API de captura com outbox e MongoDB; leitores por banco; pergunta por Notificações; tela das não lidas; junção com a anotação manual.

## 15. Perguntas em aberto

1. ~~As perguntas em aberto do PRD do módulo.~~ Todas decididas em 28/11. A 2: o mês só fecha com zero anotações pendentes, e o agregado Fechamento do mês fica como na seção 4. As 4 a 7 entraram nas seções 5, 6.1, 6.4 e D4.
2. ~~`PerguntaCriada` como evento público ou comando para Notificações?~~ Decidido em 28/11: evento interno que gera o comando `EnviarAviso` ([ADR 0003](../adr/0003-notificacoes-recebe-so-comandos.md)).
3. ~~O software de gestão financeira traz um id estável por lançamento?~~ Respondido em 30/11: não traz. A fase 3 usa o hash da linha (seção 6.4). Risco que fica: se um lançamento for editado no software de gestão financeira e o mês for reimportado, o hash muda e ele entra de novo. A tela de importação deve mostrar como "parecido com um já importado" o lançamento novo com mesmo valor e data de outro do mesmo mês, para o administrador descartar.
4. ~~Uma notificação atualizada pelo banco (estorno, valor corrigido) deve corrigir a anotação ou criar outra?~~ Decidido em 30/11: cria outra, ligada à original, para dar visibilidade (seção 6.3).
5. ~~Background Sync só existe no Chrome; no Firefox do computador, a fila local sincroniza ao abrir o app. Basta?~~ Decidido em 30/11: a família usa só o Chrome, no celular e no computador. O Background Sync é o caminho principal, e sincronizar ao abrir o app e ao voltar a conexão fica como rede de segurança, porque o navegador decide quando roda o Background Sync.
6. ~~O XLS do software de gestão financeira traz a data original da compra no cartão?~~ Respondido em 03/12: não traz. Vale o casamento pelo ciclo da fatura (seção 6.4, passo 6).
7. O nível 3 (seção 3) separa a Captura da Conciliação, como o mapa de contextos decidiu em 30/11, mas o fluxo 6.3 ainda mostra o leitor do banco rodando no consumidor da Conciliação e a criação da anotação no mesmo passo. Alinhar o 6.3 quando o ADR do D6 decidir onde o leitor roda (no app de captura ou no módulo `captura`).
8. Os testes opcionais do módulo (seção 13): propriedades e acessibilidade entram? A tabela traz a recomendação de cada um; a decisão é do mantenedor e precisa sair antes dos cards.
