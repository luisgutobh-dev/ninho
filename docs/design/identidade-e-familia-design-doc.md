# Design doc: Identidade e família

29/12/2026 · Aceito, versão 1.1 (1.0 em 24/12; a 1.1 pede o nome da pessoa ao criar a família, seção 6.2, e deixa quem foi removido entrar como conta sem família, seção 6.1)

Como construir o que o [PRD da Identidade e família](../prd/identidade-e-familia.md) pede. Parte do que já foi decidido: o domínio do módulo ([event storming](../dominio/event-storming-identidade-e-familia.md), [canvas da Identidade](../dominio/canvas-identidade.md), [glossário](../dominio/glossario.md#identidade) e [mapa de contextos](../dominio/mapa-de-contextos.md)), os ADRs [0002](../adr/0002-hospedagem-e-infraestrutura.md), [0005](../adr/0005-ambiente-local-espelha-a-nuvem.md), [0006](../adr/0006-mvp-roda-no-pc-de-casa-antes-da-nuvem.md), [0007](../adr/0007-ordem-de-desenvolvimento-de-cada-card.md), [0008](../adr/0008-login-com-supabase-auth-atras-da-acl.md), [0009](../adr/0009-front-pwa-em-react-com-vite.md), [0010](../adr/0010-acesso-a-dados-com-prisma.md), [0011](../adr/0011-fronteira-entre-modulos.md) e [0013](../adr/0013-dependente-entra-no-tailscale-da-casa.md), e os protótipos `Familia` e `FamiliaEstados` ([design](README.md)). Para cada decisão ainda aberta, mostra as alternativas e uma recomendação; a escolha é do mantenedor, e as que pedem ADR estão marcadas na seção 8.

**Status:** aceito com o merge do PR #76 (issue #69).
**Para quem e que pergunta responde:** o mantenedor e quem vai escrever os cards da fundação e do módulo; responde "que peças, em que ordem, e o que ainda falta decidir antes do walking skeleton".

## 1. Resumo

- **Walking skeleton (primeira fatia):** a pessoa entra pelo e-mail (link mágico ou código, D3), cria a família e vê a tela Hoje vazia. O login, a sessão e o envio do e-mail são do provedor de login, atrás de uma ACL (Supabase Auth, ADR 0008). O monólito NestJS valida o token do provedor em cada pedido e pergunta à Identidade quem é o membro, com que papel e de que família (`QuemEOMembro`). Um guarda global nega tudo o que não declarar o papel permitido, e o CI falha se uma rota não tiver teste de autorização para os três papéis e para o pedido sem sessão (RNF-I-01).
- **MVP:** convite por link com o papel, troca de papel, remoção e saída, e o perfil com nome e cor. Tudo dentro de um agregado só, a Família, com a família inteira travada durante cada comando. Membro removido tem o próximo pedido negado porque a consulta acontece a cada pedido, e não porque a sessão acabou.
- **Fase 2 (com as Notificações):** as preferências de aviso do RF-I-06 aparecem na tela de perfil, mas o dado é das Notificações; a Identidade não muda.

## 2. Objetivos e não objetivos

**Objetivos**

- Cada pessoa da família entra com a própria conta, sem ajuda do mantenedor, e continua entrada por pelo menos 30 dias no mesmo aparelho (RF-I-05, RNF-I-02).
- Criar a família, convidar com o papel, trocar papel, remover e sair, sem a família ficar sem administrador (RF-I-01 a 04).
- Papel conferido no servidor em toda rota de todo módulo, com o CI garantindo os testes (RNF-I-01), e remoção que vale no próximo pedido (RNF-I-03).
- Convite que não se adivinha, serve uma vez, vence em 7 dias e não revela se a família existe (RNF-I-04).
- Entregar aos outros módulos uma API pública estável (`QuemEOMembro` e os nomes e cores dos membros) e o guarda que eles usam, para que nenhum módulo reimplemente autorização.

**Não objetivos**

- Senha, login social e autenticação em dois fatores: o login é só por e-mail (decisão de 09/12). Ficam para um ADR novo se o critério de parada do PRD disparar.
- Mais de uma família por conta, trocar de família, papéis personalizados (PRD, não objetivos).
- Guardar sessão, senha ou segredo de login no Ninho: isso é do provedor de login.
- Enviar o convite por e-mail ou mensagem: o administrador copia o link e manda por onde quiser (PRD, fora de escopo).
- Preferências de aviso e horário de silêncio: são das Notificações, na fase 2.

## 3. Visão geral

### Contexto (C4 nível 1)

```mermaid
flowchart LR
  RESP["<b>Responsáveis</b><br/>[Pessoa]<br/>um deles é o administrador"]
  DEP["<b>Dependente</b><br/>[Pessoa]"]
  NINHO["<b>Ninho</b><br/>[Sistema de software]"]
  LOGIN["<b>Provedor de login</b><br/>[Sistema externo]<br/>Link mágico, código, sessão;<br/>Supabase Auth (ADR 0008)"]
  MAIL["<b>Caixa de e-mail da pessoa</b><br/>[Sistema externo]"]

  RESP -- "criam a família, convidam,<br/>trocam papéis, removem" --> NINHO
  DEP -- "entra e edita o próprio perfil" --> NINHO
  NINHO -- "pede o link e confere a sessão" --> LOGIN
  LOGIN -- "link mágico e código" --> MAIL
  RESP -- "abrem o e-mail" --> MAIL
  DEP -- "abre o e-mail" --> MAIL

  classDef pessoa fill:#08427B,stroke:#052E56,color:#fff
  classDef sistema fill:#1168BD,stroke:#0B4884,color:#fff
  classDef externo fill:#999999,stroke:#6B6B6B,color:#fff
  class RESP,DEP pessoa
  class NINHO sistema
  class LOGIN,MAIL externo
```

O provedor de login é um sistema externo desde o mapa de contextos de 10/12 (ACL da Identidade). O [ADR 0008](../adr/0008-login-com-supabase-auth-atras-da-acl.md) escolheu o Supabase Auth, com o e-mail pelo SMTP de uma conta Gmail dedicada (D1 e D2).

### Contêineres envolvidos (C4 nível 2)

Recorte do [nível 2 do Ninho](../arquitetura.md#nível-2-contêineres) com o que a Identidade e família usa. Borda tracejada é fase 2.

```mermaid
flowchart TB
  RESP["<b>Responsáveis</b><br/>[Pessoa]"]
  DEP["<b>Dependente</b><br/>[Pessoa]"]

  subgraph NINHO["Ninho · sistema de software"]
    PWA["<b>PWA</b><br/>[Contêiner: React, service worker]<br/>Entrar, criar família, Família, convite, perfil;<br/>guarda a sessão do provedor no aparelho"]

    subgraph MONO["Monólito modular · [Contêiner: NestJS]"]
      IDENT["<b>identidade</b><br/>família, membros, papéis, convites,<br/>perfil; guarda global de autorização"]
      OUTROS["<b>outros módulos</b><br/>conciliacao e os que vierem"]
      NOTIF["<b>Notificações</b><br/>preferências de aviso (fase 2)"]
    end

    PG[("<b>Banco transacional</b><br/>[Contêiner: PostgreSQL]<br/>esquema identidade: famílias, membros,<br/>convites, histórico, outbox")]
  end

  LOGIN["<b>Provedor de login</b><br/>[Sistema externo]<br/>ADR 0008"]
  MAIL["<b>Caixa de e-mail</b><br/>[Sistema externo]"]

  RESP -- "usam [HTTPS]" --> PWA
  DEP -- "usa [HTTPS]" --> PWA
  PWA -- "pede link ou código, troca por sessão,<br/>renova o token [HTTPS]" --> LOGIN
  LOGIN -- "link mágico e código [SMTP]" --> MAIL
  PWA -- "família, convites, perfil<br/>[REST/JSON, /v1, token do provedor]" --> IDENT
  PWA -- "rotas dos outros módulos<br/>[REST/JSON, /v1]" --> OUTROS
  OUTROS -- "QuemEOMembro, nomes e cores<br/>[chamada em processo]" --> IDENT
  NOTIF -. "QuemEOMembro<br/>[chamada em processo]" .-> IDENT
  IDENT -- "lê e grava [SQL]" --> PG
  IDENT -- "chaves públicas do token [HTTPS];<br/>encerra sessões e apaga conta [HTTPS]" --> LOGIN

  classDef pessoa fill:#08427B,stroke:#052E56,color:#fff
  classDef conteiner fill:#438DD5,stroke:#2E6295,color:#fff
  classDef modulo fill:#85BBF0,stroke:#5D82A8,color:#000
  classDef moduloDepois fill:#85BBF0,stroke:#5D82A8,color:#000,stroke-dasharray:5 5
  classDef externo fill:#999999,stroke:#6B6B6B,color:#fff
  class RESP,DEP pessoa
  class PWA,PG conteiner
  class IDENT,OUTROS modulo
  class NOTIF moduloDepois
  class LOGIN,MAIL externo
  style NINHO fill:#ffffff,stroke:#444444,stroke-dasharray:6 4
  style MONO fill:#F4F8FD,stroke:#2E6295
```

| Contêiner | Papel na Identidade e família | Fase |
| --- | --- | --- |
| PWA | Telas Entrar, Criar família, Família, Convidar, Membro e Meu perfil; conversa direto com o provedor de login para pedir o link ou o código e guardar a sessão; manda o token do provedor em cada chamada à API | Walking skeleton |
| Monólito modular, módulo `identidade` | Domínio, casos de uso, API `/v1` do módulo, API pública em processo para os outros módulos, guarda global de autorização, outbox | Walking skeleton |
| Banco transacional (PostgreSQL) | Esquema `identidade`; a outbox e a auditoria compartilhadas | Walking skeleton |
| Provedor de login (sistema externo) | Conta, link mágico, código, sessão, renovação do token, envio do e-mail | Walking skeleton (ADR 0008) |
| Notificações (módulo, depois serviço) | Guarda as preferências de aviso que a tela de perfil mostra | Fase 2 |

Nenhum contêiner novo: o módulo usa o PWA, o monólito e o Postgres que a fundação sobe. O que entra no desenho do Ninho é o provedor de login, como sistema externo.

### Componentes do módulo (C4 nível 3, hexagonal)

Setas no sentido da chamada, como no [design doc da Memória de gastos](memoria-de-gastos-design-doc.md#componentes-dos-módulos-c4-nível-3-hexagonal): adaptador de entrada → caso de uso → porta → adaptador de saída. Nas portas de saída a dependência de código vai no sentido contrário (o adaptador importa a porta). Os nomes de portas e adaptadores são proposta deste doc.

```mermaid
flowchart LR
  PWA["<b>PWA</b><br/>[Contêiner]"]
  OUTROS["<b>Outros módulos</b><br/>[mesmo contêiner]"]

  subgraph ENT["Adaptadores de entrada"]
    REST["<b>Controllers REST</b><br/>[Componente: NestJS]<br/>/v1/eu, /familia, /convites,<br/>/membros, /perfil"]
    GUARDA["<b>Guarda de autorização</b><br/>[Componente: guard global NestJS]<br/>valida o token, chama QuemEOMembro,<br/>confere @Permite; nega por padrão"]
    APIPUB["<b>API pública do módulo</b><br/>[Componente: provider exportado]<br/>QuemEOMembro, MembrosDaFamilia"]
    JOB["<b>Job diário</b><br/>[Componente: agendador]<br/>apaga convites encerrados<br/>e contas sem família"]
  end

  subgraph APL["Aplicação"]
    UC["<b>Casos de uso</b> · portas de entrada<br/>CriarFamilia, Convidar, CancelarConvite,<br/>AceitarConvite, AlterarPapel, RemoverMembro,<br/>SairDaFamilia, AlterarPerfil, ApagarMembro,<br/>QuemEOMembro, ConsultarFamilia"]
    PREPO["<b>FamiliaRepositorio</b> · porta"]
    PSESS["<b>VerificadorDeSessao</b> · porta<br/>token → ContaAutenticada"]
    PCONTA["<b>Contas</b> · porta<br/>encerrar sessões, apagar conta"]
    PTOK["<b>GeradorDeTokenDeConvite</b> · porta"]
    PPUB["<b>PublicadorDeEventos</b> · porta"]
    PAUD["<b>Auditoria</b> · porta"]
    PREL["<b>Relogio</b> · porta"]
  end

  subgraph DOM["Domínio · sem NestJS nem ORM"]
    D["<b>Família</b> (agregado)<br/>Membro, Convite (entidades);<br/>Papel, Perfil, Cor (objetos de valor)"]
  end

  subgraph SAI["Adaptadores de saída"]
    APG["<b>Repositório Postgres</b><br/>[Componente: biblioteca do ADR 0010]<br/>trava a linha da família"]
    AJWT["<b>Verificador do token do provedor</b><br/>[Componente: ACL]<br/>assinatura pelas chaves públicas,<br/>emissor, validade"]
    AADM["<b>Cliente admin do provedor</b><br/>[Componente: ACL]<br/>chave de serviço, só no backend"]
    ATOK["<b>Token aleatório</b><br/>[Componente: crypto]<br/>128 bits; guarda só o hash"]
    AOUT["<b>Outbox</b><br/>[Componente]<br/>mesma transação; despacho em processo"]
    AAUD["<b>Auditoria Postgres</b><br/>[Componente]<br/>só inserção"]
  end

  PG[("<b>Banco transacional</b><br/>[Contêiner: PostgreSQL]")]
  LOGIN["<b>Provedor de login</b><br/>[Sistema externo]"]

  PWA -- "[REST/JSON]" --> GUARDA
  GUARDA -- "deixa passar" --> REST
  GUARDA -- chama --> UC
  REST -- chama --> UC
  OUTROS -- "chamada em processo" --> APIPUB
  APIPUB -- chama --> UC
  JOB -- chama --> UC
  UC -- usa --> D
  UC -- usa --> PREPO
  UC -- usa --> PSESS
  UC -- usa --> PCONTA
  UC -- usa --> PTOK
  UC -- usa --> PPUB
  UC -- usa --> PAUD
  UC -- usa --> PREL
  PREPO -- "implementada por" --> APG
  PSESS -- "implementada por" --> AJWT
  PCONTA -- "implementada por" --> AADM
  PTOK -- "implementada por" --> ATOK
  PPUB -- "implementada por" --> AOUT
  PAUD -- "implementada por" --> AAUD
  APG -- SQL --> PG
  AOUT -- "outbox [SQL]" --> PG
  AAUD -- SQL --> PG
  AJWT -- "chaves públicas, em cache [HTTPS]" --> LOGIN
  AADM -- "API admin [HTTPS]" --> LOGIN

  classDef comp fill:#85BBF0,stroke:#5D82A8,color:#000
  classDef porta fill:#ffffff,stroke:#2E6295,color:#000
  classDef dom fill:#FFF4D6,stroke:#B38B00,color:#000
  classDef conteiner fill:#438DD5,stroke:#2E6295,color:#fff
  classDef externo fill:#999999,stroke:#6B6B6B,color:#fff
  class REST,GUARDA,APIPUB,JOB,UC,APG,AJWT,AADM,ATOK,AOUT,AAUD comp
  class PREPO,PSESS,PCONTA,PTOK,PPUB,PAUD,PREL porta
  class D dom
  class PWA,PG,OUTROS conteiner
  class LOGIN externo
  style ENT fill:#ffffff,stroke:#999999
  style APL fill:#ffffff,stroke:#999999
  style DOM fill:#ffffff,stroke:#999999
  style SAI fill:#ffffff,stroke:#999999
```

Uma linha por porta de saída. Pelo [ADR 0007](../adr/0007-ordem-de-desenvolvimento-de-cada-card.md), cada uma tem também um adaptador em memória e uma suíte de contrato que roda contra os dois.

| Porta | Adaptador real | Em memória (testes e passo 2 do ADR 0007) | Fase |
| --- | --- | --- | --- |
| `FamiliaRepositorio` | Postgres, trava a linha da família (`SELECT … FOR UPDATE`) | Mapa em memória com trava por família | Walking skeleton |
| `VerificadorDeSessao` | Confere a assinatura do token do provedor pelas chaves públicas dele, o emissor e a validade; devolve `ContaAutenticada` (ContaId, e-mail, id da sessão) | Tokens de teste assinados por uma chave local | Walking skeleton |
| `Contas` | API admin do provedor: encerrar todas as sessões de uma conta; apagar a conta | Guarda as chamadas recebidas | MVP |
| `GeradorDeTokenDeConvite` | 16 bytes de `crypto.randomBytes`, em base32; o banco guarda só o SHA-256 | Sequência previsível | MVP |
| `PublicadorDeEventos` | Outbox na mesma transação, despachada em processo (sem SNS no MVP) | Guarda os eventos recebidos | MVP |
| `Auditoria` | Tabela só de inserção | Lista em memória | Walking skeleton |
| `Relogio` | Relógio do sistema, America/Sao_Paulo para exibir | Relógio fixo | Walking skeleton |

#### O guarda de autorização

O guarda é o adaptador de entrada que cumpre o RNF-I-01 para o Ninho inteiro, e por isso mora na Identidade e é registrado como guard global do NestJS.

1. Toda rota declara quem pode chamá-la com um decorator: `@Permite('administrador')`, `@Permite('responsavel', 'administrador')`, `@PermiteMembro()` (os três papéis), `@SemFamilia()` (conta autenticada sem família, só para criar a família e aceitar convite), `@ContaAutenticada()` (qualquer conta com sessão válida, só no `GET /v1/eu`) ou `@Publica()` (só as rotas de abrir o convite). Rota sem decorator é negada com 403 e quebra o teste do item 4.
2. Para toda rota que não é `@Publica()`, o guarda pede ao `VerificadorDeSessao` a conta do token e chama `QuemEOMembro(ContaId)`, que lê o membro ativo da conta no Postgres. O resultado (MembroId, papel, FamiliaId) vai para o contexto do pedido; o `familia_id` de todas as consultas do Ninho sai dali, nunca do corpo ou da URL.
3. Se não houver sessão válida, o membro estiver removido ou o papel não bastar, o guarda nega e grava `AcessoNegado` na auditoria. Quem foi removido conta como conta sem família no `GET /v1/eu` e nas rotas `@SemFamilia()`, e é negado em todas as de membro (6.1). As rotas de dados financeiros e de consumo respondem 404 ao dependente, para não revelar que existem (como já faz a Memória de gastos); as outras respondem 401 (sem sessão) ou 403 (papel).
4. Um teste no CI enumera as rotas registradas no NestJS (`DiscoveryService`) e confere que cada uma tem decorator e uma linha na matriz de autorização do módulo dono: os três papéis, o membro removido e o pedido sem sessão, cada um com o status esperado. Falta de linha quebra o build (RNF-I-01).
5. O caso de uso confere de novo o que é regra de domínio (por exemplo, "só o administrador troca papel"). O guarda é a primeira barreira, e não a única.

#### Onde cada peça mora no código

```
identidade/
  dominio/          Familia (agregado), Membro, Convite, Papel, Perfil, Cor, eventos
  aplicacao/        casos de uso (CriarFamilia, Convidar, AceitarConvite, AlterarPapel, RemoverMembro,
                    SairDaFamilia, AlterarPerfil, ApagarMembro, QuemEOMembro, ConsultarFamilia) e portas
                    (FamiliaRepositorio, VerificadorDeSessao, Contas, GeradorDeTokenDeConvite,
                    PublicadorDeEventos, Auditoria, Relogio)
  publica/          API pública do módulo: QuemEOMembro, MembrosDaFamilia, decorators @Permite e afins,
                    tipos MembroId, FamiliaId e Papel. É o único caminho que os outros módulos importam
  adaptadores/
    entrada/        controllers REST, guarda global, job diário
    saida/          repositório Postgres, verificador do token, cliente admin do provedor, token, outbox, auditoria
```

As fitness functions do RNT-20 garantem que `dominio/` não importa nada de fora, que `adaptadores/` só é importado pela composição do módulo e que os outros módulos importam só `identidade/publica/`. O provedor de login aparece só em `adaptadores/saida/` e no PWA: nenhum tipo dele chega à aplicação ou ao domínio (ACL).

## 4. Modelo de domínio

### MVP

Padrão Active Record, como no [canvas](../dominio/canvas-identidade.md#agregados-e-invariantes): a regra fica no caso de uso e o agregado marca a fronteira de consistência. Na prática, a classe `Familia` carrega membros e convites e tem os métodos que conferem as invariantes, sem mais camadas que isso.

| Bloco | Tipo | Guarda | Regras |
| --- | --- | --- | --- |
| Família | Agregado (raiz) | FamiliaId, nome, membros, convites, versão | Pelo menos um administrador ativo. Uma cor por membro ativo. Nome não vazio, até 60 caracteres. |
| Membro | Entidade | MembroId, ContaId, papel, perfil, e-mail (cópia do provedor), estado (ativo, removido), removido em, motivo (removido, saiu, apagado) | Administrador é sempre responsável (o papel tem três valores). Removido não volta a ativo: um novo convite cria outro membro. |
| Convite | Entidade | id, hash do token, papel, vence em, estado (pendente, usado, cancelado), criado por, usado por | Serve uma vez. Vencido é calculado pela data, sem estado próprio (event storming). |
| Papel | Objeto de valor | `administrador`, `responsavel`, `dependente` | |
| Perfil | Objeto de valor | nome (1 a 40 caracteres), cor | Troca inteiro. |
| Cor | Objeto de valor | uma das cores de pessoa do design system | A paleta vive no domínio como lista fechada. |

**Regra entre agregados:** "uma conta é membro de uma família só" (RF-I-01) olha para fora da Família. Ela mora no caso de uso (`CriarFamilia` e `AceitarConvite` perguntam ao repositório se a conta já é membro ativo) e é garantida no banco por um índice único parcial em `membro(conta_id)` onde o estado é ativo. Se duas abas criarem a família ao mesmo tempo, o índice recusa a segunda.

**Concorrência:** todo comando abre uma transação e trava a linha da família (`SELECT … FOR UPDATE`) antes de carregar membros e convites. Com três pessoas, a trava nunca espera de verdade, e ela fecha as corridas que importam: dois administradores rebaixando um ao outro ao mesmo tempo, e dois aparelhos aceitando o mesmo convite.

```mermaid
stateDiagram-v2
  direction LR
  state Convite {
    [*] --> Pendente: Convidar
    Pendente --> Usado: AceitarConvite
    Pendente --> Cancelado: CancelarConvite
    Pendente --> Vencido: passa de 7 dias (calculado)
    Usado --> [*]: job apaga
    Cancelado --> [*]: job apaga
    Vencido --> [*]: job apaga
  }
```

```mermaid
stateDiagram-v2
  direction LR
  state Membro {
    [*] --> Ativo: CriarFamilia ou AceitarConvite
    Ativo --> Ativo: AlterarPapel, AlterarPerfil
    Ativo --> Removido: RemoverMembro ou SairDaFamilia
    Removido --> Apagado: ApagarMembro (RNF-P-15)
    Ativo --> Apagado: ApagarMembro (RNF-P-15)
  }
```

`Apagado` é um removido sem e-mail e sem cor, com o nome trocado por "Ex-membro" (D6). O MembroId continua, para os outros módulos resolverem o id.

### Fase 2

Nada novo no domínio. As preferências de aviso são das Notificações; a tela de perfil chama a API delas.

### Eventos

| Mensagem | Tipo | Alcance | Fase |
| --- | --- | --- | --- |
| `ContaAutenticada` | Evento externo traduzido pela ACL | Não é publicado: é o retorno do `VerificadorDeSessao` | Walking skeleton |
| `FamiliaCriada`, `ConviteCriado`, `ConviteCancelado` | Evento | Interno, para auditoria e métricas | Walking skeleton (o primeiro), MVP |
| `MembroAdicionado`, `PerfilAlterado`, `MembroRemovido`, `PapelAlterado` | Evento | Público, versionado (`v1`), pela outbox; para mostrar nome e cor, nunca para autorizar | MVP; os consumidores chegam com os módulos |
| `MembroApagado` | Evento | Público, versionado; quem guardou nome em cache o troca por "Ex-membro" | MVP |
| `AcessoNegado` | Evento | Interno, gravado direto na auditoria (não passa pela outbox: o pedido foi negado e não há transação de negócio) | Walking skeleton |
| Encerrar as sessões de uma conta | Comando para o provedor de login | Pela porta `Contas`, depois do commit; se falhar, nada quebra (a consulta a cada pedido já nega) | MVP |

## 5. Dados

### Postgres, esquema `identidade`

| Tabela | Colunas principais | Índices e restrições |
| --- | --- | --- |
| `familia` | id (uuid v7), nome, criada_por (membro_id), criada_em, versao | |
| `membro` | id (uuid v7), familia_id, conta_id (id do provedor), email, papel, nome, cor, estado, removido_em, motivo, entrou_em | check papel em (`administrador`, `responsavel`, `dependente`); único parcial (conta_id) onde estado = `ativo`; único parcial (familia_id, cor) onde estado = `ativo`; índice (conta_id, estado) para o `QuemEOMembro` |
| `convite` | id, familia_id, token_hash (bytea), papel, vence_em (timestamptz), estado, criado_por, criado_em, usado_por, usado_em | único (token_hash); check papel em (`responsavel`, `dependente`, `administrador`) |
| `historico_membro` | id, familia_id, membro_id, acao (entrou, papel, removido, saiu, apagado), de, para, por, em | só inserção; índice (familia_id, em) |
| `acesso_negado` | id, em, familia_id (pode ser nulo), membro_id (pode ser nulo), papel, rota (o padrão, sem ids), motivo (sem_sessao, removido, papel) | só inserção; índice (em) |

A outbox é a mesma tabela compartilhada que a Memória de gastos já desenha (`outbox`, seção 5 do design doc dela). Conta, e-mail de login e sessões ficam no provedor; a coluna `membro.email` é uma cópia, atualizada a cada `ContaAutenticada`, para o administrador ver o e-mail sem chamar o provedor.

O convite guarda só o hash do token: quem lê o banco ou um backup não consegue montar um link válido. O administrador vê o link uma vez, ao criar; se perder, cancela e cria outro (o protótipo já mostra o botão de copiar na hora).

**Retenção e exclusão**

| Dado | Prazo | Como |
| --- | --- | --- |
| Família | Enquanto a família usar o Ninho | Apagar a família (RNF-P-15) apaga todas as linhas com o `familia_id` e as contas no provedor |
| Membro ativo ou removido | Enquanto a família existir | Removido continua, para o nome aparecer no que ele criou (RF-I-04) |
| Membro apagado a pedido (RNF-P-15) | Linha continua sem dado pessoal | Nome vira "Ex-membro", e-mail e cor vazios, conta apagada no provedor (D6) |
| Convite usado, cancelado ou vencido | Apagado pelo job diário | PRD, dados e privacidade |
| Conta autenticada sem família | 7 dias | O job diário apaga no provedor (D5) |
| `historico_membro` e `acesso_negado` | 12 meses (decisão do mantenedor, 23/12/2026) | Job diário |

Exportação (RNF-P-14): família, membros (com e-mail) e histórico entram no JSON e no CSV do administrador.

## 6. Fluxos

### 6.1 Entrar e recuperar o acesso (RF-I-05)

```mermaid
sequenceDiagram
  participant P as PWA
  participant L as Provedor de login
  participant E as Caixa de e-mail
  participant A as API (identidade)
  participant DB as Postgres
  P->>L: pede link e código para o e-mail informado
  L->>E: e-mail com o link mágico e o código de 6 dígitos
  alt a pessoa digita o código no PWA
    P->>L: troca e-mail + código por sessão
  else a pessoa toca no link
    E->>P: abre o PWA (ou o navegador) na rota de retorno
    P->>L: troca o código do link por sessão
  end
  L-->>P: token de acesso (1 h) e token de renovação
  P->>A: GET /v1/eu (token)
  A->>A: VerificadorDeSessao confere assinatura e validade
  A->>DB: QuemEOMembro(conta)
  alt é membro ativo
    A-->>P: membro, papel, família → tela Hoje
  else sem família, ou removido dela
    A-->>P: 200 com "sem família" → tela Criar família (ou volta ao convite aberto)
  end
```

- **Link e código no mesmo e-mail (D3, decidido em 10/12):** no Android, tocar no link dentro do app de e-mail costuma abrir um navegador interno, e a sessão fica lá, fora do PWA instalado. O código resolve: a pessoa digita no PWA que já está aberto. O link continua valendo para quem abre o e-mail no computador.
- **Sessão (RNF-I-02):** o PWA renova o token de acesso sozinho com o de renovação. A sessão dura até a pessoa sair do aparelho ou ser removida, o que cumpre "pelo menos 30 dias" (D1).
- **Link ou código vencido ou já usado:** o provedor recusa, e o PWA mostra "Este link já foi usado ou venceu" com o botão de pedir outro (critério de aceite do RF-I-05).
- **Quem foi removido entra como conta sem família** (decidido pelo mantenedor em 29/12/2026): o `GET /v1/eu` responde 200 com "sem família", sem revelar nada da família antiga, e a pessoa pode aceitar um convite novo, que cria outro membro. As rotas de membro continuam negadas (6.4), e a conta sem família é apagada em 7 dias, como as outras (D5).
- **Recuperar o acesso** é o mesmo fluxo: não existe senha para esquecer.
- **Sem internet:** a tela Entrar avisa que precisa de conexão; quem já está entrado continua usando o que funciona offline (RNF-P-04).

### 6.2 Criar a família (RF-I-01)

1. A tela Criar família só aparece para conta sem família.
2. `POST /v1/familia { nome, seuNome }` com `@SemFamilia()`: a tela pede o nome da família e o da pessoa, porque todo Perfil tem nome (decidido pelo mantenedor em 29/12/2026). O caso de uso confere se a criação de família está aberta nesta instalação (D5), se a conta já é membro ativo (se for, 409 com a família dela) e se os dois nomes são válidos: família de 1 a 60 caracteres, pessoa de 1 a 40 (422 apontando o campo).
3. Na mesma transação: cria a família, o membro com papel `administrador`, o nome informado e a primeira cor livre, grava `FamiliaCriada` e o histórico.
4. O índice único parcial em `membro(conta_id)` fecha a corrida de dois toques seguidos.

### 6.3 Convidar e aceitar (RF-I-02, RNF-I-04)

```mermaid
sequenceDiagram
  participant AD as PWA do administrador
  participant A as API (identidade)
  participant DB as Postgres
  participant C as PWA da pessoa convidada
  participant L as Provedor de login
  AD->>A: POST /v1/convites { papel }
  A->>DB: trava a família, cria convite (hash do token, vence em 7 dias)
  A-->>AD: link /c/{token}, mostrado uma vez
  AD-->>C: manda o link por onde quiser
  C->>A: GET /v1/convites/{token} (rota pública)
  alt pendente e no prazo
    A-->>C: nome da família e papel
  else usado, cancelado, vencido ou inexistente
    A-->>C: 404 com a mesma mensagem para todos os casos
  end
  C->>L: entra pelo e-mail (6.1), voltando para /c/{token}
  C->>A: POST /v1/convites/{token}/aceitar (token do provedor, @SemFamilia)
  A->>DB: trava a família, confere o convite de novo
  A->>DB: membro ativo com o papel, convite usado, MembroAdicionado na outbox
  A-->>C: membro e papel → tela Hoje
```

- **Não revelar a família (RNF-I-04):** o 404 do convite inválido tem o mesmo corpo e o mesmo tempo de resposta para "não existe", "venceu", "usado" e "cancelado". O nome da família só aparece para um convite válido.
- **Token:** 128 bits aleatórios em base32 (como `7KQ2-M9XA-…` no protótipo, com mais caracteres), comparados pelo hash. Rate limit simples por IP na rota pública (10 por minuto, em memória no MVP).
- **Conta que já é membro abre um convite (ponto quente 3):** recusa com "Você já faz parte de uma família" e o convite continua pendente.
- **Link repassado (ponto quente 2, risco aceito):** quem abrir primeiro entra com o papel do convite. O administrador vê na tela Família quem entrou, e o histórico guarda quem usou o convite.

### 6.4 Cada pedido a qualquer módulo (RNF-I-01, RNF-I-03)

```mermaid
sequenceDiagram
  participant P as PWA
  participant G as Guarda (identidade)
  participant Q as QuemEOMembro
  participant DB as Postgres
  participant M as Controller do módulo
  P->>G: pedido com o token do provedor
  G->>G: assinatura e validade (chaves públicas em cache)
  alt token inválido ou ausente
    G->>DB: AcessoNegado (sem_sessao)
    G-->>P: 401
  else token válido
    G->>Q: ContaId
    Q->>DB: membro ativo da conta (índice conta_id, estado)
    alt removido ou sem membro
      G->>DB: AcessoNegado (removido)
      G-->>P: 401, e o PWA consulta o GET /v1/eu (6.1)
    else papel não basta
      G->>DB: AcessoNegado (papel)
      G-->>P: 403, ou 404 nas rotas financeiras para o dependente
    else permitido
      G->>M: pedido com MembroId, papel e FamiliaId
    end
  end
```

Uma consulta por índice a cada pedido custa pouco para a família (seção 12) e é o que faz a remoção e a troca de papel valerem no próximo pedido, sem esperar o token de 1 hora vencer.

### 6.5 Trocar papel, remover e sair (RF-I-03, RF-I-04)

1. `PATCH /v1/membros/{id}/papel` e `DELETE /v1/membros/{id}` (administrador), `POST /v1/eu/sair` (qualquer membro).
2. O caso de uso trava a família e confere: o alvo é da mesma família; a família continua com pelo menos um administrador ativo; "tornar administrador" só vale para responsável (recusa com 422 e a mensagem do protótipo).
3. Grava a mudança, o histórico e o evento público na mesma transação.
4. Depois do commit, na remoção e na saída, chama `Contas.encerrarSessoes(conta)`. Se o provedor falhar, registra e segue: o RNF-I-03 já está garantido pelo 6.4.
5. Remover o próprio membro pela rota do administrador é recusado: o caminho é "sair".

### 6.6 Perfil (RF-I-06)

`PATCH /v1/perfil { nome, cor }` só mexe no membro do próprio pedido; não existe rota para mudar o perfil de outro, nem para o administrador. A cor de outro membro ativo é recusada com 409, e o `GET /v1/familia` devolve as cores em uso para a tela mostrá-las desativadas.

### 6.7 Apagar um membro a pedido (RNF-P-15)

O administrador pede, ou o próprio membro pede pelo perfil. O caso de uso `ApagarMembro` marca o membro como apagado, troca o nome por "Ex-membro", limpa e-mail e cor, publica `MembroApagado` e, depois do commit, apaga a conta no provedor. Os outros módulos guardam só o MembroId e passam a mostrar "Ex-membro" (D6). O único administrador não pode ser apagado enquanto houver outros membros.

## 7. API

Convenções: tudo sob `/v1`, JSON, contrato em OpenAPI no repositório e testado entre o PWA e a API (RNT-20). Autenticação pelo cabeçalho `Authorization: Bearer <token do provedor>`, sem cookie, então não há CSRF a tratar. A permissão é conferida no guarda (seção 3) e de novo no caso de uso. Erros em `application/problem+json`, sem e-mail nem nome na mensagem (RNT-15). Toda rota entra na matriz de autorização do teste do RNF-I-01.

| Método e rota | Quem | Faz | Requisito |
| --- | --- | --- | --- |
| `GET /v1/eu` | Conta autenticada, inclusive a de quem foi removido | Membro, papel e família, ou "sem família" | RF-I-05 |
| `POST /v1/familia` | Conta sem família | Cria a família | RF-I-01 |
| `GET /v1/familia` | Membro | Nome, membros ativos (nome, cor, papel; e-mail só para o administrador e para o próprio), convites pendentes para o administrador | RF-I-02, RF-I-06 |
| `POST /v1/convites` | Administrador | Cria o convite e devolve o link uma vez | RF-I-02 |
| `DELETE /v1/convites/{id}` | Administrador | Cancela | RF-I-02 |
| `GET /v1/convites/{token}` | Pública | Família e papel de um convite válido; 404 único para o resto | RF-I-02, RNF-I-04 |
| `POST /v1/convites/{token}/aceitar` | Conta sem família | Entra na família com o papel | RF-I-02 |
| `PATCH /v1/membros/{id}/papel` | Administrador | Troca o papel | RF-I-03 |
| `DELETE /v1/membros/{id}` | Administrador | Remove | RF-I-04, RNF-I-03 |
| `POST /v1/eu/sair` | Membro | Sai da família | RF-I-04 |
| `PATCH /v1/perfil` | Membro | Nome e cor do próprio perfil | RF-I-06 |
| `POST /v1/membros/{id}/apagar` | Administrador, ou o próprio membro | Apagamento a pedido | RNF-P-15 |

API pública em processo, para os outros módulos (`identidade/publica/`):

| Função | Devolve | Uso |
| --- | --- | --- |
| `quemEOMembro(contaId)` | MembroId, papel, FamiliaId, ou negado | Usada pelo guarda; os módulos recebem o resultado no contexto do pedido |
| `membrosDaFamilia(familiaId)` | MembroId, nome, cor e estado de todos, inclusive removidos e apagados | Mostrar "quem gastou", "quem fez" e a cor na Agenda |

## 8. Decisões e alternativas

As decisões marcadas com ADR são registradas antes da etapa em que entram. A recomendação é um ponto de partida, não a decisão.

### D1. Provedor de login (decidido, ADR 0008)

| Opção | Prós | Contras |
| --- | --- | --- |
| **Supabase Auth** | Já está nas três pilhas (nuvem, local e casa, ADR 0005 e 0006), sem ambiente novo; link mágico e código prontos; grátis até 50 mil usuários ativos; sessão sem vencimento no plano gratuito (atende o RNF-I-02); API admin para encerrar sessões e apagar conta | Prende a conta ao Supabase (a ACL limita o estrago); vencimento e inatividade da sessão só no plano pago; o token de acesso continua válido até 1 h depois da remoção, o que a consulta a cada pedido resolve |
| Biblioteca de autenticação dentro do monólito (como Better Auth), com sessões no Postgres | Tudo no Ninho e no mesmo banco; revogação imediata pela própria tabela de sessões | Mais código e mais superfície de segurança num módulo generic; envio de e-mail e limites por conta nossa |
| Serviço de identidade dedicado (Auth0, Clerk) | Painel, ataques e limites resolvidos | Mais um ambiente, mais um segredo; plano gratuito com marca e regras que mudam; contra a regra de usar o que já existe |
| Login próprio, escrito do zero | Aprendizado | Contra o mapa estratégico (generic: comprar pronto) |

**Decisão ([ADR 0008](../adr/0008-login-com-supabase-auth-atras-da-acl.md), aceito em 24/12/2026):** Supabase Auth, atrás da ACL (`VerificadorDeSessao` e `Contas`). Mudaria se o critério de parada do PRD disparar por causa do método, ou se o plano gratuito tirar o link mágico.

### D2. Envio do e-mail do login (decidido, ADR 0008)

O SMTP padrão do Supabase só entrega para membros do time do projeto e a 2 e-mails por hora, então é preciso um SMTP próprio, também no perfil casa, onde a CLI local manda tudo para a caixa de teste.

| Opção | Prós | Contras |
| --- | --- | --- |
| **Conta Gmail dedicada ao Ninho, com senha de app, como SMTP do provedor** | Grátis, sem domínio; boa entrega para as contas da família; cerca de 500 envios por dia, sobra para 3 pessoas | Uma senha de longa duração a guardar como segredo; não serve para os avisos das Notificações em escala |
| Resend ou Brevo com domínio próprio | O provedor de e-mail que o PRD já previa para as Notificações (pergunta 4); entrega profissional | Exige comprar um domínio (o Resend sem domínio só envia para o dono da conta; o Brevo troca remetente @gmail por um endereço dele e avisa que vai para spam); custo pequeno, mas novo |
| Brevo sem domínio | Grátis | Remetente trocado, risco de spam no primeiro e-mail que a família recebe |

**Decisão ([ADR 0008](../adr/0008-login-com-supabase-auth-atras-da-acl.md), aceito em 24/12/2026):** Gmail dedicado agora, com a troca para o provedor das Notificações quando elas chegarem (etapa 5), que é só configuração do provedor de login.

### D3. Link mágico e código no mesmo e-mail (decidido; refina o RF-I-05)

| Opção | Prós | Contras |
| --- | --- | --- |
| **E-mail com o link e o código de 6 dígitos; o PWA aceita os dois** | Funciona quando o link abre fora do PWA instalado (navegador interno do app de e-mail no Android); sem custo, o provedor manda os dois no mesmo modelo | Um campo a mais na tela Entrar; o RF-I-05 passa a dizer "link ou código" |
| Só o link mágico | É o que o PRD diz hoje | No Android, a sessão pode ficar no navegador interno e a pessoa "entra" mas o PWA continua pedindo login; ameaça o critério de parada |
| Só o código | Uma tela só, previsível | Pior no computador, onde o link é mais rápido |

**Decisão (mantenedor, 10/12/2026):** link e código no mesmo e-mail; o PWA aceita os dois, e o RF-I-05 passa a dizer "link mágico ou código". O evento `login_concluido` mede qual dos dois a família usa.

### D4. O dependente no perfil casa (decidido, ADR 0013)

O [ADR 0006](../adr/0006-mvp-roda-no-pc-de-casa-antes-da-nuvem.md) põe só os responsáveis no Tailscale, porque a Memória de gastos não tem tela para o dependente. A Identidade e família também começa no PC de casa ([processos.md](../processos.md), escopo de fundação), e a métrica do PRD pede as 3 pessoas com conta antes de a Memória de gastos entrar.

| Opção | Prós | Contras |
| --- | --- | --- |
| **O dependente entra no Tailscale também** | Cumpre a métrica e testa cedo o risco "o dependente entra sozinho" (critério de parada); o plano Personal aceita 6 pessoas | Mais um aparelho com o Tailscale; um ADR curto que substitui a regra de usuários do 0006 |
| O dependente só entra quando o Ninho for para a nuvem | Nada muda na casa | A métrica e o critério de parada do PRD passam a valer só para os responsáveis até a nuvem; o risco de usabilidade fica para depois |

**Decisão (mantenedor, 23/12/2026):** o dependente entra no Tailscale. O [ADR 0013](../adr/0013-dependente-entra-no-tailscale-da-casa.md) registra a decisão e substitui a regra de usuários do ADR 0006 (que continua aceito no resto).

### D5. Quem pode criar uma família (decidido)

O Ninho atende uma família, mas o modelo é multi-família (`familia_id` em tudo, exercício de capacidade do RNT-17). Na nuvem, qualquer pessoa que achar o endereço consegue criar uma conta no provedor e, sem regra, criar outra família.

| Opção | Prós | Contras |
| --- | --- | --- |
| **Criação de família fechada por configuração: aberta só enquanto a instalação não tem família** (`CRIACAO_DE_FAMILIA=primeira`), e o job apaga contas sem família depois de 7 dias | Ninguém de fora cria família; o código continua multi-família; o teste de carga liga a criação aberta no ambiente local | Uma regra a mais no `CriarFamilia` e um critério de aceite novo no RF-I-01 |
| Aberta para qualquer conta, como o RF-I-01 está escrito | Nada a fazer | Estranhos criam famílias e contas na nossa cota gratuita; nenhum dado da família vaza (isolamento por `familia_id`), mas é lixo e superfície |
| Lista de e-mails permitidos para criar conta no provedor | Barra antes de criar a conta | Lista a manter; o convidado precisaria estar na lista antes do convite, contra o "manda o link por onde quiser" |

**Decisão (mantenedor, 23/12/2026):** fechada por configuração, aberta só para a primeira família; contas sem família apagadas em 7 dias. O RF-I-01 ganha o critério de aceite correspondente. Mudaria se o Ninho passar a atender outras famílias.

### D6. Apagamento a pedido e "com o nome dele" (decidido; ponto quente 1 do event storming)

| Opção | Prós | Contras |
| --- | --- | --- |
| **O nome vira "Ex-membro"; e-mail, cor e conta são apagados; o que ele criou continua** | Cumpre o RNF-P-15 sem quebrar o RF-I-04 nos outros módulos, que guardam só o id | Some quem fez cada coisa |
| Apagar também tudo o que ele criou nos outros módulos | Apagamento completo | Gastos e tarefas da família somem; cada módulo precisa de um caminho de apagamento |
| Manter a inicial do nome | Algum rastro de quem fez | Com três pessoas, a inicial identifica a pessoa: não é apagar |

**Decisão (mantenedor, 23/12/2026):** o nome vira "Ex-membro"; e-mail, cor e conta são apagados; o que ele criou continua nos outros módulos. Mudaria se o dependente pedir o apagamento de tarefas ou fotos dele (aí o módulo dono decide).

### D7. Onde declarar a permissão de cada rota (sem ADR; padrão do projeto)

| Opção | Prós | Contras |
| --- | --- | --- |
| **Decorator obrigatório em cada rota, guarda global que nega por padrão e teste que enumera as rotas** | A permissão fica ao lado da rota, onde o agente que escreve o card a vê; o teste pega a rota esquecida | A matriz de testes de cada módulo cresce com as rotas |
| Arquivo central de política (rota → papéis) | Visão de tudo num lugar | Fica longe do código; dois lugares para mudar a cada rota nova |
| Biblioteca de autorização (CASL) | Regras por atributo | Exagero para três papéis |

**Recomendação:** decorator e teste. É o que a seção 3 descreve.

### Já decidido, sem alternativa aberta

- Login por link mágico no e-mail (09/12, pergunta 7 do PRD geral e RF-I-05).
- O provedor de login é um sistema externo, atrás de uma ACL da Identidade (10/12, mapa de contextos).
- O papel é consultado na Identidade a cada pedido; os eventos públicos não servem para autorizar (10/12, event storming).
- Um agregado, a Família, com membros e convites dentro; aceitar o convite e criar o membro numa transação (10/12, event storming).
- Membro removido continua como removido (10/12, event storming).
- Monólito NestJS, hexagonal, Postgres (RNT-01 a 03, ADR 0002).
- Ordem de cada card pelo ADR 0007; o walking skeleton passa pelos quatro passos de uma vez.
- A fronteira entre módulos (chamada em processo à API pública) segue o [ADR 0011](../adr/0011-fronteira-entre-modulos.md), o mesmo da Memória de gastos.
- Acesso a dados com o Prisma ([ADR 0010](../adr/0010-acesso-a-dados-com-prisma.md)) e front em React com Vite ([ADR 0009](../adr/0009-front-pwa-em-react-com-vite.md)).

### Cada requisito não funcional e onde ele é atendido

| Requisito | Como o desenho atende | Decisão ou ADR |
| --- | --- | --- |
| RNF-I-01 Papel aplicado no servidor | Guarda global que nega por padrão, decorator em cada rota, matriz de testes que o CI exige (seção 3) | D7, neste doc |
| RNF-I-02 Sessão de 30 dias no celular | Sessão do provedor renovada pelo PWA; sem vencimento no plano gratuito | D1, ADR 0008 |
| RNF-I-03 Remoção imediata | `QuemEOMembro` a cada pedido (6.4); sessões encerradas no provedor como reforço | Já decidido (event storming, 10/12) |
| RNF-I-04 Convite seguro | 128 bits, só o hash no banco, serve uma vez, 7 dias, 404 único, rate limit (6.3) | Neste doc |
| RNF-P-04 Uso sem internet | Login precisa de conexão; quem está entrado segue offline no que os módulos permitem | PRD, fora de escopo |
| RNF-P-06 Resposta da API | Uma consulta por índice por pedido; meta de 20 ms no guarda (seção 11) | Neste doc |
| RNF-P-08 Privacidade | E-mail só para o próprio e o administrador; `familia_id` só do `QuemEOMembro`; criação de família fechada | D5 |
| RNF-P-09 Segurança | Token do provedor validado no backend, segredos fora do código, HTTPS (seção 10) | D1, ADR 0008 |
| RNF-P-10 Backup | O esquema `identidade` e o de autenticação do provedor entram no dump (ADR 0004). Na casa, o backup chega antes do primeiro gasto real; até lá, contas e família se refazem à mão | ADR 0004, [ADR 0015](../adr/0015-backup-da-casa-espera-a-memoria-de-gastos.md) |
| RNF-P-11 Custo | Nenhuma peça paga: provedor no plano gratuito, SMTP do Gmail dedicado | D1 e D2, ADR 0008 |
| RNF-P-12 Idioma, fuso e moeda | Datas do convite exibidas em America/Sao_Paulo; textos em português | Neste doc |
| RNF-P-13 Usabilidade | Convidar em 3 toques (Família, Convidar, Copiar); código de 6 dígitos no lugar do link quando ele abre fora do PWA | D3 |
| RNF-P-14 Exportar | Família, membros e histórico no JSON e CSV (seção 5) | Neste doc |
| RNF-P-15 Apagar | `ApagarMembro` com "Ex-membro" (6.7) | D6 |
| RNT-15 Logs mascarados | Só ids nos logs e traces; sem e-mail nem nome | Neste doc |
| RNT-19 Feature flag | Flag `identidade-e-familia` (seção 14) | Neste doc |
| RNT-20 Fitness functions | Outros módulos importam só `identidade/publica/`; domínio sem framework | Neste doc |
| Perfil casa com o dependente | Dependente no Tailscale | D4, ADR 0013 |

## 9. Versão completa e versão simplificada

O módulo já é a versão simples: nenhuma peça entra por escolha de estudo. Fila, cache e banco de documentos não aparecem.

| Peça | Completa | Simplificada | Muda só o adaptador? |
| --- | --- | --- | --- |
| Eventos públicos | Outbox despachada em processo; SNS quando algum consumidor for de outro processo | A mesma | Sim (porta `PublicadorDeEventos`) |
| `QuemEOMembro` | Consulta ao Postgres a cada pedido | A mesma; cache só se a escala pedir (seção 12) | Sim |
| Provedor de login | Supabase Auth (D1) | Não há versão mais simples que não seja escrever login | Sim (portas `VerificadorDeSessao` e `Contas`) |

## 10. Segurança e privacidade

| Ameaça | Controle |
| --- | --- |
| Dependente chamando rota de administrador ou financeira pela API | Guarda que nega por padrão, papel conferido de novo no caso de uso, matriz de testes por rota no CI (RNF-I-01); 404 nas rotas financeiras |
| Membro removido com sessão aberta | `QuemEOMembro` a cada pedido (RNF-I-03); sessões encerradas no provedor como reforço |
| Acesso a dados de outra família | `familia_id` vem só do `QuemEOMembro`, nunca do pedido; teste de autorização com uma segunda família no ambiente de teste |
| Adivinhar ou enumerar convites | 128 bits aleatórios, hash no banco, 404 único, rate limit por IP na rota pública (RNF-I-04) |
| Link de convite repassado | Serve uma vez, vence em 7 dias, o administrador vê quem entrou e pode remover (risco aceito pelo PRD) |
| Roubo do token no aparelho (XSS) | Política de segurança de conteúdo restrita no PWA, sem HTML vindo do usuário; token de acesso de 1 h; remoção imediata |
| Bombardeio de e-mails de login | Limite de envio por e-mail e por IP do próprio provedor; o Ninho não tem rota que dispare e-mail |
| Chave de serviço do provedor vazada | Só no backend, como segredo do ambiente; nunca no PWA nem no repositório; varredura de segredos no GitHub |
| Segredos padrão da CLI do Supabase, que são públicos, na pilha da casa | Chave de assinatura, segredo do JWT e chaves da API próprios, criados no PC e fora do Git; o `scripts/casa-status` acusa se a chave de assinatura não for a da casa |
| Senha do Postgres da casa, que também é a padrão da CLI, usada por outro processo ou usuário do PC, como uma dependência maliciosa no ambiente de desenvolvimento | **Risco aceito até antes das primeiras contas reais, no #128** (revisão do #121): a CLI não deixa trocar a senha, a porta só abre no próprio PC e o PWA fica fora da rede do banco. Até lá, no [#161](https://github.com/luisgutobh-dev/ninho/issues/161), o monólito ganha um papel próprio, com senha criada no PC e acesso só aos esquemas dele, e a senha da conta `postgres` é reavaliada |
| Cadastro com senha no e-mail de outra pessoa, para entrar na conta dela depois | Na casa, o Auth exige confirmar o e-mail e um hook recusa toda senha (`identidade.recusar_senha`): só entram o link e o código (D3). O `scripts/casa-status` acusa se o Auth no ar não estiver assim |
| Segredos da casa lidos no PC | Ficam em `~/.config/ninho-casa`, legíveis só pelo dono. Quem está no grupo `docker` equivale a administrador do PC e lê tudo: só o mantenedor fica nele |
| Portas da casa abertas na rede de casa ou no Tailscale | Rede Docker presa a `127.0.0.1`, e o `scripts/casa-status` acusa porta aberta para fora do PC. O card #122 publica do Supabase só `/auth/v1`, nunca a porta 15321 inteira |
| Senha de app do SMTP vazada (D2) | Segredo do provedor de login, fora do repositório; conta Gmail dedicada, revogável |
| Estranho criando família | Criação fechada por configuração (D5); contas sem família apagadas em 7 dias |
| E-mail ou nome em log | Logs só com MembroId e FamiliaId (RNT-15); `acesso_negado` guarda o padrão da rota, sem ids de recurso |
| Repositório público com dado real | Exemplos com Responsável A, Responsável B e Dependente; e-mails de teste em domínio reservado (`exemplo.test`) |

O modelo de ameaças completo entra em `docs/seguranca/modelo-de-ameacas.md`, como prevê o processo; a Identidade é a primeira seção dele.

## 11. Observabilidade

- **Traces (OpenTelemetry):** o guarda abre um span com o resultado (permitido, negado e o motivo) e o papel, sem e-mail nem nome; cada caso de uso é um span filho.
- **SLIs:** p95 do guarda (meta: menos de 20 ms, para caber no RNF-P-06); pedidos negados por motivo; taxa de convites aceitos; falhas ao encerrar sessões no provedor; erros do provedor de login vistos pelo PWA.
- **Alertas:** nenhum administrador ativo numa família (não deveria acontecer: é bug); falha do provedor de login no PWA por mais de 15 min; acesso negado por papel de um membro ativo mais de 10 vezes em 1 h (tela mostrando o que o papel não pode, ou tentativa).
- **Eventos de produto (PostHog, desligado na casa):** `familia_criada`, `convite_criado` (papel), `convite_aceito` (horas desde o convite), `login_concluido` (link ou código, para ver qual dos dois a família usa), `membro_removido`, `perfil_alterado`. Medem a métrica "3 pessoas com conta" e o critério de parada.
- **Métrica de proteção do PRD:** o relatório mensal de `acesso_negado` por papel e rota, revisado no fechamento do mês.

## 12. Capacidade

**Hoje:** 3 pessoas, uma família. Algumas centenas de pedidos por dia, cada um com uma consulta por índice no `QuemEOMembro`. Uns poucos e-mails de login por mês. Nada disso pesa em nenhum plano gratuito.

**10 mil famílias (exercício do RNT-17, estimativa):**

| Grandeza | Conta | Resultado (estimativa) |
| --- | --- | --- |
| Contas | 10 mil × 3,5 pessoas | 35 mil, abaixo dos 50 mil ativos por mês do plano gratuito do Supabase Auth |
| Pedidos à API | 35 mil × 200 por dia | 7 milhões por dia, cerca de 80 por segundo em média e 800 no pico (10×) |
| `QuemEOMembro` | Uma consulta por pedido | 800 consultas por segundo no pico: a consulta mais frequente do Ninho |
| E-mails de login | 35 mil pessoas × 1 a cada 30 dias, mais as que trocam de aparelho | Cerca de 1.500 por dia: passa do limite do Gmail (D2) |
| Linhas | 35 mil membros, convites apagados | Poucos MB |

Conclusão: a escala pressiona primeiro o envio de e-mail (troca para o provedor das Notificações, com domínio) e depois o `QuemEOMembro`. O próximo passo dele seria um cache de poucos segundos por conta, invalidado pelos eventos `PapelAlterado` e `MembroRemovido`, aceitando que a remoção valha em segundos em vez de no próximo pedido. Isso muda o RNF-I-03 e pediria ADR.

## 13. Testes

- **Domínio:** a maior parte. Família sem administrador (rebaixar e remover o único, sair sendo o único), dependente administrador, cor repetida, convite usado, cancelado e vencido (com relógio fixo, inclusive vencendo às 23h59 no fuso de São Paulo), conta que já é membro aceitando convite, perfil de outro membro.
- **Casos de uso com adaptadores em memória (ADR 0007):** cada critério de aceite dos RF-I-01 a 06 vira um teste de aplicação. Cada porta tem a suíte de contrato que roda contra o adaptador em memória e contra o real.
- **Autorização (RNF-I-01):** o teste que enumera as rotas e exige a matriz de três papéis, removido e sem sessão; roda no CI de todos os módulos. As rotas com id de membro ou de convite têm mais uma linha: o administrador de uma segunda família é negado (seção 10).
- **Integração com containers reais:** Postgres e Auth da CLI do Supabase (ADR 0005): índice único parcial da conta e da cor, trava da família com dois aceites simultâneos do mesmo convite, verificação de um token real do Auth local, encerramento de sessões pela API admin.
- **Contrato:** OpenAPI entre PWA e API; esquema `v1` dos eventos públicos.
- **E2E (poucos):** entrar pelo código, criar a família e ver Hoje (walking skeleton); convidar e aceitar em dois navegadores; remover e ver o próximo pedido do removido negado.
- **Falha:** provedor de login fora do ar (quem já tem sessão continua até o token de acesso vencer e não renova; o PWA avisa); provedor falhando ao encerrar sessões na remoção (o próximo pedido ainda é negado).
- **Mutação:** não se aplica. A Identidade é generic no [mapa estratégico](../ddd/mapa-estrategico.md#subdomínios), e a mutação vale só para os cores.

| Teste opcional | Neste módulo | Motivo |
| --- | --- | --- |
| Propriedades | Não | As regras são poucas e com casos contáveis (último administrador, cor repetida, estados do convite); os exemplos do domínio já cobrem todos |
| Acessibilidade nos E2E | Sim | Login, convite e Família são as telas por onde os três membros entram, inclusive o Dependente; a varredura aproveita os E2E acima |

## 14. Plano de entrega

Stories na ordem, cada uma atrás da feature flag `identidade-e-familia` (RNT-19), seguindo o [ADR 0007](../adr/0007-ordem-de-desenvolvimento-de-cada-card.md). Cada PR revisável em 20 a 30 minutos.

1. **Walking skeleton:** entrar por link ou código, `GET /v1/eu`, criar a família, tela Hoje vazia; guarda global com `@Permite` e o teste de matriz no CI; uma rota de cada tipo protegida (RF-I-01, RF-I-05, RNF-I-01, RNF-I-02). Faz parte do escopo de fundação (passo 9 do processo).
2. Tela Família: membros, papéis e cores (RF-I-02 e RF-I-06, só leitura).
3. Convidar, cancelar e aceitar, com a rota pública e o 404 único (RF-I-02, RNF-I-04).
4. Trocar papel (RF-I-03).
5. Remover e sair, com o encerramento das sessões no provedor (RF-I-04, RNF-I-03).
6. Perfil: nome e cor (RF-I-06).
7. Apagar membro a pedido e job diário de limpeza (RNF-P-15, D6).
8. Liberação: o administrador cria a família e convida o outro responsável e o dependente; acompanhar o primeiro login do dependente (risco de usabilidade do PRD) e medir a métrica das 3 contas.

Fase 2, com as Notificações: a tela de perfil mostra as preferências de aviso (RF-I-06), chamando a API delas.

## 15. Perguntas em aberto

1. ~~Provedor de login e envio do e-mail (D1 e D2).~~ Decidido em 24/12: ADR 0008, Supabase Auth com o SMTP de uma conta Gmail dedicada.
2. O perfil casa expõe o Auth da CLI do Supabase pelo Tailscale para o PWA, como faz com o Storage. Confirmado no [spike S1](https://github.com/luisgutobh-dev/ninho/issues/111#issuecomment-8200706525) (29/12/2026), numa pilha descartável: o link mágico volta para o endereço `*.ts.net`. Falta configurar a URL de retorno na pilha `ninho-casa` (card 4.2).
3. ~~Prazo da auditoria (`historico_membro` e `acesso_negado`).~~ Decidido em 23/12: 12 meses.
4. O protótipo `Familia` mostra o convite como `ninho.app/c/7KQ2-M9XA`, com 8 caracteres. Com 128 bits, o link fica maior (26 caracteres em base32). O protótipo é só ilustração; ajustar quando a tela for feita.
5. ~~Os testes opcionais do módulo: propriedades e acessibilidade entram?~~ Decidido em 28/12: acessibilidade sim, propriedades não (seção 13).
