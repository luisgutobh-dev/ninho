# PRD: Memória de gastos

28/12/2026 · Proposta, versão 0.5

PRD do primeiro módulo do Ninho. O [PRD geral](../prd.md) continua valendo para tudo o que é comum (papéis, privacidade, requisitos técnicos de estudo); este documento detalha só a Memória de gastos. As decisões de tecnologia ficam no [design doc](../design/memoria-de-gastos-design-doc.md) e nos ADRs, não aqui.

**Status:** proposta em revisão (issue #24).
**Para quem e que decisão apoia:** o mantenedor, para decidir o escopo do MVP da etapa 3 e se a captura automática (fase 2) começa depois dele.

| Versão | Data | O que mudou |
| --- | --- | --- |
| 0.1 | 28/11/2026 | Proposta inicial, a partir do PRD geral 0.3, do mapa de DDD, da conversa 1 e dos protótipos dos fluxos 1, 2 e 3 |
| 0.2 | 28/11 a 03/12/2026 | Registro feito depois: perguntas 3 a 7 decididas (PR #29); desconciliar como único jeito de voltar a pendente (PR #34); importação do software de gestão financeira a partir do relatório real e "não precisa de anotação" (PR #38) |
| 0.3 | 03/12/2026 | Alinhado ao template de PRD de módulo: resumo, evidência classificada, não objetivos, cenários, dados e privacidade, dependências; perguntas 9 e 10 |
| 0.4 | 04/12/2026 | Notificações não lidas e o texto do push passam a ser vistos e tratados pelos dois responsáveis, não só pelo administrador; só o dependente não vê (RF-G-08) |
| 0.5 | 28/12/2026 | Decisões do PRD geral 0.11: app de captura a partir do Android 15 (RF-G-05); "o que foi isso?" sem e-mail, com espera no horário de silêncio e resposta pelo histórico de avisos (RF-G-07, RF-N-01 a 06) |

## Resumo

- **Problema:** na hora de classificar os lançamentos do mês, ninguém lembra o que foram algumas compras, e reconstruir isso leva tempo.
- **Para quem:** os dois responsáveis; o administrador classifica, o outro é perguntado.
- **Aposta:** anotar cada compra na hora, em poucos toques, e conciliar as anotações com os lançamentos antes de fechar o mês; depois, capturar a compra pelo push do banco e perguntar "o que foi isso?".
- **Como saberemos:** no máximo 1 lançamento esquecido por mês, com a conciliação em até 30 min.

## Problema

No fim do mês, o administrador classifica no software de gestão financeira os lançamentos que chegaram pelo Open Finance. Para alguns, ninguém lembra o que foi a compra, e o extrato só mostra o nome do estabelecimento como o banco registra. Hoje a lembrança é reconstruída à mão, olhando a agenda do celular para descobrir onde a pessoa estava naquele dia.

**Quem sofre:** os dois responsáveis. O administrador, porque classifica; o outro responsável, porque é perguntado sobre as compras dele.

**Como resolvem hoje:** olhando a agenda do celular para lembrar onde a pessoa estava. A agenda é a concorrente do Ninho e a linha de base.

**Custo de não fazer nada:** cerca de 1 hora por mês de conciliação e compras classificadas sem saber o que foram.

### Evidência

Da conversa 1, em [discovery/conversas-familia.md](../discovery/conversas-familia.md).

| Fonte | O que foi dito ou observado | Tipo |
| --- | --- | --- |
| Conversa 1 | Lançamentos esquecidos no último mês: "2" | Fato |
| Conversa 1 | Cerca de 5 esquecidos por mês | Estimativa da família |
| Conversa 1 | Como descobre: "pelos compromissos [eu consigo] identificar o que [comprei] naquele dia" | Fato |
| Conversa 1 | Na hora da compra, não guarda nada: "Não." | Fato |
| Conversa 1 | Tempo para conciliar o mês: "Tipo uma hora, mais ou menos." | Estimativa da família |
| Conversa 1 | Responderia "o que foi isso?" na hora? "Acho que sim." | Opinião: não conta como evidência |
| Conversa 1, retomada em 28/11 | O push do banco é fechado sem ação; se viesse outro aviso perguntando o que foi a compra, a pessoa anotaria (pergunta 3) | Fato (fecha sem ação) e opinião (anotaria) |

**Ainda falta saber:** quantos lançamentos ficam sem lembrança de verdade, medido no fechamento de dezembro, antes do Ninho.

## Objetivos e não objetivos

**Objetivo:** fechar a classificação do mês no software de gestão financeira sem "não lembro o que foi isso", em menos tempo que hoje.

**Não objetivos**

- Substituir o software de gestão financeira na classificação, no orçamento ou nos relatórios: isso continua lá (ver Fora de escopo).
- Capturar compras automaticamente no MVP: a captura é a fase 2 e só começa se o critério de parada não disparar.

## Métricas

| Métrica | Meta | Como medir | Linha de base |
| --- | --- | --- | --- |
| Lançamentos esquecidos no fechamento | No máximo 1 por mês | Número informado pelo administrador ao fechar o mês (RF-G-16) | Cerca de 5 por mês (estimativa); confirmar no fechamento de dezembro, antes do Ninho |
| Tempo para conciliar o mês | Até 30 min | Informado ao fechar o mês (RF-G-16); depois, do primeiro ao último "conciliada" do mês | Cerca de 1 hora (conversa 1) |
| Lançamentos com anotação | 80% ou mais | No MVP: anotações conciliadas ÷ lançamentos do mês informados no fechamento. Com a importação (fase 3): despesas do relatório com anotação ÷ despesas do relatório que precisam de anotação (sem as marcadas "não precisa", RF-G-09) | Zero |
| Responsáveis que anotam | Os 2, toda semana, por 4 semanas seguidas | Pessoa com pelo menos uma anotação criada na semana | Zero |
| Tempo até a resposta "o que foi isso?" (fase 2) | Mediana abaixo de 10 min | Horário da resposta menos horário do push do banco | Não existe hoje |
| Compras capturadas e lidas (fase 2) | 95% ou mais | Notificações transformadas em anotação ÷ notificações de compra recebidas | Não existe hoje |

**Critério de parada:** se, depois de 4 semanas do MVP no ar, um dos responsáveis não anotou nada em 2 semanas e os esquecidos no fechamento não caíram, o módulo volta para o passo 1 do processo antes de começar a captura automática.

## Usuários e permissões

| Papel | O que pode na Memória de gastos |
| --- | --- |
| Responsável administrador | Tudo: anotar, conciliar, fechar o mês, reabrir, cadastrar meios de pagamento, ver e tratar as notificações não lidas (RF-G-08) |
| Responsável | Anotar, ver e conciliar todas as anotações da família, ver e tratar as notificações não lidas (RF-G-08). Não fecha nem reabre o mês |
| Dependente | Nada. Não vê o módulo, nem na navegação nem pela API |

Fechar e reabrir o mês é só do administrador, que é quem classifica no software de gestão financeira (decidido em 28/11).

### Cenários

Derivados do problema e da evidência acima.

- Quando classifico no software de gestão financeira um lançamento de que ninguém lembra, quero saber o que foi a compra, para classificar sem reconstruir o dia pela agenda.
- Quando acabo de pagar uma compra, quero registrar o que foi em poucos toques, para não precisar lembrar no fim do mês.
- Quando o banco avisa uma compra (fase 2), quero dizer o que foi ali mesmo, sem anotar à mão.

## Linguagem do módulo

Os termos usados na interface, no código e nas issues estão no [glossário](../dominio/glossario.md) (Conciliação de gastos e Captura).

## Escopo por fase

**Apetite:** 3 semanas para o MVP, num ciclo só, sem o aviso de anotação parecida (RF-G-15) e sem a foto do cupom, que ficam para um ciclo seguinte (decidido em 10/12; [pitch do ciclo 1](../ciclos/memoria-de-gastos-ciclo-1.md)).

| Fase | Requisitos | Entra quando |
| --- | --- | --- |
| MVP | RF-G-01 a 04 e RF-G-12 a 16 | Etapa 3 |
| Fase 2: captura automática | RF-G-05 a 08 e RF-G-17 | Depois de 4 semanas do MVP no ar e só se o critério de parada não disparar |
| Fase 3: importação e memória | RF-G-09, RF-G-10 | Formato confirmado em 03/12 (XLS) |
| Fase de IA | RF-G-11 | Fora deste PRD |

Os requisitos RF-G-12 a 17 são novos nesta versão e também estão no PRD geral.

## Requisitos funcionais

### MVP

**RF-G-01 Anotação rápida** (protótipo `GastoFluxo`)

- Campos: valor (obrigatório), o que foi (texto curto, opcional, com sugestões das descrições recentes), quem gastou (um dos responsáveis, com quem está logado já marcado), meio de pagamento (o último usado já marcado), data e hora (automáticas, editáveis) e foto do cupom (opcional).
- Do botão "Anotar gasto" na tela Hoje até salvar: no máximo 3 toques além do valor digitado, quando os padrões servem.
- Critérios de aceite:
  - Sem valor, não salva, e a mensagem diz o que falta ("Digite o valor antes de salvar").
  - Valor maior que zero e com no máximo duas casas decimais.
  - Sem descrição, a anotação salva como "Sem descrição" e continua pendente; a pessoa pode completar depois.
  - Data no futuro é recusada. Data de um mês já fechado: para o administrador, o app oferece reabrir o mês (RF-G-14); para o outro responsável, a anotação é recusada com o aviso "Novembro já foi fechado. Peça ao administrador para reabrir." Uma anotação feita sem internet que só sincroniza depois do fechamento recebe a mesma recusa e fica guardada no aparelho até o mês ser reaberto, a data mudar ou ela ser excluída.
  - Depois de salvar, aparece "Gasto anotado" com a opção de desfazer por alguns segundos.
  - **Sem internet**, salva no aparelho, mostra "Salvo no aparelho. Vai sincronizar." e sincroniza sozinha quando a conexão volta, sem duplicar.
- Casos de borda: duas pessoas anotam a mesma compra (RF-G-15); a mesma anotação enviada duas vezes por falha de rede; foto grande demais ou formato não suportado.

**RF-G-02 Lista do mês para conciliar** (protótipo `Conciliar`)

- Anotações do mês agrupadas por dia, da mais recente para a mais antiga, com valor, descrição, quem gastou, meio de pagamento e estado.
- Filtros combináveis: pessoa, meio de pagamento, período (padrão: o mês corrente) e estado.
- Busca por valor: "45,90", "45.90" e "45,9" encontram a mesma anotação.
- Tocar numa anotação abre o detalhe, com a foto em tela cheia quando houver.
- Critério de aceite: sem resultado, a lista diz "Nenhuma anotação com esse filtro" e oferece limpar os filtros.

**RF-G-03 Conciliar**

- Um toque marca a anotação como conciliada e registra quem e quando.
- Desconciliar (na tela, "Voltar para pendente") pede confirmação ("Voltar para pendente?"). É o único jeito de uma conciliada voltar a pendente (decidido em 30/11).
- Critérios de aceite: conciliar duas vezes não muda nada; uma anotação conciliada só volta a pendente pelo desconciliar, com a confirmação; anotação de mês fechado não muda sem reabrir o mês.

**RF-G-04 Fechamento do mês**

- Mostra quantas anotações ficaram pendentes e quais são.
- "Fechar o mês" só libera com zero anotações pendentes, como no protótipo aprovado (decidido em 28/11). Uma anotação que não corresponde a nenhum lançamento é excluída (RF-G-13) antes de fechar.
- Ao fechar, registra quem fechou, quando e as respostas do RF-G-16.
- Critério de aceite: com pendentes, o botão fica desativado e diz "Libera quando todas estiverem conciliadas."

**RF-G-12 Meios de pagamento da família** (novo)

- O administrador cadastra os meios de pagamento com um apelido (por exemplo, "Cartão do Banco 1"), o tipo (cartão de crédito, conta, benefício como vale-refeição, ou dinheiro) e, se quiser, a pessoa que mais usa.
- Cada meio guarda o nome da conta correspondente no software de gestão financeira, porque nele a conta é o meio de pagamento (de-para usado pela importação, RF-G-09). O cartão de crédito guarda também o dia em que a fatura entra no software de gestão financeira.
- Nunca guarda número de cartão, conta ou agência.
- Um meio de pagamento com anotações não é apagado, só desativado.

**RF-G-13 Editar e excluir anotação** (novo)

- Quem pode anotar pode editar qualquer campo de uma anotação pendente e excluí-la, com confirmação.
- Editar uma conciliada não desfaz a conciliação; para voltar a pendente, usa-se o desconciliar do RF-G-03 (decidido em 30/11, risco aceito: a edição pode deixar a anotação sem bater com o lançamento).
- A exclusão é lógica por 30 dias (dá para desfazer) e depois definitiva.

**RF-G-14 Reabrir o mês** (novo)

- O administrador reabre um mês fechado, com motivo opcional. As anotações do mês voltam a poder mudar; o fechamento anterior fica no histórico.

**RF-G-15 Aviso de anotação parecida** (novo)

- Ao salvar, se já existe na família uma anotação com o mesmo valor, o mesmo meio de pagamento e horário a até 2 horas, o app pergunta "Parece a mesma compra de [quem]. Salvar mesmo assim?".
- Na fase 2, a mesma regra junta a compra capturada com a anotação manual que já existia, em vez de criar outra (ver RF-G-17).

**RF-G-16 Registro do fechamento** (novo)

- Ao fechar o mês, o administrador informa, em dois campos opcionais: quantos lançamentos do software de gestão financeira ficaram sem lembrança e quanto tempo levou a conciliação.
- É a fonte das duas primeiras métricas enquanto a importação do software de gestão financeira (fase 3) não existe.

### Fase 2: captura automática (protótipo `Pergunta`)

**RF-G-05 Captura no Android**

- O app de captura lê só as notificações dos apps dos bancos que a família cadastrou e ignora todas as outras, sem guardá-las.
- Sem internet, guarda as notificações no aparelho e reenvia na ordem, sem duplicar.
- A pessoa vê no app de captura se a permissão de leitura está ativa e quando foi o último envio.
- Roda no Android 15 ou mais novo, que é o que os três celulares da família usam (PRD geral, pergunta 8). Instalado fora da loja, ele pede a liberação manual das configurações restritas para ler as notificações.

**RF-G-06 Leitura da notificação**

- Para cada notificação de compra, o Ninho extrai valor, estabelecimento e meio de pagamento e cria uma anotação pendente, com origem "capturada", quem gastou = o dono do celular e data e hora da notificação.
- A mesma notificação recebida duas vezes cria uma anotação só.
- Notificação que não é de compra (saldo, Pix recebido, propaganda) é descartada sem virar anotação.

**RF-G-07 "O que foi isso?"**

- Quem comprou recebe a pergunta com o valor e o estabelecimento lidos da notificação, que aparecem só para leitura.
- Responde em uma linha, pela própria notificação quando o canal permitir, ou no app, com sugestões das respostas recentes e "Da última vez aqui foi: …" quando houver (RF-G-10).
- "Responder depois" pula sem perder: a compra fica pendente e volta na próxima notificação, junto com as outras ("Mais 2 compras esperando resposta").
- A pergunta respeita o horário de silêncio da pessoa (RF-N-04): a compra feita no silêncio espera e chega no resumo do fim do silêncio.
- A pergunta vai só por push, nunca por e-mail, e a pessoa não consegue ligar o e-mail para ela (RF-N-02). Se o push não for entregue depois das tentativas (RF-N-05), a compra fica pendente no app e no histórico de avisos, e a pessoa responde por lá (RF-N-06).

**RF-G-08 Notificações não lidas**

- O que o leitor não conseguiu interpretar aparece numa lista para os dois responsáveis, com o texto original e o motivo ("O texto não traz o valor"). O dependente não vê a lista nem o texto, nem pela API (decidido em 04/12).
- Para cada uma, qualquer responsável cria a anotação à mão a partir dela ou descarta. Tratada por um, ela some da lista do outro.
- O texto original some depois de 90 dias (PRD geral, Dados e privacidade).

**RF-G-17 Junção com a anotação manual** (novo)

- Se a pessoa já anotou à mão e a captura chega depois, o Ninho junta as duas pela regra do RF-G-15 e não pergunta "o que foi isso?". Se a junção for duvidosa (mais de uma candidata), pergunta "É a mesma compra?".

### Fase 3

**RF-G-09 Importação do software de gestão financeira**

- O administrador envia o relatório exportado do software de gestão financeira em XLS (formato visto em 03/12). O arquivo tem as abas "Receitas e Despesas", "Despesas", "Receitas" e "Transferências", todas com as colunas Data, Descrição, Valor, Conta, Situação, Categoria, Subcategoria e Tags (a de transferências tem conta de origem e de destino). A importação lê a aba "Despesas".
- Entram só as despesas (valor negativo). Receitas e a categoria Fatura, que é o pagamento da fatura do cartão, ficam de fora.
- O Ninho cria os lançamentos e sugere, para cada um, a anotação que casa: valor igual, mesmo meio de pagamento (a Conta do software de gestão financeira pelo de-para do RF-G-12) e data a até 2 dias. O administrador confirma ou corrige.
- Compra no cartão: o Open Finance lança no software de gestão financeira cada compra do cartão com a data da fatura e na conta corrente; a data original só aparece ao abrir a linha no software. O XLS não traz a data original (conferido em 03/12). Por isso, a linha da conta com a data da fatura de um cartão cadastrado casa com anotação desse cartão, de mesmo valor, dentro do ciclo da fatura.
- Compra parcelada: a marca de parcela vem na descrição, como "01/03"; só a primeira parcela pede anotação.
- O administrador pode marcar um lançamento como "não precisa de anotação" (aluguel, condomínio, débito automático, boleto). Ele sai do denominador da métrica (decidido em 03/12).
- Importar o mesmo relatório duas vezes não duplica lançamentos, e linhas idênticas no mesmo dia (três cafés de mesmo valor) continuam sendo lançamentos diferentes.
- Um lançamento casa com uma anotação só, e uma anotação com um lançamento só.

**RF-G-10 Memória por estabelecimento**

- O Ninho lembra o que cada estabelecimento costuma ser e sugere ("Da última vez aqui foi: farmácia"). A sugestão nunca é aplicada sem a pessoa tocar.

## Requisitos não funcionais do módulo

Sem tecnologia: o como fica no design doc.

| ID | Requisito | Meta |
| --- | --- | --- |
| RNF-G-01 | Anotar sem internet | A anotação salva no aparelho e sincroniza sem perda nem duplicação (RNF-P-04) |
| RNF-G-02 | Abrir a anotação rápido | A tela de anotação aparece em até 1 s depois do toque, mesmo sem internet |
| RNF-G-03 | Resposta da API | p95 abaixo de 300 ms nas leituras e de 500 ms nas escritas (RNF-P-06), sem contar o envio da foto |
| RNF-G-04 | Captura processada (fase 2) | 95% das perguntas "o que foi isso?" criadas em até 10 s depois da chegada da notificação ao Ninho (RNF-P-01) |
| RNF-G-05 | Nada se perde | Nenhuma anotação ou notificação de compra perdida; o que falhar fica guardado e é reprocessável (RNF-P-05) |
| RNF-G-06 | Idempotência | Repetir um envio (anotação, notificação, conciliação, importação) nunca duplica nem muda o resultado |
| RNF-G-07 | Privacidade | Valores, estabelecimentos e textos de notificação nunca aparecem em logs, traces ou mensagens de erro; o dependente não acessa nada do módulo, nem pela API |
| RNF-G-08 | Fotos | Comprimidas no aparelho antes do envio; só os responsáveis veem; acesso por link temporário |
| RNF-G-09 | Auditoria | Conciliar, voltar para pendente, excluir, fechar e reabrir o mês ficam registrados com quem e quando |
| RNF-G-10 | Bateria (fase 2) | O app de captura não aparece entre os que mais gastam bateria no uso normal do celular |

## Dados e privacidade

O que vale para todo o Ninho está no [PRD geral](../prd.md#dados-e-privacidade). Aqui, só o que é do módulo.

| Dado | Quem vê | Retenção e exclusão |
| --- | --- | --- |
| Anotações e conciliação | Responsáveis | Enquanto a família usar o Ninho; a exclusão é lógica por 30 dias e depois definitiva (RF-G-13) |
| Fotos dos cupons | Responsáveis, por link temporário (RNF-G-08) | 30 dias (pergunta 6) |
| Texto das notificações de banco (fase 2) | Responsáveis; o dependente não vê (RF-G-08) | 90 dias; depois fica só a anotação extraída |
| Meios de pagamento | Responsáveis | Só apelido, tipo e conta do software de gestão financeira, nunca número de cartão, conta ou agência; com anotações, só é desativado (RF-G-12) |
| Lançamentos importados do software de gestão financeira (fase 3) | A definir antes da fase 3 | A definir antes da fase 3 |
| Registro dos fechamentos | Responsáveis | Fica no histórico, inclusive depois de reabrir o mês (RF-G-14) |

O dependente não vê nenhum desses dados, nem pela API (RNF-G-07).

## Dependências e integrações

| Depende de | Para quê | Se falhar |
| --- | --- | --- |
| Identidade e família (RF-I) | Quem pode anotar, conciliar, fechar e reabrir | Sem sessão válida, nada é gravado no servidor; a anotação feita sem internet espera no aparelho (RNF-G-01) |
| Notificações (RF-N), fase 2 | Entregar "o que foi isso?" a quem comprou | Reenvio do push (RF-N-05), sem e-mail; a compra continua pendente no app e no histórico de avisos (RF-G-07) |
| Acesso a notificações do Android, fase 2 | Ler o push dos bancos (RF-G-05) | Anotação manual, como no MVP |
| Push dos apps dos bancos, fase 2 | Saber valor, estabelecimento e meio de pagamento (RF-G-06) | O que não der para ler vai para os responsáveis (RF-G-08) |
| Relatório do software de gestão financeira em XLS, fase 3 | Importar os lançamentos (RF-G-09) | Conciliação manual, como no MVP |

## Fora de escopo

- Classificar gastos em categorias, orçamento e relatórios financeiros: continuam no software de gestão financeira e no dashboard financeiro.
- Saldo, extrato, faturas e Open Finance.
- Compras parceladas como uma anotação por parcela: a anotação é da compra e casa com a primeira parcela, que o software de gestão financeira mostra separada (decidido em 28/11).
- Captura de outros bancos, de iPhone ou de e-mail com nota fiscal.
- Estornos e cancelamentos automáticos: no MVP, a pessoa exclui ou edita a anotação.

## Riscos

| Risco | Tipo | Impacto | Mitigação |
| --- | --- | --- | --- |
| A dor é pequena (cerca de 5 esquecidos por mês) e já tem contorno pela agenda | Valor, alto | O módulo é construído e a família não muda o jeito de fechar o mês | Linha de base em dezembro; critério de parada depois de 4 semanas; captura automática só depois |
| Ninguém cria o hábito de anotar à mão | Usabilidade, alto | O MVP fica sem dados e não valida nada | Padrões que eliminam toques (quem gastou, meio de pagamento, data); atalho na tela inicial do celular; medir anotações por pessoa por semana desde a primeira |
| Duas anotações para a mesma compra | Usabilidade, médio | Pendentes que nunca conciliam e fechamento travado | RF-G-15 e RF-G-17; excluir antes de fechar (RF-G-13) |
| O Android bloqueia a leitura de notificações de app instalado fora da loja | Viabilidade, alto na fase 2 | A captura não funciona | Testar nos dois celulares dos responsáveis antes de construir a fase 2 (spike); os aparelhos estão no Android 15 e 16, que exigem liberar as configurações restritas à mão |
| O texto do push dos bancos muda sem aviso | Viabilidade, médio | Compras deixam de ser lidas | Leitor por banco com testes sobre exemplos anonimizados; RF-G-08; alerta quando a taxa de leitura cair |
| O app de captura é visto como invasivo | Valor e ética, médio | Um dos responsáveis não instala | Lê só os apps cadastrados; mostra o que enviou; dá para pausar; nada além do necessário sai do celular |
| Fechar só com zero pendentes trava o mês quando uma anotação nunca acha lançamento (compra cancelada, anotação errada) | Usabilidade, médio | O administrador exclui anotações só para fechar | Decidido em 28/11 que a exclusão é o caminho (RF-G-04); observar nos primeiros fechamentos se isso incomoda |

## Perguntas em aberto

1. ~~O outro responsável pode fechar e reabrir o mês?~~ Decidido em 28/11: só o administrador.
2. ~~"Fechar o mês" só com zero pendentes ou com um estado "sem correspondência"?~~ Decidido em 28/11: como no protótipo, só com zero anotações pendentes; a anotação que não casa com nenhum lançamento é excluída antes de fechar (RF-G-13).
3. ~~O que faz a família com o push do banco hoje?~~ Respondido em 28/11: o push do banco é fechado sem ação; se vier outro aviso perguntando o que foi a compra, a pessoa anota. Isso confirma o gatilho da fase 2.
4. ~~Compras parceladas: a anotação casa com a primeira parcela ou com todas?~~ Decidido em 28/11: com a primeira parcela. O software de gestão financeira mostra as parcelas separadas.
5. ~~A foto do cupom é usada?~~ Decidido em 28/11: a foto fica no MVP como teste. Se em 4 semanas ninguém anexar, ela sai e reduz custo e risco de privacidade.
6. ~~Por quanto tempo guardar as fotos dos cupons?~~ Decidido em 28/11: 30 dias.
7. ~~O PWA aguenta o atalho de anotação na tela inicial, ou um widget do app de captura seria o atalho de verdade?~~ Decidido em 28/11: começa pelo atalho do PWA (segurar o ícone e escolher "Anotar gasto"). O widget do app de captura só entra se a meta de até 3 toques não se cumprir no uso.
8. ~~Na exportação em XLS, o software de gestão financeira traz a data original da compra no cartão?~~ Respondido em 03/12: não traz, só a data da fatura. O casamento de compras no cartão usa o ciclo da fatura (RF-G-09).
9. Métrica de proteção: o que não pode piorar com o módulo? Uma candidata é o tempo total do fechamento no software de gestão financeira, que não deveria subir por causa da conciliação.
10. ~~Apetite: quanto tempo o MVP merece, dentro do ritmo semanal do projeto, antes de cortar escopo?~~ Decidido em 10/12: 3 semanas, com o corte B do [pitch do ciclo 1](../ciclos/memoria-de-gastos-ciclo-1.md).
