# Arquitetura do Ninho: diagramas C4

07/12/2026 · Versão 0.2 (issue #54; 24/12/2026: provedor de login e nível 3 da Identidade, issue #69)

Os níveis 1 (contexto) e 2 (contêineres) do [modelo C4](https://c4model.com/) para o Ninho inteiro: os seis módulos (Identidade e família, Memória de gastos, Rotina, Agenda e lembretes, Consumo e Despensa), a Captura, as Notificações e os sistemas externos. Este arquivo não decide nada: ele desenha o que o [case](case.md#arquitetura-da-versão-completa), o [PRD](prd.md), o [mapa de contextos](dominio/mapa-de-contextos.md) e os [ADRs](adr/) já decidiram. Quando divergirem, valem o ADR e o design doc, e este arquivo é corrigido.

## Onde fica cada nível

| Nível | O que mostra | Onde fica |
| --- | --- | --- |
| 1. Contexto | O Ninho como uma caixa só, quem usa e com que sistemas externos ele fala | Aqui |
| 2. Contêineres | As peças que rodam separadas (aplicações e bancos), com tecnologia e protocolo | Aqui, para o sistema inteiro; o recorte de cada módulo fica no design doc dele |
| 3. Componentes | As portas, os adaptadores e os casos de uso de um módulo (hexagonal) | No design doc de cada módulo, seção 3 |
| 4. Código | Classes e funções | Não é desenhado: o código é a fonte |
| Implantação | Em que máquina ou serviço roda cada contêiner, por ambiente | [`infraestrutura.md`](infraestrutura.md) |

O nome de cada contêiner é o mesmo nos três lugares (aqui, no design doc e na infraestrutura), para que uma caixa possa ser seguida de um diagrama para o outro.

### Nível 3 por módulo

| Módulo ou contexto | Nível 3 |
| --- | --- |
| Conciliação de gastos e Captura | [Design doc da Memória de gastos](design/memoria-de-gastos-design-doc.md#componentes-dos-módulos-c4-nível-3-hexagonal), seção 3 |
| Rotina, Agenda e lembretes, Consumo, Despensa | Entram com o design doc de cada módulo |
| Identidade (módulo Identidade e família) | [Design doc da Identidade e família](design/identidade-e-familia-design-doc.md#componentes-do-módulo-c4-nível-3-hexagonal), seção 3 |
| Notificações | Entra com o ADR de extração |

## Notação

Os diagramas usam `flowchart` do Mermaid com as convenções do C4, e não a sintaxe `C4Context` do Mermaid, que ainda é experimental e embaralha o layout quando há mais de dez caixas.

- **Toda caixa** diz o nome, o tipo entre colchetes (pessoa, sistema, contêiner) com a tecnologia quando houver, e uma frase do que faz.
- **Toda seta** diz o que passa e, no nível 2, o protocolo.
- **Cores do C4:** pessoa em azul escuro, o Ninho em azul, contêineres em azul claro, sistemas externos em cinza.
- **Borda tracejada:** entra depois do MVP da Memória de gastos (etapa 3 do [case](case.md#ordem-de-construção)). A etapa de cada peça está nas tabelas.

## Nível 1: contexto

```mermaid
flowchart TB
  RESP["<b>Responsáveis</b><br/>[Pessoa]<br/>Os dois adultos da casa; um deles é o administrador"]
  DEP["<b>Dependente</b><br/>[Pessoa]<br/>O filho; não vê gastos nem consumo"]

  NINHO["<b>Ninho</b><br/>[Sistema de software]<br/>Gastos, rotina, agenda, consumo e despensa da família"]

  BANCOS["<b>Apps dos bancos</b><br/>[Sistema externo]<br/>Avisam cada compra por notificação no celular"]
  SGF["<b>Software de Gestão Financeira</b><br/>[Sistema externo]<br/>Onde o administrador classifica os gastos"]
  GCAL["<b>Google Calendar</b><br/>[Sistema externo]<br/>Agenda Família"]
  PUSH["<b>Serviço de push do navegador</b><br/>[Sistema externo]<br/>Entrega Web Push no celular e no computador"]
  EMAIL["<b>Provedor de e-mail</b><br/>[Sistema externo]<br/>Reserva do push"]
  IA["<b>Provedor de modelo de IA</b><br/>[Sistema externo]<br/>Cupom, voz, medidor e cardápio"]
  LOGIN["<b>Provedor de login</b><br/>[Sistema externo]<br/>Supabase Auth: link mágico,<br/>código e sessão"]

  RESP -- "anotam e conciliam gastos, cuidam da rotina,<br/>da agenda, do consumo e da despensa;<br/>enviam o relatório exportado" --> NINHO
  DEP -- "vê e marca tarefas, agenda e despensa" --> NINHO
  RESP -- "classificam gastos e<br/>exportam o relatório" --> SGF
  BANCOS -- "notificação de compra,<br/>lida no celular" --> NINHO
  NINHO <-- "agenda Família<br/>nos dois sentidos" --> GCAL
  NINHO -- "lembretes, perguntas e alertas<br/>para os celulares da família" --> PUSH
  NINHO -- "os mesmos avisos,<br/>quando o push falha" --> EMAIL
  NINHO -. "foto, áudio ou pergunta<br/>para interpretar" .-> IA
  NINHO -- "pede o link e confere a sessão<br/>de cada pessoa" --> LOGIN

  classDef pessoa fill:#08427B,stroke:#052E56,color:#fff
  classDef sistema fill:#1168BD,stroke:#0B4884,color:#fff
  classDef externo fill:#999999,stroke:#6B6B6B,color:#fff
  classDef externoDepois fill:#999999,stroke:#6B6B6B,color:#fff,stroke-dasharray:5 5
  class RESP,DEP pessoa
  class NINHO sistema
  class BANCOS,SGF,LOGIN externo
  class GCAL,PUSH,EMAIL,IA externoDepois
```

| Sistema externo | Relação | Módulo | Entra em | Fonte |
| --- | --- | --- | --- | --- |
| Apps dos bancos | As notificações de compra chegam ao celular e o app de captura as lê. Não há integração com o banco | Captura (Memória de gastos) | Etapa 4 (fase 2 do módulo) | RF-G-05, mapa de contextos (ACL) |
| Software de Gestão Financeira | Sem integração: o administrador exporta o relatório XLS e envia ao Ninho | Conciliação de gastos | Etapa 3 do módulo, fase 3 | RF-G-09, mapa de contextos (ACL) |
| Google Calendar | Sincronização nos dois sentidos, com webhooks | Agenda e lembretes | Etapa 5 | RF-A-02, RNT-12 (conformista) |
| Serviço de push do navegador | Entrega do Web Push ao PWA | Notificações | Etapa 4 | RF-N-01, ADR 0003 |
| Provedor de e-mail | Reserva do push; Resend ou Brevo, a decidir | Notificações | Etapa 5 | RF-N-05, ADR 0002 |
| Provedor de modelo de IA | Cupom, voz, leitura do medidor e assistente de cardápio | Memória de gastos, Consumo, Despensa | Etapa 10 | RNT-22 |
| Provedor de login (Supabase Auth) | Conta, link mágico e código por e-mail, sessão; o monólito confere o token dele a cada pedido, atrás de uma ACL da Identidade | Identidade e família | Etapa 1 | RF-I-05, mapa de contextos (ACL), [ADR 0008](adr/0008-login-com-supabase-auth-atras-da-acl.md) |

O login é por link mágico ou código no e-mail (decisões de 09/12 e 10/12). O provedor de login é um sistema externo desde o mapa de contextos de 10/12; o [ADR 0008](adr/0008-login-com-supabase-auth-atras-da-acl.md) escolheu o Supabase Auth, com o e-mail enviado pelo SMTP de uma conta Gmail dedicada.

## Nível 2: contêineres

```mermaid
flowchart TB
  RESP["<b>Responsáveis</b><br/>[Pessoa]"]
  DEP["<b>Dependente</b><br/>[Pessoa]"]
  BANCOS["<b>Apps dos bancos</b><br/>[Sistema externo]"]

  subgraph NINHO["Ninho · sistema de software"]
    PWA["<b>PWA</b><br/>[Contêiner: React, service worker, IndexedDB]<br/>Telas dos seis módulos; banco local e<br/>fila de envio para o modo offline"]
    CAPAPP["<b>App de captura</b><br/>[Contêiner: Android]<br/>Lê as notificações dos bancos cadastrados;<br/>fila local e envio idempotente"]

    subgraph MONO["Monólito modular · [Contêiner: NestJS] · um módulo por bounded context, outbox e jobs"]
      IDENT["<b>Identidade</b><br/>módulo Identidade e família:<br/>família, membros, papéis, perfil;<br/>guarda de autorização de todas as rotas"]
      CONC["<b>Conciliação de gastos</b><br/>anotações, conciliação, fechamento"]
      CAPT["<b>Captura</b><br/>recebe e traduz as compras capturadas"]
      ROT["<b>Rotina</b><br/>tarefas, placar, listas de compras"]
      AGE["<b>Agenda e lembretes</b><br/>calendário e lembretes"]
      CONS["<b>Consumo</b><br/>leituras de água e energia, alertas"]
      DESP["<b>Despensa</b><br/>itens, perfil alimentar"]
    end

    NOTIF["<b>Notificações</b><br/>[Contêiner: Go; módulo do monólito até a etapa 5]<br/>Entrega por push e e-mail, preferências,<br/>horário de silêncio, reenvio"]
    NOTIFDB[("<b>Banco de Notificações</b><br/>[Contêiner: banco próprio, no ADR da extração]<br/>Preferências e histórico de envio")]

    PG[("<b>Banco transacional</b><br/>[Contêiner: PostgreSQL]<br/>Tabelas de cada módulo, outbox, auditoria")]
    OBJ[("<b>Armazenamento de objetos</b><br/>[Contêiner: object storage]<br/>Fotos de cupons e de tarefas")]
    MONGO[("<b>Banco de documentos</b><br/>[Contêiner: MongoDB]<br/>Texto bruto das notificações, mural,<br/>auditoria, séries de consumo")]
    REDIS[("<b>Cache</b><br/>[Contêiner: Redis]<br/>Cache da agenda e do consumo,<br/>placar, rate limit")]
    MSG[["<b>Mensageria</b><br/>[Contêiner: SNS e SQS]<br/>Tópico por contexto, fila por consumidor, DLQ"]]
  end

  GCAL["<b>Google Calendar</b><br/>[Sistema externo]"]
  PUSH["<b>Serviço de push do navegador</b><br/>[Sistema externo]"]
  EMAIL["<b>Provedor de e-mail</b><br/>[Sistema externo]"]
  IA["<b>Provedor de modelo de IA</b><br/>[Sistema externo]"]
  LOGIN["<b>Provedor de login</b><br/>[Sistema externo]"]

  RESP -- "usam<br/>[HTTPS]" --> PWA
  DEP -- "usa<br/>[HTTPS]" --> PWA
  RESP -. "instalam e pareiam" .-> CAPAPP
  BANCOS -. "notificação de compra<br/>[NotificationListenerService]" .-> CAPAPP
  PWA -- "chama a API<br/>[REST/JSON, /v1]<br/>e recebe listas ao vivo [WebSocket]" --> MONO
  PWA -- "envia e lê fotos<br/>[HTTPS, URL assinada]" --> OBJ
  CAPAPP -. "compras capturadas<br/>[REST/JSON, token do aparelho]" .-> CAPT
  MONO -- "lê e grava<br/>[SQL]" --> PG
  MONO -. "lê e grava<br/>[MongoDB wire]" .-> MONGO
  MONO -. "lê e grava<br/>[RESP]" .-> REDIS
  MONO -. "publica eventos da outbox<br/>e consome as filas [HTTPS]" .-> MSG
  MSG -. "comando EnviarAviso<br/>[fila notificacoes-entregas]" .-> NOTIF
  NOTIF -. "lê e grava" .-> NOTIFDB
  NOTIF -. "envia<br/>[Web Push]" .-> PUSH
  NOTIF -. "envia<br/>[HTTPS ou SMTP]" .-> EMAIL
  AGE <-. "sincroniza<br/>[Google Calendar API, webhooks]" .-> GCAL
  MONO -. "interpreta foto, voz, pergunta<br/>[HTTPS]" .-> IA
  PWA -- "pede link ou código e guarda a sessão<br/>[HTTPS]" --> LOGIN
  IDENT -- "confere o token, encerra sessões<br/>[HTTPS]" --> LOGIN

  classDef pessoa fill:#08427B,stroke:#052E56,color:#fff
  classDef conteiner fill:#438DD5,stroke:#2E6295,color:#fff
  classDef conteinerDepois fill:#438DD5,stroke:#2E6295,color:#fff,stroke-dasharray:5 5
  classDef modulo fill:#85BBF0,stroke:#5D82A8,color:#000
  classDef moduloDepois fill:#85BBF0,stroke:#5D82A8,color:#000,stroke-dasharray:5 5
  classDef externo fill:#999999,stroke:#6B6B6B,color:#fff
  class RESP,DEP pessoa
  class PWA,PG,OBJ conteiner
  class CAPAPP,NOTIF,NOTIFDB,MONGO,REDIS,MSG conteinerDepois
  class IDENT,CONC modulo
  class CAPT,ROT,AGE,CONS,DESP moduloDepois
  class BANCOS,GCAL,PUSH,EMAIL,IA,LOGIN externo
  style NINHO fill:#ffffff,stroke:#444444,stroke-dasharray:6 4
  style MONO fill:#F4F8FD,stroke:#2E6295
```

Os módulos aparecem dentro do monólito para mostrar as fronteiras dos bounded contexts, mas não são contêineres: rodam no mesmo processo e sobem no mesmo deploy. O que acontece dentro de cada um é o nível 3, no design doc do módulo. O nível 2 diz a tecnologia, não o fornecedor: "PostgreSQL", e não "Supabase". Onde cada contêiner roda (Supabase, Vercel, Lightsail) é assunto do diagrama de implantação, em [`infraestrutura.md`](infraestrutura.md).

### Contêineres

| Contêiner | Tecnologia | Responsabilidade | Módulos que usam | Entra em | Fonte |
| --- | --- | --- | --- | --- | --- |
| PWA | React, service worker, IndexedDB | Telas dos seis módulos, modo offline das anotações e das listas, recebe o Web Push | Todos | Etapa 1 (Identidade e família), etapa 3 (Memória de gastos) | Case, RNT-10 |
| App de captura | Android, instalado fora da loja | Lê as notificações de compra, guarda numa fila local e envia à API | Captura | Etapa 4 | RF-G-05, D1 e D6 do design doc da Memória de gastos |
| Monólito modular | NestJS, hexagonal | API `/v1`, um módulo por bounded context, relay da outbox, consumidores, jobs, WebSocket | Todos | Etapa 1 | RNT-01, RNT-02, ADR 0002 |
| Notificações | Go, container próprio | Entrega idempotente por push e e-mail, preferências, horário de silêncio, reenvio | Conciliação, Agenda, Consumo, Despensa | Módulo do monólito na etapa 4, serviço na etapa 5 | RNT-11, ADR 0003 |
| Banco de Notificações | A decidir no ADR da extração | Preferências e histórico de envio | Notificações | Etapa 5 | RNT-11 |
| Banco transacional | PostgreSQL | Dados de todos os módulos, outbox, auditoria | Todos | Etapa 1 | RNT-03 |
| Armazenamento de objetos | Object storage | Fotos de cupons por URL assinada; as fotos de tarefas (RF-R-02) entram aqui se o design doc da Rotina confirmar | Conciliação, Rotina | Etapa 3 | D4 do design doc da Memória de gastos |
| Banco de documentos | MongoDB | Texto bruto das notificações (90 dias), mural, auditoria, séries de consumo | Captura, Rotina, Consumo | Etapa 4 | RNT-04 |
| Cache | Redis | Cache-aside da agenda e do consumo, placar da Rotina, rate limit da captura | Captura, Rotina, Agenda, Consumo | Etapa 4 | RNT-05 |
| Mensageria | Amazon SNS e SQS | Eventos públicos entre contextos e comandos para Notificações, com DLQ | Todos que publicam ou consomem eventos | Etapa 4 | RNT-06, ADR 0002 |

### Como os módulos conversam

Dentro do monólito, um módulo nunca importa o domínio de outro (RNT-20). Eles conversam de três jeitos, todos desenhados no [mapa de contextos](dominio/mapa-de-contextos.md):

| De | Para | Como | Exemplo |
| --- | --- | --- | --- |
| Qualquer módulo | Identidade | Chamada à API pública do módulo, no mesmo processo | Quem é o membro e qual o papel dele |
| Captura | Conciliação de gastos | Evento pela outbox, tópico `ninho-conciliacao` | `CompraCapturada` |
| Rotina | Despensa | Evento pela outbox | `ItemComprado` |
| Despensa | Rotina | Chamada à API pública da Rotina | Adicionar o item que acabou à lista de compras |
| Conciliação, Agenda, Consumo, Despensa | Notificações | Comando pela outbox, fila `notificacoes-entregas` | `EnviarAviso` (ADR 0003) |

## Como este arquivo cresce

- Um design doc novo que acrescente contêiner ou sistema externo atualiza este arquivo no mesmo PR, e desenha o próprio recorte de nível 2 e o nível 3 do módulo (passo 7 do [processo](processos.md)).
- Um ADR que troque a tecnologia de um contêiner atualiza a tabela de contêineres no mesmo PR.
- Quando uma peça muda de tracejada para contínua (entrou no ar), a mudança entra junto com o PR que a liga.
