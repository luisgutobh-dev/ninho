# Event storming: Identidade e família

10/12/2026 · Process Level, formato do [DDD Crew](https://github.com/ddd-crew/eventstorming-glossary-cheat-sheet) · Aprovado pelo mantenedor no passo 6 (issue #66, PR #68); revisão de status em 28/12/2026

Sessão feita pelo agente redator e decidida pelo mantenedor, a partir do [PRD do módulo](../prd/identidade-e-familia.md) (RF-I-01 a 06, RNF-I-01 a 04), do [mapa estratégico](../ddd/mapa-estrategico.md) e dos protótipos `Familia` e `FamiliaEstados` ([design](../design/README.md)). Cobre o contexto Identidade e a fronteira dele com o provedor de login.

## Legenda

| Post-it | Cor | O que é |
| --- | --- | --- |
| Evento de domínio | Laranja | Um fato do negócio, no passado |
| Comando | Azul | Uma intenção, no imperativo |
| Ator | Amarelo | Quem dá o comando |
| Política | Lilás | Uma regra do tipo "sempre que X, faça Y", sem ninguém clicando |
| Sistema externo | Rosa claro | Quem está fora do Ninho |
| Ponto quente | Rosa | Dúvida, risco ou conflito |

## Linha do tempo

```mermaid
flowchart LR
  classDef evento fill:#F9A64A,stroke:#B86E1E,color:#000
  classDef comando fill:#7FB3E8,stroke:#3A6EA5,color:#000
  classDef ator fill:#F7E26B,stroke:#B8A42A,color:#000
  classDef politica fill:#C9A8E8,stroke:#7A55A5,color:#000
  classDef externo fill:#F4C6D7,stroke:#B5738C,color:#000

  A0((Pessoa)):::ator --> C0[PedirLinkMagico]:::comando --> prov[Provedor de login]:::externo --> E0[ContaAutenticada]:::evento
  A0 --> C1[CriarFamilia]:::comando --> E1[FamiliaCriada]:::evento
  A1((Administrador)):::ator --> C2[Convidar]:::comando --> E2[ConviteCriado]:::evento
  A1 --> C3[CancelarConvite]:::comando --> E3[ConviteCancelado]:::evento
  A0 --> C4[AceitarConvite]:::comando --> E4[MembroAdicionado]:::evento
  A1 --> C5[AlterarPapel]:::comando --> E5[PapelAlterado]:::evento
  A1 --> C6[RemoverMembro]:::comando --> E6[MembroRemovido]:::evento
  A2((Membro)):::ator --> C7[SairDaFamilia]:::comando --> E6
  A2 --> C8[AlterarPerfil]:::comando --> E8[PerfilAlterado]:::evento
  E6 --> P1[[Sempre que um membro é removido, encerre as sessões dele]]:::politica --> prov
  A2 --> R[Pedido a qualquer módulo] --> P2[[Sempre que um pedido chega, confira membro e papel na Identidade]]:::politica --> E9[AcessoNegado]:::evento
```

## Eventos

| # | Evento | Comando ou política | Ator | Contexto | Fase |
| --- | --- | --- | --- | --- | --- |
| 1 | `ContaAutenticada` | `PedirLinkMagico` e abrir o link que chegou no e-mail (RF-I-05). Acontece no provedor de login e entra na Identidade pela ACL | Pessoa (com ou sem família) | Provedor de login → Identidade | Walking skeleton |
| 2 | `FamiliaCriada` | `CriarFamilia`, recusado se a pessoa já é membro de uma família ou se o nome da família ou o da pessoa está vazio (RF-I-01). Quem cria entra como membro com o papel administrador no mesmo evento | Pessoa autenticada sem família | Identidade | Walking skeleton |
| 3 | `ConviteCriado` | `Convidar` com o papel escolhido; o convite vale 7 dias e serve uma vez (RF-I-02, RNF-I-04) | Administrador | Identidade | MVP |
| 4 | `ConviteCancelado` | `CancelarConvite` | Administrador | Identidade | MVP |
| 5 | `MembroAdicionado` | `AceitarConvite`, recusado se o convite foi usado, venceu ou foi cancelado (RF-I-02). O convite passa a usado no mesmo evento | Pessoa convidada, já autenticada | Identidade | MVP |
| 6 | `PapelAlterado` | `AlterarPapel`, recusado se deixaria a família sem administrador ou se tornaria administrador um dependente (RF-I-03) | Administrador | Identidade | MVP |
| 7 | `MembroRemovido` | `RemoverMembro` ou `SairDaFamilia`, com o motivo (removido ou saiu). Recusado para o único administrador (RF-I-03, RF-I-04) | Administrador, ou o próprio membro | Identidade | MVP |
| 8 | `PerfilAlterado` | `AlterarPerfil`: nome e cor, só do próprio perfil; a cor não pode ser a de outro membro ativo (RF-I-06) | Membro | Identidade | MVP |
| 9 | `MembroApagado` | `ApagarMembro`, a pedido (RNF-P-15): o nome vira "Ex-membro", e-mail e cor somem e a conta é apagada no provedor de login (D6 do design doc, 24/12/2026) | Administrador, ou o próprio membro pelo perfil | Identidade → todos os contextos que mostram pessoas | MVP |
| 10 | `AcessoNegado` | Política "sempre que um pedido chega, confira membro e papel na Identidade" (RNF-I-01, RNF-I-03) | Sistema | Identidade, a pedido de qualquer contexto | Walking skeleton |

O convite vencido não tem evento: vencer é passar a data, e quem abre o link confere a data na hora (`AceitarConvite` recusa). Nada no Ninho precisa reagir ao vencimento.

As preferências de aviso (RF-I-06, fase 2) não aparecem aqui: o dado é das Notificações ([mapa estratégico](../ddd/mapa-estrategico.md#contextos-supporting-e-generic)), e a tela da Identidade e família só as mostra.

## Decisões da sessão

- **O login é do provedor, a família é do Ninho.** Link mágico, sessão e recuperação de acesso (RF-I-05, RNF-I-02) são do provedor de login, um sistema externo, atrás de uma ACL (decidido em 10/12). A Identidade recebe só "esta conta foi autenticada" e decide, por conta própria, se ela é membro e com que papel.
- **Conta não é membro.** Conta é quem se autentica (e-mail); membro é a conta dentro da família, com papel e perfil. Uma conta autenticada sem família só pode criar uma família ou aceitar um convite.
- **Um agregado, a Família.** Membros e convites ficam dentro dela, porque as invariantes que importam (pelo menos um administrador, cor única, convite que serve uma vez) olham para a família inteira, e a família tem três pessoas: não há disputa de escrita. Aceitar o convite e adicionar o membro ficam numa transação só (decidido em 10/12).
- **Sair é remover a si mesmo.** `SairDaFamilia` publica o mesmo `MembroRemovido` que `RemoverMembro`, com o motivo diferente (RF-I-04).
- **Membro removido continua na família, como removido.** Perde o acesso na hora, mas o nome continua resolvível pelo id, para o que ele criou aparecer "com o nome dele" nos outros módulos, que guardam só o id (RF-I-04, decidido em 10/12).
- **O papel é conferido na Identidade a cada pedido.** É o que garante a remoção imediata (RNF-I-03) e a troca de papel "a partir do próximo pedido" (RF-I-03). Os eventos públicos servem a quem precisa mostrar nome e cor, não para autorizar (decidido em 10/12; corrige a cópia local por evento que o mapa estratégico previa).
- **Papel tem três valores.** Administrador, responsável e dependente. "Administrador é sempre responsável" (RF-I-03) sai de graça: não existe dependente administrador.
- **O evento pivô do módulo é `MembroAdicionado`.** É ele que leva cada pessoa da família para dentro do Ninho, e é a métrica do PRD.

## Pontos quentes

1. **Apagamento a pedido versus "com o nome dele" (resolvido no [design doc](../design/identidade-e-familia-design-doc.md), D6, aceito em 24/12).** O RNF-P-15 apaga o membro a pedido; o RF-I-04 mantém o nome no que ele criou. O apagamento troca o nome por "Ex-membro", apaga e-mail, cor e a conta no provedor, e publica `MembroApagado`, para que quem guardou o nome em cache o troque por "Ex-membro".
2. **Link de convite repassado (risco aceito pelo PRD).** O convite não é preso a um e-mail: quem abrir primeiro entra com o papel do convite (RF-I-02, "o administrador manda o link por onde quiser"). A proteção é servir uma vez, vencer em 7 dias e o administrador ver quem entrou.
3. **Conta que já é membro abre um convite (resolvido no design doc, 6.3).** O Ninho recusa com "Você já faz parte de uma família", e o convite continua pendente, como o RF-I-01 faz com "criar outra família".
4. **Sessões encerradas na remoção.** A política 1 é reforço; quem garante o RNF-I-03 é a conferência a cada pedido. Se o provedor não encerrar sessões, nada quebra.
