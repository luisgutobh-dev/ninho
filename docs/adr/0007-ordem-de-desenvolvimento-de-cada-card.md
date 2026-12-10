# 7. Cada card nasce pelos casos de uso com adaptadores em memória, e o banco real vem depois

Data: 04/12/2026

## Status

Aceita em 10/12/2026. Não substitui o [ADR 0005](0005-ambiente-local-espelha-a-nuvem.md): o ambiente local continua rodando os mesmos adaptadores de produção. Os adaptadores em memória deste ADR são dublês de desenvolvimento e de teste, não um ambiente.

## Contexto

O Ninho é um monólito modular com arquitetura hexagonal dentro de cada módulo (RNT-02): o domínio e os casos de uso ficam no centro, as portas são interfaces declaradas pela aplicação, e banco, fila, armazenamento e telas são adaptadores ([design doc da Memória de gastos](../design/memoria-de-gastos-design-doc.md), seção 3). O [processo](../processos.md) (passo 12) já pede testes antes do código e uma pirâmide com muitos testes de domínio, mas não diz em que ordem as camadas de um card são construídas.

As forças em jogo:

- **Orientação de quem criou o padrão.** Alistair Cockburn, no artigo [Hexagonal Architecture](https://alistair.cockburn.us/hexagonal-architecture/) (2005), sugere uma ordem de desenvolvimento: primeiro testes automáticos pela porta de entrada (no texto, com o FIT, o Framework for Integrated Test de Ward Cunningham) com o banco mockado; depois a interface gráfica sobre o mock; depois testes de integração com um banco de teste real; por fim, produção.
- **Inversão de dependência.** A porta deve falar a língua do caso de uso (`pendentesDe(mes)`), não a do ORM (`findMany`). Quando o esquema do banco nasce primeiro, a porta tende a copiá-lo.
- **Ferramentas ainda não escolhidas.** O acesso a dados (D3 do design doc) e o front (D1) ainda são ADRs abertos. Os casos de uso não deveriam esperar por eles.
- **Invariantes que só o banco garante.** Parte das regras depende do Postgres: o bloqueio no fechamento do mês, a idempotência do PUT da anotação, os índices únicos (seção 13 do design doc). Um mock não prova nada disso.
- **Desenvolvimento com agentes.** Cada card é um prompt para um agente (passo 11 do processo). Uma ordem fixa por card diz ao agente o que fazer primeiro e o que conta como terminado.
- **Feedback da família.** Os protótipos já existem (`docs/design/prototipos/`). Ver a tela funcionando cedo ajuda a pegar erro de fluxo antes de existir tabela.

## Alternativas consideradas

| Opção | Prós | Contras |
| --- | --- | --- |
| **Ordem do Cockburn: casos de uso com adaptadores em memória, tela sobre eles, adaptador real com banco de teste, produção** | Domínio e casos de uso testados em milissegundos, sem Docker; a porta nasce na língua do caso de uso; D1 e D3 podem ser decididos depois dos primeiros casos de uso; a tela roda cedo | Dois adaptadores por porta de saída para manter; o adaptador em memória pode divergir do real; o que só o banco garante aparece só no terceiro passo |
| Banco primeiro: migração e esquema, depois repositório, serviço e tela | Ordem familiar; o que o banco garante é testado desde o início; um adaptador só | O esquema vira a forma do domínio e a porta copia o ORM; os testes de caso de uso precisam de container desde o primeiro dia; nada roda antes de D3 |
| Tela primeiro, de fora para dentro pelo E2E | Começa pelo que a família vê; o teste de aceite guia o resto | Testes E2E lentos e frágeis no centro do ciclo, contra a pirâmide do passo 12; o domínio tende a ficar no controller |
| Sem ordem fixa: cada card decide | Flexível | O agente escolhe sozinho a cada card; a revisão não tem critério de "terminado por camada" |

## Decisão

**Cada card que cria ou muda um caso de uso segue a ordem do Cockburn, em quatro passos, e só termina no passo 4.**

| Passo | O que se constrói | Como se testa | Adaptadores de saída |
| --- | --- | --- | --- |
| 1. Casos de uso | Domínio, casos de uso e portas, em `aplicacao/` e `dominio/` | Testes de aplicação chamando o caso de uso pela porta de entrada (o papel do FIT), sem NestJS e sem banco | Em memória (repositório, relógio fixo, publicador que guarda o que recebeu) |
| 2. Tela sobre o mock | Adaptador de entrada (controller REST) e a tela do PWA | A tela roda contra a API ligada aos adaptadores em memória; contrato OpenAPI conferido | Em memória |
| 3. Adaptador real | Migração e adaptador de saída real (Postgres, Storage) | Testes de integração com banco de teste real (Supabase local e Testcontainers, [ADR 0005](0005-ambiente-local-espelha-a-nuvem.md)), incluindo as invariantes que só o banco garante | Reais |
| 4. Produção | Ligação dos adaptadores reais no módulo NestJS | Deploy atrás da feature flag (RNT-19), primeiro no PC de casa ([ADR 0006](0006-mvp-roda-no-pc-de-casa-antes-da-nuvem.md)) | Reais |

Regras:

- **Uma suíte de contrato por porta.** Os mesmos testes rodam contra o adaptador em memória e contra o real. É o que impede o mock de divergir.
- **Adaptador em memória não vai para produção.** A escolha entre memória e real é feita no módulo NestJS por configuração, e a configuração de produção só aceita os reais. Ele também não é a versão simplificada (seção 9 do design doc), que é um adaptador real mais barato.
- **Card sem tela pula o passo 2.** Card só de adaptador (por exemplo, trocar a fila) começa no passo 3.
- **Um card pode virar mais de um PR** (seção 14 do design doc), mas o card só vai para "Feito" com o passo 4 concluído.
- **O walking skeleton** (passo 10 do processo) passa pelos quatro passos de uma vez, porque seu objetivo é provar o caminho até produção.

## Consequências

- Os casos de uso da Memória de gastos podem começar antes de D1 e D3 estarem decididos.
- A porta de saída nasce na língua do caso de uso, como pede a inversão de dependência.
- O ciclo do agente fica mais rápido: a maior parte dos testes não precisa de Docker.
- Cada porta de saída passa a ter dois adaptadores e uma suíte de contrato. É mais código para manter.
- Bug que só o banco revela (bloqueio, índice, idempotência) só aparece no passo 3. Por isso o passo 3 é obrigatório antes de "Feito", e as invariantes de banco listadas no card viram testes de integração.
- Passa a ser obrigatório: o card dizer em que passo está; a fitness function do RNT-20 impedir que `aplicacao/` importe adaptador; a configuração de produção recusar adaptador em memória.
- Risco aceito: a tela vista no passo 2 pode se comportar diferente com o banco real (latência, erros de concorrência).

**Revisar quando:** em três cards seguidos aparecer no passo 3 um bug que a suíte de contrato deveria ter pegado, ou quando manter os adaptadores em memória custar mais do que o tempo que eles economizam nos testes.
