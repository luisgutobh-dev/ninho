# PRD: Identidade e família

24/12/2026 · Aceito, versão 1.0

PRD do 6º módulo do Ninho, o primeiro a chegar à família (etapa 1 do [roadmap](../prd.md#roadmap)). O [PRD geral](../prd.md) continua valendo para tudo o que é comum (papéis, privacidade, requisitos não funcionais comuns); este documento detalha só a Identidade e família. O método de login e as outras decisões de tecnologia ficam no design doc do módulo e nos ADRs, não aqui.

**Status:** aceito com o merge do PR #76 (issue #60).
**Para quem e que decisão apoia:** o mantenedor, para fechar o escopo do MVP da etapa 1 (o walking skeleton e o resto do módulo) e os critérios de aceite que os cards vão citar.

| Versão | Data | O que mudou |
| --- | --- | --- |
| 0.1 | 07/12/2026 | Proposta inicial, a partir do PRD geral 0.7, do mapa estratégico, do protótipo `Familia` e dos estados em `FamiliaEstados` |
| 0.2 | 09/12/2026 | Respostas do mantenedor: login por link mágico no e-mail, o dependente entra sozinho, preferências de aviso numa segunda fase com as Notificações, apetite definido no shaping, sessão de 30 dias aceita |
| 0.3 | 24/12/2026 | Decisões do [design doc](../design/identidade-e-familia-design-doc.md) (issue #69): o e-mail leva o link mágico e um código (RF-I-05, D3, 10/12); só a primeira família pode ser criada (RF-I-01, D5, 23/12) |
| 1.0 | 24/12/2026 | Aceito; histórico de papéis e remoções e acessos negados guardados por 12 meses (23/12) |
| 1.1 | 29/12/2026 | Quem cria a família informa também o próprio nome (RF-I-01); quem foi removido entra como conta sem família (RF-I-04) |

## Resumo

- **Problema:** cada pessoa da casa precisa ver o que é dela e da família, e o dependente não pode ver as finanças nem o consumo; sem saber quem é a pessoa, nenhum outro módulo consegue cumprir isso.
- **Para quem:** as três pessoas da família; o administrador cuida dos membros.
- **Aposta:** uma família no Ninho, com conta própria para cada pessoa, convite por link já com o papel, e papéis aplicados no servidor de todos os módulos.
- **Como saberemos:** as 3 pessoas com conta própria e o papel certo antes de a Memória de gastos entrar, e zero acesso fora do papel.

## Problema

Os dados que o Ninho vai guardar têm donos diferentes. Gastos, notificações de banco e contas de água e luz são dos responsáveis. Tarefas, listas, agenda e despensa são de todos, inclusive do dependente, que tem conta própria desde o início (pergunta 1 do PRD geral, decidida em 27/11). Para cada módulo mostrar a cada pessoa só o que ela pode ver, o Ninho precisa saber quem está usando, de que família ela é e com que papel.

**Quem sofre:** as três pessoas, a cada uso de qualquer módulo. O administrador também, quando alguém entra, troca de papel ou sai.

**Como resolvem hoje:** não há um lugar comum. Cada coisa fica num app separado, com a conta de cada um, e as finanças só são vistas por quem abre o software de gestão financeira.

**Custo de não fazer nada:** nenhum outro módulo entra. Sem papéis aplicados no servidor, o dependente veria gastos e notificações de banco, o que fere o RNF-P-08.

### Evidência

Este é um módulo habilitador: o problema dele é o de todos os outros módulos. A evidência vem das decisões de produto, não de uma dor própria contada nas conversas.

| Fonte | O que foi dito ou observado | Tipo |
| --- | --- | --- |
| PRD geral, pergunta 1 (27/11) | O dependente usa o app com conta própria desde o início | Fato (decisão do mantenedor) |
| [Conversa 1](../discovery/conversas-familia.md) | Os compromissos do filho são esquecidos porque dependem de ele avisar; a conta própria só ajuda se ele registrar | Fato |
| PRD da Memória de gastos, RF-G-08 (04/12) | Notificações de banco: os dois responsáveis veem, o dependente não vê nem pela API | Fato (decisão do mantenedor) |
| Família | Três pessoas, todas com Android | Fato |
| Mantenedor (09/12) | O dependente consegue entrar sozinho com link mágico no e-mail | Estimativa do mantenedor; confirmar no primeiro uso |

**Ainda falta saber:** nada que bloqueie o MVP. Que o dependente entra sozinho foi respondido pelo mantenedor em 09/12 e é confirmado no primeiro uso (ver Riscos).

## Objetivos e não objetivos

**Objetivos**

1. As três pessoas entram no Ninho com a própria conta e o papel certo.
2. Nenhuma pessoa vê ou altera dado fora do seu papel, em nenhum módulo, nem pela API.
3. A família nunca fica sem administrador.

**Não objetivos**

- Mais de uma família por pessoa, ou trocar de família: o Ninho atende uma família só.
- Papéis personalizados ou permissões por pessoa: só os três papéis do PRD geral.
- Ser um produto de login: o módulo é generic e deve usar o máximo de solução pronta (mapa estratégico).

## Métricas

| Métrica | Meta | Como medir | Linha de base |
| --- | --- | --- | --- |
| Pessoas com conta própria e o papel certo | As 3, antes de a Memória de gastos entrar | Membros ativos da família com o papel combinado: dois responsáveis, um deles administrador, e um dependente | Zero; ninguém tem conta hoje |
| Acesso fora do papel (proteção) | Zero | Testes de autorização no CI por papel e rota, e pedidos negados por papel no log de auditoria, revisados no fechamento do mês | Não existe; os testes nascem com o módulo |

As duas métricas são as mesmas do [PRD geral](../prd.md#objetivos-e-métricas), com a mesma meta.

**Critério de parada:** se, duas semanas depois do convite, alguém da família não tiver conseguido entrar, o método de login volta para o ADR antes de a Memória de gastos começar.

## Usuários e permissões

Os papéis são os do [PRD geral](../prd.md#usuários-e-papéis). Neste módulo:

| Papel | O que pode | O que não pode |
| --- | --- | --- |
| Responsável administrador | Criar a família, convidar, cancelar convite, trocar papéis, remover membros; editar o próprio perfil | Sair ou deixar de ser administrador se for o único (RF-I-03) |
| Responsável | Ver os membros e os papéis; editar o próprio perfil; sair da família | Convidar, trocar papéis ou remover outra pessoa, nem pela API |
| Dependente | Ver os membros; editar o próprio perfil; sair da família | Convidar, trocar papéis ou remover outra pessoa, nem pela API |

### Cenários

- Quando eu instalo o Ninho pela primeira vez, quero criar a nossa família e chamar os outros, para que todos usem o mesmo lugar.
- Quando recebo o link de convite, quero entrar já com o meu papel, sem depender de alguém configurar depois.
- Quando alguém não deve mais ter acesso, quero que ele perca o acesso na hora, sem apagar o que ele fez.
- Quando troco de celular ou esqueço como entrei, quero recuperar o acesso sozinho.

### Linguagem do módulo

Família, membro, papel (responsável administrador, responsável, dependente), convite, perfil, sessão. Ver o [glossário](../dominio/glossario.md) e o contexto Identidade no [mapa estratégico](../ddd/mapa-estrategico.md#bounded-contexts).

## Escopo por fase

**Apetite:** definido pelo mantenedor no shaping (passo 9 do [processo](../processos.md)), não aqui (decisão de 09/12).

| Fase | Requisitos | Entra quando |
| --- | --- | --- |
| Walking skeleton (primeira fatia) | RF-I-01, RF-I-05 e o papel aplicado numa rota de cada tipo | ADR do login aceito; fundação com CI e fitness functions |
| MVP | RF-I-02, RF-I-03, RF-I-04, RF-I-06 (nome e cor) | Walking skeleton no ar |
| Fase 2, com as Notificações | RF-I-06 (preferências de aviso e horário de silêncio, RF-N-02 e RF-N-04) | Notificações no ar (decisão de 09/12) |

## Requisitos funcionais

### MVP

| ID | Requisito | Prioridade |
| --- | --- | --- |
| RF-I-01 | Criar a família: quem cria vira responsável administrador | Deve |
| RF-I-02 | Convidar um membro por link, já com o papel definido; o convite vale 7 dias e serve uma vez só | Deve |
| RF-I-03 | Trocar o papel de um membro (só o administrador); a família nunca fica sem administrador | Deve |
| RF-I-04 | Remover um membro: o acesso acaba na hora, e o que ele criou continua na família | Deve |
| RF-I-05 | Login e recuperação de acesso por link mágico ou código enviados ao e-mail da pessoa (link mágico decidido em 09/12, código junto em 10/12; os detalhes técnicos ficam no ADR do login) | Deve |
| RF-I-06 | Perfil de cada pessoa: nome, cor (usada na Agenda) e preferências de aviso (RF-N-02) | Deve (nome e cor); preferências na fase 2, com as Notificações |

**Critérios de aceite de RF-I-01**

- Dado uma pessoa logada sem família, quando ela informa o nome da família e o próprio nome e cria a família, então a família existe e ela é responsável administrador, com o nome que informou (decisão de 29/12).
- Dado uma pessoa que já é membro de uma família, quando tenta criar outra, então o Ninho recusa e mostra a família dela.
- Dado o nome da família ou o da pessoa vazio, quando a pessoa tenta criar, então nada é criado e o campo é apontado.
- Dado que já existe uma família no Ninho, quando uma conta sem família tenta criar outra, então o Ninho recusa e diz que só se entra por convite (decisão de 23/12).

**Critérios de aceite de RF-I-02**

- Dado o administrador, quando ele convida escolhendo o papel, então recebe um link que vale 7 dias e mostra o convite como pendente.
- Dado um convite pendente, quando alguém abre o link e entra, então essa pessoa vira membro com o papel do convite e o convite deixa de valer.
- Dado um convite já usado, expirado ou cancelado, quando alguém abre o link, então o Ninho recusa e pede um convite novo ao administrador.
- Dado um responsável ou o dependente, quando tenta convidar (pela tela ou pela API), então o pedido é negado.

**Critérios de aceite de RF-I-03**

- Dado o administrador, quando troca o papel de outro membro, então o novo papel vale a partir do próximo pedido dessa pessoa.
- Dado que só há um administrador, quando ele tenta deixar de ser administrador, então o Ninho recusa e explica que antes é preciso tornar outro responsável administrador.
- Dado um dependente, quando o administrador tenta torná-lo administrador, então o Ninho recusa: administrador é sempre responsável.

**Critérios de aceite de RF-I-04**

- Dado o administrador, quando remove um membro, então o próximo pedido dessa pessoa é negado, mesmo com a sessão aberta.
- Dado um membro removido, quando entra de novo pelo e-mail, então é tratado como conta sem família: não vê nada da família antiga e pode aceitar um convite novo (decisão de 29/12).
- Dado um membro removido, quando os outros abrem os módulos, então o que ele criou continua lá, com o nome dele.
- Dado um membro que não é o único administrador, quando escolhe sair da família, então sai como se tivesse sido removido.
- Dado o único administrador, quando tenta sair, então o Ninho recusa, como no RF-I-03.

**Critérios de aceite de RF-I-05**

- Dado uma pessoa convidada, quando informa o e-mail e abre o link mágico que chegou, então entra sem precisar de ajuda do mantenedor.
- Dado o link mágico aberto fora do Ninho instalado, quando a pessoa digita no Ninho o código que veio no mesmo e-mail, então entra (decisão de 10/12).
- Dado um link mágico ou código já usado ou vencido, quando alguém o usa, então o Ninho recusa e oferece mandar um novo.
- Dado uma pessoa logada no celular, quando volta ao Ninho nos dias seguintes, então continua logada até a sessão expirar (RNF-I-02).
- Dado uma pessoa que perdeu o acesso (celular novo, sessão expirada), quando pede um novo link no e-mail dela, então recupera o acesso sozinha.
- Dado um pedido sem sessão válida, quando chega a qualquer rota que não seja de login ou convite, então é negado.

**Critérios de aceite de RF-I-06**

- Dado qualquer membro, quando muda o próprio nome ou a cor, então a mudança aparece para toda a família.
- Dado uma cor já usada por outra pessoa da família, quando alguém tenta escolhê-la, então ela aparece desativada.
- Dado qualquer membro, quando tenta mudar o perfil de outra pessoa, então o pedido é negado, inclusive para o administrador.
- Dado o dependente, quando abre as preferências de aviso (fase 2, com as Notificações), então só vê os avisos dos módulos dele: lembrete e item que acabou.

## Requisitos não funcionais

Sem tecnologia: o como fica no design doc. Os comuns do PRD geral continuam valendo e não são repetidos aqui.

| ID | Requisito | Meta |
| --- | --- | --- |
| RNF-I-01 | Papel aplicado no servidor | Toda rota de todos os módulos tem teste de autorização para os três papéis e para pedido sem sessão; o CI falha se uma rota não tiver (refina RNF-P-09) |
| RNF-I-02 | Sessão no celular | A pessoa não precisa entrar de novo por pelo menos 30 dias no mesmo aparelho, a não ser que saia ou seja removida (aceito em 09/12) |
| RNF-I-03 | Remoção imediata | Membro removido tem o próximo pedido negado, sem esperar a sessão expirar |
| RNF-I-04 | Convite seguro | O link não é adivinhável, serve uma vez e expira em 7 dias; abrir um link inválido não revela se a família existe |

## Dados e privacidade

| Dado | Quem vê | Retenção e exclusão |
| --- | --- | --- |
| Família (nome) | A família | Enquanto a família usar o Ninho; some no apagamento da família (RNF-P-15) |
| Conta e perfil (nome, e-mail, cor) | A família; o e-mail, só o próprio e o administrador | Enquanto a pessoa for membro; a pedido, apagado (RNF-P-15) |
| Convites | O administrador | Apagados depois de usados ou expirados |
| Histórico de papéis e remoções, e acessos negados | O administrador | 12 meses (decisão de 23/12) |

## Dependências e integrações

| Depende de | Para quê | Se falhar |
| --- | --- | --- |
| Envio do e-mail com o link mágico | Entrar e recuperar o acesso | Ninguém novo entra; quem já tem sessão continua até ela expirar |
| Notificações (etapa 4 ou 5) | Guardar as preferências de aviso mostradas no perfil | O perfil mostra só nome e cor |
| Todos os módulos | Recebem membro e papel (OHS) e guardam só o id | Sem a Identidade, nenhum módulo responde |

## Fora de escopo

- Convite por e-mail ou mensagem enviada pelo Ninho: o administrador manda o link por onde quiser.
- Login sem internet: o login precisa de conexão; o uso offline vale só para quem já está logado (RNF-P-04).
- Controle de pais sobre o celular do dependente: fora do Ninho.

## Riscos e premissas

| Risco | Premissa | Como testar | Se for falsa |
| --- | --- | --- | --- |
| Usabilidade | O dependente entra sozinho pelo link mágico (o mantenedor acredita que sim, 09/12) | Primeiro login dele, acompanhado | Trocar o método no ADR antes da etapa 3 |
| Viabilidade técnica | Uma solução pronta de login cabe no plano gratuito e no monólito em hexagonal | Spike no shaping | Login próprio, mais simples, com ADR |
| Viabilidade de negócio (privacidade) | Papel no servidor impede o dependente de ver finanças | Testes de autorização (RNF-I-01) | Nenhum módulo financeiro entra antes de corrigir |

## Perguntas em aberto

1. ~~Método de login: conta Google ou e-mail com link mágico?~~ Decidido em 09/12: link mágico no e-mail. O ADR do login registra a decisão e as alternativas, e escolhe como implementar.
2. ~~As preferências de aviso e o horário de silêncio do RF-I-06 ficam para quando as Notificações existirem?~~ Decidido em 09/12: sim, numa segunda fase, junto com as Notificações.
3. ~~O apetite de 2 semanas proposto vale?~~ Decidido em 09/12: o apetite é definido no shaping.
4. ~~A sessão de 30 dias (RNF-I-02) é o que a família quer?~~ Decidido em 09/12: sim.
