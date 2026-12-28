# PRD: Ninho

28/12/2026 · Aceito, versão 1.0

Documento de requisitos do Ninho, o app da família usado como case de system design. O contexto, a arquitetura e a ordem de construção estão no [case](case.md); o jeito de trabalhar (passos, skills, portões, revisão e ciclo de card) está em [processos.md](processos.md). Este PRD fecha só o que o produto faz e o que a engenharia se obriga a usar.

**Status:** aceito pelo mantenedor em 28/12/2026. Todas as perguntas em aberto estão decididas ou respondidas; o que mudar daqui em diante entra como nova versão, por PR.
**Para quem e que decisão apoia:** o mantenedor, para decidir que problema cada módulo resolve, em que ordem os módulos entram e o que a engenharia se obriga a usar.

| Versão | Data | O que mudou |
| --- | --- | --- |
| 0.1 | 24/11/2026 | Proposta inicial |
| 0.2 | 27/11/2026 | Identidade e família, Notificações, dados e privacidade, integrações, plataformas, métricas com definição e linha de base, evidências, risco de valor, orçamento de IA; conta própria do dependente decidida |
| 0.3 | 28/11 a 03/12/2026 | Registro feito depois: fechamento só pelo administrador e RF-G-12 a 17 (PR #27); RNT-01 com 8 contextos (PR #34); formato do relatório do software de gestão financeira (PR #38) |
| 0.4 | 03/12/2026 | Alinhado ao template de PRD: resumo com visão, evidência classificada, critério de parada, índice de módulos, tipo de cada risco; tecnologia fora dos requisitos não funcionais de produto, dos dados e das integrações (fica no case e nos ADRs) |
| 0.5 | 04/12/2026 | Processo fora do PRD: roadmap só com o que entra para a família e a condição para entrar; entregas de processo (CLAUDE.md, skills, spec, revisor, documentação) apontam para [processos.md](processos.md) e para o case; numeração das etapas decidida (pergunta 10) e case alinhado |
| 0.6 | 04/12/2026 | Notificações não lidas e texto bruto do push vistos pelos dois responsáveis; só o dependente não vê (RF-G-08) |
| 0.7 | 07/12/2026 | Identidade e família vira o 6º módulo, o primeiro a entrar (etapa 1), com métrica própria; o dependente edita o próprio perfil; pergunta 9 aponta para o PRD do módulo (issue #58) |
| 0.8 | 07/12/2026 | [PRD da Identidade e família](prd/identidade-e-familia.md) criado: critérios de aceite dos RF-I ficam lá, e aqui só o ID e uma linha (issue #60) |
| 0.9 | 09/12/2026 | Login por link mágico no e-mail (pergunta 7); preferências de aviso do RF-I-06 na fase 2, com as Notificações |
| 0.10 | 10/12/2026 | Provedor de login entra como contexto externo no RNT-01, atrás de uma ACL da Identidade (domínio da Identidade e família, issue #66) |
| 0.11 | 28/12/2026 | Perguntas 3 (CRDT nas listas), 4 (e-mail pelo SMTP do ADR 0008) e 8 (Android 15 e 16) decididas; app de captura a partir do Android 15; critérios de aceite dos RF-N-01 a 06 (pergunta 9) |
| 1.0 | 28/12/2026 | Aceito pelo mantenedor |

## Resumo

- **Visão:** a família lembra o que gastou, divide a rotina da casa, não esquece compromissos e descobre um vazamento no mesmo ciclo, tudo num lugar só.
- **Problema:** a memória da casa está espalhada (na cabeça, em mensagens, na agenda do celular, numa planilha), e o que se esquece custa tempo e dinheiro.
- **Para quem:** uma família de três pessoas (dois responsáveis e um dependente), no navegador e no celular.
- **Módulos:** seis, nesta ordem de construção (ver Roadmap): Identidade e família (login e pessoas, pré-requisito de todos), Memória de gastos, Rotina, Agenda e lembretes, Consumo e Despensa. Notificações serve todos, sem tela própria além das preferências.
- **Como saberemos:** as 3 pessoas usando toda semana, por 4 semanas seguidas depois de cada lançamento, e as metas de cada módulo em Objetivos e métricas.

O PRD tem dois tipos de requisito não funcional. Os de produto são o que a família precisa (o lembrete chega na hora, a lista funciona sem internet). Os técnicos de estudo são tecnologias e padrões que o volume do Ninho não exige, mas que entram de propósito para praticar system design: fila, cache, banco SQL e NoSQL, outbox, tempo real, extração de serviço, observabilidade com SLOs. Cada um tem uma versão simplificada, e a comparação entre as duas vira ADR.

## Problema e contexto

- **Gastos sem memória:** o software de gestão financeira já traz os lançamentos da conta e dos cartões por Open Finance, mas na hora de classificar, no fim do mês, ninguém lembra o que foi cada compra, e o extrato não ajuda.
- **Rotina espalhada:** tarefas da casa e listas de compras ficam na cabeça ou em mensagens, sem saber quem fez o quê.
- **Compromissos e lembretes:** a agenda da família não é uma só, e lembretes importantes falham.
- **Consumo sem alerta:** as leituras de água e energia já são anotadas (101 leituras no painel Consumo da Casa), mas um vazamento só aparece quando a conta chega.
- **Despensa:** o que acabou não chega à lista de compras.

Todos na família usam Android. A família usa dois bancos, com cartões de crédito de cada um, e os apps dos bancos mandam push a cada compra.

### Evidência

As conversas com a família estão em [discovery/conversas-familia.md](discovery/conversas-familia.md). A evidência de cada módulo fica no PRD dele; aqui fica a do produto e a dos módulos que ainda não têm PRD.

| Fonte | O que foi dito ou observado | Tipo |
| --- | --- | --- |
| Conversa sobre o Consumo | "Houve um vazamento que não havíamos identificado e só fomos descobrir quando a conta veio." | Fato |
| Conversa sobre o Consumo | "Hoje eu olho o consumo no relógio periodicamente e anoto em uma planilha que indica se teve uma divergência grande." (alternativa atual) | Fato |
| Conversa sobre o Consumo | "Somente eu olho o valor." (o alerta precisa chegar a quem acompanha as contas) | Fato |
| Painel Consumo da Casa | 101 leituras anotadas e 4 incidentes no histórico | Fato |
| Conversa 1 | Memória de gastos: ver a evidência no [PRD do módulo](prd/memoria-de-gastos.md) | |

**Ainda falta saber:** as evidências da Rotina, da Agenda e da Despensa, que entram depois das conversas com os outros dois membros da família.

## Objetivos e métricas

**Objetivos de produto**

1. A classificação do mês no software de gestão financeira sem "não lembro o que foi isso".
2. Tarefas, listas, agenda e lembretes da família num lugar só, usados toda semana.
3. Falha de água ou energia detectada no ciclo em que acontece, não na conta seguinte.

**Objetivos de aprendizado**

1. Um desenho de system design do Ninho, completo e simplificado, explicado em 5 minutos numa entrevista.
2. Cada conceito de system design dos requisitos técnicos de estudo implementado, medido e registrado em ADR.
3. Um harness de desenvolvimento com agentes (CLAUDE.md, skills, spec, testes antes do código, revisor no CI) que pegou pelo menos um erro real.

| Métrica | Módulo | Meta | Como medir | Linha de base |
| --- | --- | --- | --- | --- |
| Lançamentos do mês com anotação | Memória de gastos ([métricas do módulo](prd/memoria-de-gastos.md#métricas)) | 80% ou mais | Como no PRD do módulo: no MVP, anotações conciliadas ÷ lançamentos informados no fechamento (RF-G-16); na fase 3, despesas do relatório do software de gestão financeira com anotação ÷ as que precisam de anotação (RF-G-09) | Medir no fechamento de dezembro, antes do Ninho: quantos lançamentos ficaram sem lembrança |
| Tempo entre a compra e a resposta "o que foi isso?" (fase 2) | Memória de gastos | Mediana abaixo de 10 minutos | Horário da resposta menos horário do push do banco (eventos `compra_capturada` e `anotacao_respondida`), por pessoa e por semana | Não existe hoje; primeira medição na fase 2 |
| Pessoas com uso semanal | Todos | As 3, por 4 semanas seguidas depois de cada lançamento | Pessoa com pelo menos uma ação principal do módulo na semana (evento `acao_principal` na ferramenta de métricas de produto, por módulo) | Zero; a comparação é com o jeito atual descrito nas conversas |
| Leituras semanais de água feitas no prazo | Consumo | 90% ou mais | Semanas com pelo menos uma leitura de água ÷ semanas do período | Calcular no histórico do painel Consumo da Casa durante a migração (RF-C-04) |
| Alertas de consumo | Consumo | Nenhum incidente real perdido; no máximo 1 alarme falso por trimestre | Respostas a "era mesmo um problema?" (sim = incidente, não = alarme falso), por trimestre; incidente perdido = falha descoberta na conta sem alerta antes | Hoje, vazamento descoberto só na conta ou na planilha (4 incidentes no histórico) |
| Lembretes com confirmação marcados como "feito" | Agenda e lembretes | 95% ou mais | Lembretes com confirmação marcados "feito" ÷ lembretes com confirmação disparados, no mês | Contar nas conversas os compromissos esquecidos no último mês |
| Pessoas com conta própria e o papel certo | Identidade e família | As 3, antes de a Memória de gastos entrar | Membros ativos da família com o papel combinado (dois responsáveis, um deles administrador, e um dependente) | Zero; ninguém tem conta hoje |
| Acesso fora do papel (proteção) | Identidade e família | Zero | Testes de autorização no CI por papel e rota, e pedidos negados por papel no log de auditoria, revisados no fechamento do mês | Não existe; os testes nascem com o módulo |
| Conceitos de estudo com ADR e medição | Aprendizado | Todos os da tabela de requisitos técnicos (exceto os de IA) | RNT com ADR em `docs/adr/` e medição registrada ÷ RNT fora os de IA | Zero |

**Critério de parada:** um módulo sem uso por 4 semanas volta para o passo 1 do [processo](processos.md) antes de qualquer fase nova. Cada PRD de módulo tem o seu critério, mais específico.

## Usuários e papéis

| Papel | O que pode |
| --- | --- |
| Responsável administrador | Tudo, incluindo membros, módulos ligados por feature flag e integrações |
| Responsável | Tudo dos módulos, sem administração da família |
| Dependente | Rotina, Agenda e Despensa, e o próprio perfil na Identidade e família; não vê a Memória de gastos nem o Consumo (leituras, consumo e contas) |

O login é por família: cada pessoa tem sua conta, e todos os dados são compartilhados dentro da família, exceto o que o papel restringe. O dependente tem conta própria desde o início.

## Módulos

Nenhum prefixo de ID é criado fora desta tabela.

| Módulo | Problema em uma linha | Prefixo de ID | PRD do módulo | Status | Etapa |
| --- | --- | --- | --- | --- | --- |
| Identidade e família (6º módulo) | Cada pessoa entra com o seu papel, e a família nunca fica sem administrador; nenhum outro módulo funciona sem isso | `RF-I` / `RNF-I` | [prd/identidade-e-familia.md](prd/identidade-e-familia.md) | Aceito | 1 (entra primeiro) |
| Memória de gastos | Ninguém lembra o que foi a compra na hora de classificar no software de gestão financeira | `RF-G` / `RNF-G` | [prd/memoria-de-gastos.md](prd/memoria-de-gastos.md) | Proposta em revisão | 3 (MVP) |
| Rotina | Tarefas e listas de compras ficam na cabeça ou em mensagens | `RF-R` | Ainda não existe | Seção curta aqui | 4 |
| Agenda e lembretes | A agenda da família não é uma só, e lembretes importantes falham | `RF-A` | Ainda não existe | Seção curta aqui | 5 |
| Consumo | Um vazamento só aparece quando a conta chega | `RF-C` | Ainda não existe | Seção curta aqui | 7 |
| Despensa | O que acabou não chega à lista de compras | `RF-D` | Ainda não existe | Seção curta aqui | 9 |
| Notificações | Cada módulo precisa avisar alguém, no canal e na hora certos | `RF-N` | Transversal, detalhado aqui | Proposta | 5 (serviço separado) |
| Requisitos comuns | Qualidades que valem para todos os módulos | `RNF-P` (produto), `RNT` (técnicos de estudo) | Este documento | Proposta | Todas |

## Requisitos funcionais

Os identificadores (RF-G-01 etc.) são estáveis e citados nos outros documentos. Para o módulo com PRD próprio, aqui fica só o ID e uma linha; o texto completo e os critérios de aceite ficam no PRD do módulo. Notificações é transversal e fica detalhado aqui.

### 6. Identidade e família (entra primeiro, base de todos os módulos)

O número é o do módulo, não a ordem: ele chega na etapa 1, porque login, família e papéis são o que os outros módulos usam para saber quem é a pessoa e o que ela pode ver. Detalhe, critérios de aceite e casos de borda no [PRD do módulo](prd/identidade-e-familia.md).

**MVP, o walking skeleton**

- **RF-I-01** Criar a família: quem cria vira Responsável administrador.
- **RF-I-02** Convidar um membro por link, já com o papel definido; o convite vale 7 dias e serve uma vez só.
- **RF-I-03** Trocar o papel de um membro (só o administrador); a família nunca fica sem administrador.
- **RF-I-04** Remover um membro: o acesso acaba na hora, e o que ele criou continua na família.
- **RF-I-05** Login e recuperação de acesso por link mágico no e-mail (pergunta 7); detalhes técnicos no ADR do login.
- **RF-I-06** Perfil de cada pessoa: nome, cor (usada na Agenda) e preferências de notificação (RF-N-02), estas na fase 2, com as Notificações.

### 1. Memória de gastos

Detalhe, critérios de aceite e casos de borda no [PRD do módulo](prd/memoria-de-gastos.md).

**MVP**

- **RF-G-01** Anotação rápida: valor, o que foi, quem gastou (um dos responsáveis), meio de pagamento (cartão de crédito, conta, benefício ou dinheiro), data e hora automáticas, foto opcional. Em até 3 toques a partir da tela inicial.
- **RF-G-02** Lista do mês para conciliar, com filtros por pessoa, meio de pagamento e período, e busca por valor.
- **RF-G-03** Marcar a anotação como conciliada; uma anotação conciliada não volta a pendente sem ação explícita.
- **RF-G-04** Fechamento do mês, só pelo administrador: mostra as anotações pendentes; o mês só fecha quando todas estão conciliadas, e a que não casa com nenhum lançamento é excluída antes.
- **RF-G-12** Meios de pagamento da família, cadastrados pelo administrador com apelido, tipo e a conta correspondente no software de gestão financeira, sem número de cartão ou conta.
- **RF-G-13** Editar e excluir anotação, com exclusão desfeita em até 30 dias.
- **RF-G-14** Reabrir o mês, só pelo administrador, com histórico do fechamento anterior.
- **RF-G-15** Aviso de anotação parecida (mesmo valor, mesmo meio de pagamento, até 2 horas de diferença) antes de salvar.
- **RF-G-16** Registro do fechamento: quantos lançamentos ficaram sem lembrança e quanto tempo levou a conciliação.
- A classificação continua no software de gestão financeira, feita pelo administrador no fim do mês.

**Fase 2: captura automática**

- **RF-G-05** O app Android lê só as notificações de compra dos apps dos bancos e as envia ao Ninho; sem internet, guarda e reenvia depois.
- **RF-G-06** O Ninho extrai valor, estabelecimento e cartão de cada notificação e cria uma anotação pendente, sem duplicar se a mesma notificação chegar duas vezes.
- **RF-G-07** Quem comprou recebe "o que foi isso?" e responde na hora, pela notificação ou no app.
- **RF-G-08** Notificação que não deu para ler fica visível para os responsáveis, com o texto original.
- **RF-G-17** A compra capturada se junta à anotação manual da mesma compra, sem perguntar "o que foi isso?" de novo.

**Fase 3 e fase de IA**

- **RF-G-09** Importação do relatório do software de gestão financeira com casamento automático entre anotação e lançamento.
- **RF-G-10** Memória por estabelecimento ("da última vez, isso foi farmácia").
- **RF-G-11** Anotação por foto do cupom e por voz, com IA.

### 2. Rotina

**MVP**

- **RF-R-01** Tarefas para todos da família: única ou recorrente, responsável, prazo e pontos.
- **RF-R-02** Conclusão sem aprovação (vale o que a pessoa marcar), com foto opcional.
- **RF-R-03** Pontos e placar por pessoa e por semana, sem conversão em dinheiro.
- **RF-R-04** Várias listas de compras (mercado, farmácia, feira…), compartilhadas em tempo real, com quem pediu cada item e o que já foi comprado.
- **RF-R-05** As listas funcionam sem internet e sincronizam quando a conexão volta; se duas pessoas mexem no mesmo item, nada se perde sem aviso.
- **RF-R-06** Mural da família com o que cada um fez na semana.

**Depois do MVP:** recompensas por pontos, conquistas, lembretes de tarefa pela Agenda.

### 3. Agenda e lembretes

**MVP**

- **RF-A-01** Calendário compartilhado por todos, uma cor por pessoa, visões de dia, semana e mês.
- **RF-A-02** Sincronização nos dois sentidos com uma agenda "Família" no Google Calendar; em conflito, vale a última edição e o app avisa.
- **RF-A-03** Recorrência e categorias (escola, saúde, aniversários, casa, lazer).
- **RF-A-04** Lembretes por push e e-mail com antecedência configurável; o canal segue as preferências de cada pessoa (RF-N-02).
- **RF-A-05** Lembrete com confirmação: repete até alguém marcar "feito".
- **RF-A-06** Os lembretes saem pelo serviço de Notificações, um contexto próprio que os outros módulos também usam ("o que foi isso?", alerta de consumo, item que acabou).

**Depois do MVP:** resumo do dia seguinte, aviso de conflito de horário.

### 4. Consumo

**MVP**

- **RF-C-01** Água: leitura semanal do hidrômetro (m³, contador de 3 dígitos que volta a 000) e leitura da conta, que fecha o ciclo.
- **RF-C-02** Energia: só pela conta, em kWh, com os dias do ciclo.
- **RF-C-03** Valor em reais de cada conta, registrado quando ela chega.
- **RF-C-04** Migração das 101 leituras do painel Consumo da Casa, com validação e relatório do que foi importado.
- **RF-C-05** Consumo por ciclo, média diária, comparação com o ciclo anterior e com o mesmo mês do ano anterior.
- **RF-C-06** Detecção de falhas: escore z modificado por ciclo, M = 0,6745 × (x − mediana) / MAD, sobre os últimos 12 ciclos sem alerta confirmado (um alerta descartado devolve o ciclo à base); atenção com M ≥ 2 e alerta com M ≥ 3. Na leitura semanal, banda de ±1 m³ pelo arredondamento do hidrômetro. CUSUM (k = 0,5σ, h = 4σ, com σ = 1,4826 × MAD) para tendência de alta. No histórico real, o método pegou os 4 incidentes anotados sem alarme falso em 41 ciclos.
- **RF-C-07** Alerta pelo serviço de notificações, com a confirmação "era mesmo um problema?", que alimenta a métrica de alarme falso.

**Depois do MVP:** gás, custo estimado pela tarifa, leitura do medidor por foto (fase de IA), metas de redução.

### 5. Despensa

**MVP**

- **RF-D-01** Itens da casa com estado "tem" ou "acabou", por categoria.
- **RF-D-02** Item marcado como "acabou" entra sozinho na lista de compras certa da Rotina; comprado, volta para "tem".
- **RF-D-03** Perfil alimentar da família, cadastrado aos poucos: preferências, restrições e o que cada um não gosta.

**Depois do MVP:** quantidade em estoque; receitas com cadastro manual e importação por link de sites; cardápio da semana para todas as refeições, respeitando o perfil alimentar; lista de compras gerada do cardápio; busca por nome e ingrediente; validade dos itens; assistente de IA que monta o cardápio.

### Notificações (serviço usado por todos os módulos)

**MVP (como serviço separado; antes disso, módulo do monólito)**

- **RF-N-01** Canais: push (Web Push no PWA e notificação do app Android) e e-mail.
- **RF-N-02** Preferências por pessoa e por tipo de aviso (lembrete, "o que foi isso?", alerta de consumo, item que acabou): cada pessoa liga e desliga cada canal.
- **RF-N-03** Destinatários por tipo: o módulo diz quem recebe (por exemplo, o alerta de consumo vai só para quem acompanha as contas).
- **RF-N-04** Horário de silêncio por pessoa: o aviso espera o fim do horário, exceto os marcados como urgentes pelo módulo (vazamento).
- **RF-N-05** Reenvio quando a entrega falha, com intervalo crescente, e e-mail como reserva do push; o mesmo aviso nunca chega duas vezes (RNT-08).
- **RF-N-06** Histórico por pessoa: enviado, entregue, aberto e respondido.

#### Critérios de aceite das Notificações

Escritos em 28/12/2026, em entrevista com o mantenedor (pergunta 9). Valem para o serviço de Notificações da etapa 5; os módulos que mandam avisos antes disso seguem as mesmas regras.

**Critérios de aceite de RF-N-01**

- Dado uma pessoa com push ligado e o Ninho em dois aparelhos (o PWA e o app Android), quando chega um aviso para ela, então o push vai para os dois aparelhos.
- Dado um aviso entregue em dois aparelhos, quando a pessoa o abre em um deles, então ele aparece como lido no outro.
- Dado uma pessoa com o e-mail desligado para um tipo de aviso, quando chega um aviso desse tipo e o push é entregue, então nenhum e-mail sai.

**Critérios de aceite de RF-N-02**

- Dado uma pessoa que acabou de entrar na família, quando ela abre as preferências, então o push está ligado em todos os tipos e o e-mail só nos lembretes.
- Dado o tipo "o que foi isso?", quando a pessoa abre as preferências, então o e-mail não aparece como opção para ele.
- Dado um tipo de aviso urgente (vazamento), quando a pessoa tenta desligar o push, então o Ninho não deixa e explica que avisos urgentes sempre chegam por push; o e-mail pode ser desligado.
- Dado um tipo não urgente, quando a pessoa desliga todos os canais, então o Ninho avisa "você não vai receber este aviso" e grava a escolha.
- Dado o administrador ou um responsável, quando tenta mudar as preferências de outra pessoa, inclusive do dependente (pela tela ou pela API), então o pedido é negado.

**Critérios de aceite de RF-N-03**

- Dado um compromisso com pessoas marcadas, quando chega a hora do lembrete, então só as pessoas marcadas recebem; sem ninguém marcado, recebe quem criou o compromisso.
- Dado uma compra capturada, quando o Ninho pergunta "o que foi isso?", então só quem gastou recebe a pergunta: o dono do celular que capturou a notificação (RF-G-06 do [PRD da Memória de gastos](prd/memoria-de-gastos.md)).
- Dado um alerta de consumo, quando ele dispara, então recebem só as pessoas marcadas como "acompanha as contas"; numa família nova, essa marcação é do administrador.
- Dado um item marcado como acabado, quando o aviso sai, então recebem os dois responsáveis, e o dependente não recebe.
- Dado um aviso de gastos ou de consumo, quando o dependente está entre os destinatários pedidos pelo módulo, então ele é retirado e não recebe.
- Dado um aviso sem destinatário que o Ninho consiga resolver (por exemplo, um aparelho de captura sem pessoa associada), quando ele sai, então vai para o administrador e fica registrado no histórico com o motivo.

**Critérios de aceite de RF-N-04**

- Dado uma pessoa nova, quando ela abre as preferências, então o horário de silêncio é das 22h às 7h, e ela pode mudá-lo.
- Dado um aviso não urgente que chega no horário de silêncio, quando o horário termina, então ele sai junto com os outros que esperaram, num resumo só ("3 avisos enquanto você dormia").
- Dado um alerta de vazamento ou um lembrete que a pessoa marcou como urgente, quando ele chega no horário de silêncio, então sai na hora.
- Dado uma compra feita no horário de silêncio, quando o Ninho cria a pergunta "o que foi isso?", então ela espera e chega com o resumo do fim do silêncio.

**Critérios de aceite de RF-N-05**

- Dado um push que não foi entregue, quando passam 1, 5 e 30 minutos, então o Ninho tenta de novo em cada um desses momentos.
- Dado um aviso cujo push não foi entregue em nenhum aparelho depois da terceira tentativa, quando o tipo não é "o que foi isso?", então ele vai por e-mail, mesmo com o e-mail desligado para esse tipo.
- Dado um "o que foi isso?" cujo push não foi entregue, quando as tentativas acabam, então nenhum e-mail sai e a pergunta fica pendente no app.
- Dado um lembrete com confirmação (RF-A-05), quando ninguém marca "feito", então ele se repete a cada 15 minutos, no máximo 4 vezes, e depois a pessoa recebe um último aviso de que ninguém confirmou.
- Dado o mesmo evento recebido duas vezes pelo serviço, quando ele é processado, então a pessoa recebe um aviso só (RNT-08).
- Dado um aviso que já saiu por e-mail, quando o push dele é entregue depois, então o push não toca de novo.
- Dado um aviso cujo push e e-mail falharam, quando as tentativas acabam, então ele fica no histórico como "não entregue" e aparece na tela inicial da pessoa.

**Critérios de aceite de RF-N-06**

- Dado uma pessoa, quando ela abre o histórico, então vê os próprios avisos dos últimos 30 dias, mais novos primeiro, com filtro por tipo e os "não entregues" em destaque.
- Dado o administrador, quando ele abre o histórico da família, então vê o tipo e o estado (enviado, entregue, aberto, respondido, não entregue) de cada aviso de cada pessoa, mas não o texto dos avisos dos outros.
- Dado um responsável ou o dependente, quando tenta ver o histórico de outra pessoa (pela tela ou pela API), então o pedido é negado.
- Dado um aviso com mais de 90 dias, quando a limpeza diária roda, então o registro é apagado e só a contagem do mês é mantida para as métricas.
- Dado um "o que foi isso?" pendente no histórico, quando a pessoa responde por ali, então a anotação recebe a resposta e o aviso fica como respondido.

**Depois do MVP:** resumo diário em vez de avisos soltos, para os tipos que a pessoa escolher.

## Requisitos não funcionais de produto

| ID | Requisito | Meta |
| --- | --- | --- |
| RNF-P-01 | Captura de compra processada | 95% em até 10 s entre a chegada ao Ninho e a pergunta "o que foi isso?" |
| RNF-P-02 | Lembrete entregue no horário | 99% em até 1 min depois do horário marcado |
| RNF-P-03 | Sincronização com o Google Calendar | 95% das mudanças refletidas em até 2 min, nos dois sentidos |
| RNF-P-04 | Uso sem internet | Listas de compras e anotação de gasto funcionam offline e sincronizam sem perda |
| RNF-P-05 | Nada se perde | Nenhuma notificação de compra, anotação ou leitura perdida; o que falhar fica guardado e é reprocessável |
| RNF-P-06 | Resposta da API com o serviço acordado | p95 abaixo de 300 ms nas leituras e 500 ms nas escritas |
| RNF-P-07 | Disponibilidade | O sistema responde e entrega lembretes a qualquer hora, sem depender de alguém ter aberto o app antes, em melhor esforço; nenhuma mensagem se perde durante uma queda ou um deploy |
| RNF-P-08 | Privacidade | Dados financeiros, de saúde (perfil alimentar) e do dependente só dentro da família; o app de captura lê apenas os apps dos bancos; repositório público sem dado real |
| RNF-P-09 | Segurança | Login com sessão segura, papéis aplicados no servidor, segredos fora do código, comunicação sempre criptografada |
| RNF-P-10 | Backup | Cópia semanal automática de todos os dados, criptografada, com restauração testada uma vez por formação |
| RNF-P-11 | Custo | Gratuito sempre que houver opção que atenda; no total, até US$ 10 por mês de infraestrutura paga, com alerta de orçamento (como se aplica: [ADR 0002](adr/0002-hospedagem-e-infraestrutura.md)). IA: orçamento próprio de até R$ 50 por mês, alerta em 80% e corte automático em 100% (RNT-23) |
| RNF-P-12 | Idioma, fuso e moeda | Português do Brasil, America/Sao_Paulo, reais |
| RNF-P-13 | Usabilidade | Ação principal de cada módulo em até 3 toques; funciona bem em tela de celular |

## Dados e privacidade

Detalha o RNF-P-08. Nenhum dado desta tabela vai para o repositório.

Onde cada dado fica é decisão de arquitetura, registrada nos design docs e nos ADRs.

| Dado | Sensibilidade | Quem vê | Por quanto tempo |
| --- | --- | --- | --- |
| Conta e perfil (nome, e-mail, cor) | Pessoal | A família | Enquanto a pessoa for membro |
| Anotações de gasto e conciliação | Financeiro | Responsáveis | Enquanto a família usar o Ninho |
| Texto bruto das notificações de banco | Financeiro, o mais sensível | Responsáveis; o dependente não vê (RF-G-08) | 90 dias; depois fica só a anotação extraída |
| Leituras e valores das contas | Doméstico; o valor é financeiro | Só os responsáveis; o dependente não acessa o Consumo | Sem limite (série histórica) |
| Tarefas, listas, pontos e mural | Baixa | A família | Mural: 12 meses |
| Agenda | Pessoal (saúde, escola) | A família; também fica no Google Calendar (RF-A-02) | Segue o Google Calendar |
| Perfil alimentar | Saúde | A família | Enquanto a pessoa for membro |
| Dados do dependente | De menor de idade | Conforme o papel de Dependente | Apagados por completo a pedido |
| Logs e traces | Mascarados (RNT-15) | Só o administrador | 30 dias |
| Chamadas de IA | Metadados (tokens, custo); o conteúdo pode ter cupom ou voz | Só o administrador | Metadados por 12 meses; o conteúdo não é guardado |
| Backups | Todos os acima, criptografados (RNF-P-10) | Só o administrador | Até a cópia expirar |

- **RNF-P-14** Exportar: o administrador baixa todos os dados da família em JSON e CSV.
- **RNF-P-15** Apagar: um membro ou a família inteira, de todos os bancos; nos backups, o dado some quando a cópia expira.
- **RNF-P-16** IA: só o necessário vai ao provedor, sem nome nem dados pessoais, e com provedor que não usa os dados para treino.

## Requisitos não funcionais técnicos de estudo

Estes requisitos não vêm do volume do Ninho: uma família de três cabe num Postgres com uma aplicação simples. Eles entram de propósito, porque são o que uma entrevista de system design cobra, e porque o Ninho dá um caso real para medir cada um. A regra é a mesma para todos: implementar atrás de uma porta (arquitetura hexagonal), medir com OpenTelemetry, registrar a decisão em ADR e ter uma versão simplificada que só troca o adaptador.

É a única exceção, consciente, à regra de que requisito não nomeia tecnologia: estes requisitos existem para praticar uma tecnologia ou um padrão escolhido. Cada escolha tem ou terá ADR com alternativas, e os requisitos não funcionais de produto (RNF-P) continuam sem tecnologia.

| ID e requisito | Onde aparece no Ninho | O que exercita | Versão simplificada |
| --- | --- | --- | --- |
| RNT-01 Monólito modular com 8 bounded contexts | Conciliação de gastos, Captura, Consumo, Rotina, Despensa, Agenda e lembretes, Notificações e Identidade como módulos NestJS isolados, falando por eventos. A Captura (app Android de coleta e módulo no backend) é upstream da Conciliação (conformista) e traduz os bancos; os bancos, o software de gestão financeira, o Google Calendar e o provedor de login (atrás de uma ACL da Identidade) são contextos externos. Mapa em [dominio/mapa-de-contextos.md](dominio/mapa-de-contextos.md) | DDD estratégico, fronteiras, mapa de contextos | A mesma, é a base das duas versões |
| RNT-02 Arquitetura hexagonal | Domínio sem framework; portas para banco, fila, cache, notificações e leitores de banco (um adaptador por banco) | Inversão de dependência, testabilidade, troca de infraestrutura | É o mecanismo da simplificação |
| RNT-03 PostgreSQL como banco transacional | Família, membros, anotações, tarefas, eventos, itens | Modelagem relacional, transações, constraints, índices, migrações | A mesma |
| RNT-04 MongoDB como banco de documentos | Notificações brutas do banco, mural, auditoria, séries de consumo | Quando usar documento em vez de tabela, esquema flexível, coleções de série temporal | Tabelas com JSONB no Postgres |
| RNT-05 Redis para cache, placar e rate limit | Cache-aside da agenda e do consumo agregado; placar da Rotina em sorted set; rate limit da API de captura | Cache-aside, TTL, invalidação, hit ratio, estruturas do Redis | Cache em memória e placar por consulta SQL |
| RNT-06 Fila de mensagens com DLQ | Captura de compra, envio de lembretes, detecção de falhas no consumo; Amazon SNS (tópicos por contexto) e SQS (uma fila por consumidor, com DLQ), na cota gratuita permanente; desenho no [ADR 0002](adr/0002-hospedagem-e-infraestrutura.md) | Entrega at-least-once, retry com backoff e jitter, DLQ, mensagens com atraso, consumidores concorrentes | Tabela de jobs no Postgres com SELECT … FOR UPDATE SKIP LOCKED |
| RNT-07 Outbox transacional | Evento gravado na mesma transação da mudança (compra capturada, item acabou, leitura registrada) e publicado depois | Consistência entre banco e fila, dual write | Outbox lido direto pelo worker, sem broker |
| RNT-08 Idempotência de ponta a ponta | Chave por notificação no app Android, por mensagem no consumidor, por lembrete na entrega, por URL na importação de receitas | Exactly-once efetivo sobre at-least-once | A mesma |
| RNT-09 Tempo real por WebSocket | Listas de compras e mural atualizados ao vivo para todos | Fan-out, reconexão, presença, escala horizontal com pub/sub | Atualização ao abrir a tela ou polling |
| RNT-10 Offline-first com resolução de conflito | Listas e anotações no PWA; fila local no app Android | Sincronização, relógio e versão por item, last-write-wins por campo ou CRDT (ADR) | Bloquear edição sem internet |
| RNT-11 Extração de um serviço | Notificações vira serviço separado, escrito em Go, num container próprio na mesma instância do monólito, com seu próprio banco | Quando extrair, contrato entre serviços, consistência eventual, deploy independente | Notificações de volta como módulo do monólito |
| RNT-12 Integração externa resiliente | Google Calendar nos dois sentidos com webhooks; push e e-mail | Webhooks, renovação de canais, retry, circuit breaker, timeout, conflito de edição | Só exportar para o Google, sem webhooks |
| RNT-13 CQRS leve | Modelos de leitura do placar e do consumo agregado, alimentados por eventos | Separar escrita e leitura, projeções, reconstrução | Consulta direta nas tabelas |
| RNT-14 Pipeline de migração de dados | 101 leituras do painel Consumo da Casa para o Ninho | Extração, validação, idempotência da carga, relatório de divergências | Script único |
| RNT-15 Observabilidade com SLOs | Traces, métricas e logs com OpenTelemetry no Grafana; erros no Sentry; SLOs dos RNF-P-01 a 03 com alerta e error budget; política de logs: JSON com nível, trace id, módulo e família, e mascaramento de valores, estabelecimentos e dados pessoais antes de gravar (o texto das notificações de banco nunca vai cru para o log) | Instrumentação, SLI e SLO, alertas por sintoma, runbook | Logs estruturados e Sentry |
| RNT-16 Métricas de negócio e de produto | Dashboard de negócio no Grafana; PostHog para uso, funil e retenção | Separar saúde técnica de resultado de produto | Consultas SQL num relatório mensal |
| RNT-17 Estimativa de capacidade e carga sintética | Estimativa de ordem de grandeza para 10 mil famílias e teste de carga com k6 contra o ambiente local | Back-of-the-envelope, gargalos, onde a fila e o cache fazem diferença | Sem teste de carga |
| RNT-18 Teste de falha | Derrubar a fila, o Redis ou o Google no Docker Compose e ver o que acontece | Degradação graciosa, recuperação, validação do runbook | Não se aplica |
| RNT-19 Feature flags | Todo módulo novo entra desligado e é liberado aos poucos | Entrega contínua, lançamento separado do deploy | Variável de ambiente |
| RNT-20 Fitness functions e testes | Build quebra se um módulo importar o domínio de outro ou se o domínio depender de framework; pirâmide com containers reais e contrato entre front e API | Arquitetura evolutiva, testes como harness para agentes | A mesma |
| RNT-21 CI/CD e métricas de engenharia | GitHub Actions com testes, revisor automático e deploy; DORA do repositório | Pipeline, ambientes, frequência de deploy, lead time | A mesma |
| RNT-22 IA com evals | Cupom, voz, leitura do medidor por foto e assistente de cardápio com RAG e ferramentas; conjunto dourado no CI; tracing | Evals, RAG, uso de ferramentas, limite de autonomia, segurança de LLM | Entrada manual |
| RNT-23 Observabilidade de uso de IA e tokens | Toda chamada a modelo das features de IA (cupom, voz, medidor, cardápio) gera um span com modelo, tokens de entrada, saída e cache, latência, custo estimado, feature e pessoa; dashboard de tokens e custo por feature e por semana; orçamento mensal com alerta e corte automático | Convenções de GenAI do OpenTelemetry, FinOps de IA, cache de prompt, custo por unidade de valor (por cupom lido, por cardápio gerado) | Tabela de chamadas no Postgres com tokens e custo, e uma consulta mensal |
| RNT-24 Telemetria dos agentes de desenvolvimento | Uso e custo do Claude Code, do revisor de PR e do agente de operação exportados por OpenTelemetry para o mesmo Grafana do Ninho: tokens e custo por sessão, por PR e por issue, ao lado do DORA do repositório | Medir o custo de construir com agentes; a dimensão custo do DX AI Measurement Framework com dados reais | Anotar o custo da sessão em cada PR |

**Tecnologias:** a arquitetura de referência está no [case](case.md#arquitetura-da-versão-completa), as decididas estão nos ADRs e as ainda abertas, com alternativas, nos design docs de cada módulo.

**ADRs previstos:** hospedagem e infraestrutura (feito: [ADR 0002](adr/0002-hospedagem-e-infraestrutura.md)); Notificações recebe só o próprio comando (feito: [ADR 0003](adr/0003-notificacoes-recebe-so-comandos.md)); hexagonal; conflito offline (last-write-wins ou CRDT); extração de Notificações; versão completa × simplificada, com as medições lado a lado; método de detecção de falhas no Consumo; front (PWA mais app Android de captura).

## Integrações e dependências

| Integração | Usada em | Limites e condições | Plano B |
| --- | --- | --- | --- |
| Google Calendar | RF-A-02 | App OAuth em modo de teste: tokens de atualização expiram em 7 dias; cotas por minuto; os canais de webhook expiram e precisam ser renovados | Reautorização avisada no app; sincronização periódica sem webhook |
| Acesso a notificações do Android | RF-G-05 | Permissão dada à mão; Android 13 ou mais novo restringe essa permissão para apps de fora da loja; economia de bateria pode parar o serviço | Anotação manual (MVP) |
| Push dos apps dos bancos | RF-G-06 | Sem contrato: o texto muda sem aviso | Leitor por banco com testes; RF-G-08 |
| Software de gestão financeira | RF-G-09 | Sem API; só relatório exportado em XLS. Compras do cartão vêm com a data da fatura | Conciliação manual |
| Web Push | RF-N-01 | Precisa da permissão do navegador; fora do Chrome do Android, a entrega é menos confiável | E-mail (RF-N-05) |
| Provedor de e-mail | RF-N-01 | Plano gratuito com limite diário | Só push |
| Provedor de IA | RNT-22 | Custo por token e limites de taxa; orçamento do RNF-P-11 | Feature desligada por flag; entrada manual |
| Infraestrutura (planos gratuitos e a parte paga) | Tudo | Pausas, cotas e o orçamento do RNF-P-11, detalhados no [ADR 0002](adr/0002-hospedagem-e-infraestrutura.md) | Versões simplificadas dos RNT; troca de adaptador (RNT-02) |

## Plataformas suportadas

- **App Android de captura:** Android 15 ou mais novo (os três celulares estão no 15 ou no 16, levantamento de 28/12/2026). Como é instalado fora da loja, o acesso a notificações precisa da liberação manual das configurações restritas em todos eles.
- **PWA no celular:** Chrome no Android, que é o que a família usa; telas a partir de 360 px de largura.
- **PWA no computador:** as duas últimas versões do Chrome, Edge e Firefox.
- **Fora:** iPhone e Safari, porque ninguém da família usa (ver Fora de escopo).

## Fora de escopo

- Publicação em loja de apps e uso por outras famílias.
- Escala real (a de 10 mil famílias é só estimativa e teste sintético).
- Classificação de gastos e controle financeiro completo, que ficam no software de gestão financeira e no dashboard da skill /dashboard-financeiro; o Finanças completo é projeto futuro.
- Captura de outros bancos ou de iPhone.

## Premissas e riscos

| Risco ou premissa | Tipo | Impacto | Mitigação |
| --- | --- | --- | --- |
| A família não adota o Ninho ou não responde "o que foi isso?" (risco de valor, o maior) | Valor | O app vira mais uma coisa para manter, e as métricas de uso não saem do zero | Descoberta com a família antes de cada módulo (passo 1 do [processo](processos.md)); MVP manual antes da captura automática; anotação e uso semanal medidos desde o primeiro mês; critério de parada (Objetivos e métricas) |
| O Android restringe o acesso a notificações para apps instalados fora da loja | Viabilidade técnica | A captura automática não funciona sem configuração | Passo a passo de instalação com a liberação manual das configurações restritas; testar nos 3 celulares antes da captura automática |
| Os bancos mudam o texto do push | Viabilidade técnica | Notificações não lidas | Leitor por banco com testes sobre exemplos reais anonimizados; o que falhar vai para a DLQ e aparece para os responsáveis (RF-G-08) |
| Supabase gratuito pausa após uma semana sem atividade | Viabilidade técnica | Projeto pausado | Tarefa agendada que mantém o banco ativo; app Android guarda e reenvia |
| Limites de planos gratuitos de terceiros mudam ou são atingidos (cota da SQS, Upstash, e-mail) | Viabilidade de negócio (custo) | Fila, cache ou e-mail param | Limites conferidos antes do deploy e monitorados; troca de adaptador pela porta (RNT-02); AWS só se não houver outra opção gratuita |
| Conta da AWS passa do orçamento | Viabilidade de negócio (custo) | Custo inesperado | Alerta no AWS Budgets em 50%, 80% e 100% de US$ 10 |
| Sem backup no plano gratuito do Supabase | Viabilidade técnica | Perda de dados | Dump semanal criptografado pelo GitHub Actions para um bucket S3 privado na AWS (RNF-P-10, [ADR 0004](adr/0004-backups-no-s3.md)) |
| Limites do app OAuth do Google em modo de teste | Viabilidade técnica | Sincronização para depois de alguns dias | Verificar, ao construir a Agenda, o estado de publicação e a validade do token; ADR com a escolha |
| Excesso de engenharia para 15 horas por semana | Viabilidade do projeto | O módulo não fica pronto e a família não usa | A versão simplificada de cada requisito técnico é o plano B; o MVP funcional vem antes da peça extra |
| Dados reais num repositório público | Viabilidade de negócio (privacidade) | Vazamento | Seeds e fixtures fictícios; segredos no ambiente; revisão no modelo de ameaças |

## Roadmap

Ordem em que os módulos chegam à família e o que precisa ser verdade para cada um entrar. Como cada módulo é construído (PRD do módulo, design doc, ADRs, shaping, cards, lançamento e medição) está em [processos.md](processos.md). O que cada etapa exercita de system design e de harness está na [ordem de construção do case](case.md#ordem-de-construção).

| Etapa | O que entra para a família | Entra quando |
| --- | --- | --- |
| 1 | Identidade e família, MVP (RF-I-01 a 06; preferências de aviso do RF-I-06 só na etapa 5): login, família, membros, papéis e perfil, sobre o walking skeleton | ADR do login aceito (método decidido na pergunta 7); [PRD do módulo](prd/identidade-e-familia.md) aprovado |
| 2 | Nada novo: documentação e decisões do primeiro módulo | |
| 3 | Memória de gastos, MVP (RF-G-01 a 04, RF-G-12 a 16) | Identidade e família no ar, com as 3 contas; linha de base de esquecidos medida no fechamento de dezembro |
| 4 | Rotina, MVP (RF-R-01 a 06); captura automática da Memória de gastos (RF-G-05 a 08, RF-G-17) | Captura: 4 semanas do MVP no ar sem disparar o critério de parada do módulo |
| 5 | Agenda e lembretes, MVP (RF-A-01 a 06); Notificações como serviço (RF-N-01 a 06) | Depois da Rotina, pela ordem do case |
| 6 | Nada novo: refatoração com DDD | |
| 7 | Consumo, MVP (RF-C-01 a 07) | Agenda no ar, porque o alerta usa as Notificações |
| 8 | Nada novo: trabalho de engenharia e estudo (ver case) | |
| 9 | Despensa, MVP (RF-D-01 a 03) | Rotina no ar, porque o item que acabou vai para as listas dela |
| 10 | IA: anotação por foto e voz (RF-G-11), leitura do medidor por foto, assistente de cardápio (RNT-22) | Orçamento de IA no ar (RNF-P-11, RNT-23) |

Regra para todas as etapas: um módulo sem uso por 4 semanas volta para a descoberta antes de qualquer fase nova (critério de parada em Objetivos e métricas).

## Perguntas em aberto

1. ~~O dependente usa o app com conta própria desde o início?~~ Decidido: sim, com o papel de Dependente.
2. ~~Fila: RabbitMQ ou BullMQ?~~ Decidido: Amazon SNS + SQS, na cota gratuita ([ADR 0002](adr/0002-hospedagem-e-infraestrutura.md)).
3. ~~Conflito offline nas listas: last-write-wins por campo ou CRDT?~~ Decidido em 28/12: CRDT, porque nas listas o conflito entre pessoas é a regra ([ADR 0012](adr/0012-anotacao-offline-com-fila-propria.md)). A biblioteca e o desenho ficam para o ADR offline da Rotina, no passo 8 dela, antes da etapa 4.
4. ~~Provedor de e-mail com plano gratuito para os lembretes: Resend ou Brevo.~~ Decidido em 28/12 pelo [ADR 0008](adr/0008-login-com-supabase-auth-atras-da-acl.md): o SMTP da conta Gmail dedicada ao Ninho, o mesmo do login. O design doc da Agenda confere se o limite diário do Gmail cobre o volume de lembretes.
5. ~~Formato do relatório do software de gestão financeira para a importação da fase 3.~~ Respondido em 03/12: relatório "Receitas e Despesas" em XLS (detalhes no RF-G-09 do PRD do módulo). O XLS não traz a data original da compra no cartão, só a da fatura.
6. ~~Onde guardar os backups semanais?~~ Decidido: bucket S3 privado na AWS, com dump criptografado ([ADR 0004](adr/0004-backups-no-s3.md), que substitui o R2 do ADR 0002).
7. ~~Login: conta Google ou e-mail com link mágico?~~ Decidido em 09/12: e-mail com link mágico. O ADR do login registra as alternativas e como implementar.
8. ~~Versão do Android dos três celulares, para fechar a versão mínima do app de captura.~~ Respondido em 28/12: dois no Android 16 e um no Android 15. A versão mínima do app de captura é o Android 15.
9. ~~Critérios de aceite dos RF-I e dos RF-N: escrever antes da etapa em que cada um entra.~~ Feito: os RF-I estão no [PRD do módulo Identidade e família](prd/identidade-e-familia.md) (07/12), e os RF-N, em [Critérios de aceite das Notificações](#critérios-de-aceite-das-notificações) (28/12).
10. ~~A numeração das etapas diverge do case (10 no PRD, 12 no case). Qual vale?~~ Decidido em 04/12: vale a do PRD, com 10 etapas; o case foi atualizado (as etapas 8, 9 e 10 do case viraram a 8).
