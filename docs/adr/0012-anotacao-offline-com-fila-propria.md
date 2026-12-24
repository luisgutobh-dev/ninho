# 12. A anotação offline usa uma fila própria no aparelho, com PUT idempotente e versão por anotação

Data: 24/12/2026

## Status

Aceita em 24/12/2026 (issue #74)

## Contexto

A anotação precisa ser salva sem internet e chegar ao servidor depois, sem perda nem duplicação (RNF-G-01, RNF-G-06, RNF-P-04). É a decisão D2 do [design doc da Memória de gastos](../design/memoria-de-gastos-design-doc.md#d2-offline-e-sincronização-da-anotação-adr-do-conflito-offline-antes-da-etapa-3) e a parte da Memória de gastos do RNT-10 do [PRD geral](../prd.md). O [pitch do ciclo 1](../ciclos/memoria-de-gastos-ciclo-1.md) põe isso no escopo 2 e pede este ADR antes dele.

Forças em jogo:

- **O PC de casa nem sempre está ligado** ([ADR 0006](0006-mvp-roda-no-pc-de-casa-antes-da-nuvem.md)): sem offline, PC desligado é anotação que não se faz. É o motivo de o corte B ter sido escolhido no pitch.
- **Front** ([ADR 0009](0009-front-pwa-em-react-com-vite.md), proposta): PWA com service worker próprio (`injectManifest`), que já prevê a fila de envio e o Background Sync com a forma decidida aqui.
- **Navegador** (fato, decidido em 30/11, pergunta 5 do design doc): a família usa só o Chrome, no celular e no computador. O Background Sync existe no Chrome, mas o navegador decide quando ele roda.
- **Quem edita** (fato, design doc 6.1): quase sempre só quem comprou mexe na anotação. Conflito entre duas pessoas na mesma anotação é raro; duas pessoas anotarem a mesma compra é outro caso, tratado pelo aviso de parecida (RF-G-15).
- **Mês fechado** (RF-G-01, RF-G-04): uma anotação feita offline pode chegar depois do fechamento e ser recusada; ela não pode se perder.
- **Identidade** (PRD do módulo, dependências): sem sessão válida nada é gravado no servidor, e a anotação espera no aparelho.
- **Capacidade:** 15 h por semana, num ciclo de 3 semanas (pitch); a peça precisa caber em uns 3 cards.

## Alternativas consideradas

| Opção | Prós | Contras |
| --- | --- | --- |
| **Fila própria no IndexedDB (Dexie), PUT idempotente com o id gerado no aparelho, Background Sync com envio ao abrir o app como reserva, e versão por anotação** | Pouco código; idempotência explícita e testável; não acopla o banco a um serviço de sincronia; exercita o problema que o RNT-10 quer estudar | Cada tela cuida do próprio estado local; sem sincronia em tempo real entre aparelhos; o código da fila é nosso e tem de ser testado |
| Motor de sincronia (RxDB, PowerSync, ElectricSQL) | Replicação e conflito prontos | Mais uma peça, acoplada ao Postgres ou a um serviço externo; o PowerSync e o ElectricSQL pedem processo ou serviço a mais na casa; pouco a aprender sobre o problema |
| CRDT (Automerge, Yjs) | Conflito sem perda, por definição | Exagero para uma anotação que quase só uma pessoa edita; mais um formato de dado entre o PWA e a API |
| Bloquear anotação sem internet (versão simplificada do RNT-10) | Zero conflito, zero código de fila | **Eliminatória:** não cumpre o RNF-G-01 e quebra o protótipo `salvoOffline`; com o PC de casa desligado, a família não anota |

## Decisão

**Salvar a anotação primeiro no IndexedDB do aparelho e enviá-la por uma fila própria, com `PUT /v1/anotacoes/{id}` idempotente, Background Sync como caminho principal e envio ao abrir o app e ao voltar a conexão como reserva. Conflito de edição resolvido por versão da anotação, com "última escrita vence por campo" e aviso.**

- **Id no aparelho:** uuid v7 gerado no PWA. É a identidade da Anotação e a chave de idempotência (design doc, seção 4 e 6.1).
- **Fila:** uma tabela `fila_envio` no IndexedDB, via Dexie, com o comando (criar, editar, excluir), o id, o corpo e o número de tentativas. A ordem é por anotação: o comando seguinte de uma anotação só sai depois do anterior.
- **Quando envia:** evento `sync` do Background Sync no service worker; ao abrir o app; no evento `online`. Os três chamam a mesma função de envio, que é idempotente.
- **Criar:** `PUT` com o corpo completo. Se a anotação não existe, a API cria (201); se já existe igual, responde 200 sem mudar nada.
- **Editar:** `PATCH` com `If-Match: <versão>`. Se a versão no servidor for outra, a API responde 409 com a anotação atual. O PWA aplica "última escrita vence por campo": mantém os campos que esta pessoa mudou, aceita os outros do servidor, reenvia com a versão nova e mostra quem mudou o quê.
- **Recusas que não são erro de rede** (409 `mes_fechado`, 403, 422): a anotação sai da fila, fica no aparelho marcada com o motivo e aparece para a pessoa, que reabre o mês (administrador), muda a data ou exclui. Nunca é descartada sem ação da pessoa.
- **Erro de rede ou 5xx:** fica na fila e tenta de novo no próximo gatilho; sem limite de tentativas.
- **Sessão vencida (401):** a fila para até o login, sem perder nada.
- **Teste obrigatório no CI** (como o ADR 0009 já prevê): anotar sem rede, reenviar duas vezes, voltar a rede e conferir uma anotação só no servidor; e o 409 de mês fechado deixando a anotação marcada no aparelho.
- **Fora desta decisão:** as listas da Rotina (RF-R-05). Lá o conflito entre pessoas é a regra, não a exceção, e o CRDT pode valer a pena; fica para o ADR offline da Rotina, antes da etapa 4. A foto do cupom, quando entrar, é uma segunda etapa da mesma fila (design doc 6.1).

**Spike S1 do pitch:** antes do escopo 2, confirmar nos dois Androids que o PWA servido pelo `tailscale serve` instala e roda service worker, IndexedDB e Background Sync. Se o Background Sync não disparar, a decisão continua: a reserva (abrir o app e voltar a conexão) vira o caminho principal. Isso não muda a decisão; um resultado que a mude vira ADR novo, que substitui esta parte.

## Consequências

- A anotação funciona com o PC de casa desligado e com o celular sem sinal; a sincronização só atrasa.
- A idempotência fica num lugar só (o id do aparelho), o mesmo que a fase 2 usa na captura.
- O código da fila é nosso: mais testes de PWA e mais um lugar de bug de estado local. A pessoa precisa ver o que está "a enviar" e o que foi recusado, ou a anotação parece perdida.
- Sem tempo real: o outro aparelho só vê a anotação quando abre ou atualiza a lista (já é não objetivo do design doc).
- Risco aceito: "última escrita vence por campo" pode sobrescrever uma edição de outra pessoa no mesmo campo. O aviso deixa isso visível; com a anotação quase sempre editada por uma pessoa só, é raro.
- Risco aceito: o Chrome pode apagar o IndexedDB de um site pouco usado com o disco cheio. O PWA pede armazenamento persistente (`navigator.storage.persist()`), e a fila pendente aparece na tela.

**Revisar quando:** a Rotina decidir por um motor de sincronia ou CRDT que também sirva aqui; conflitos de edição aparecerem na prática (mais de um por mês); ou a família passar a usar um navegador sem Background Sync.
