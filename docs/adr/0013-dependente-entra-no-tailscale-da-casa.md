# 13. O dependente entra no Tailscale do perfil casa

Data: 24/12/2026

## Status

Aceita em 24/12/2026 (issue #81). Substitui, no [ADR 0006](0006-mvp-roda-no-pc-de-casa-antes-da-nuvem.md), só a regra "Usuários do Tailscale". O resto do ADR 0006 continua valendo.

## Contexto

O [ADR 0006](0006-mvp-roda-no-pc-de-casa-antes-da-nuvem.md) pôs só os responsáveis na rede privada do Tailscale, porque foi escrito para a Memória de gastos, que não tem tela para o dependente. Depois dele, a Identidade e família virou o primeiro módulo a entrar, e ela também começa no PC de casa ([processos.md](../processos.md), passo 10). Sem Tailscale no aparelho, o dependente não alcança o Ninho nessa etapa.

Forças em jogo:

- **Métrica do módulo** ([PRD da Identidade e família](../prd/identidade-e-familia.md)): as 3 pessoas com conta própria e o papel certo antes de a Memória de gastos entrar.
- **Risco de usabilidade do mesmo PRD:** falta confirmar, no primeiro login, que o dependente entra sozinho pelo e-mail. Se não entrar, o método de login muda, e é melhor saber cedo.
- **Privacidade (RNF-P-08):** o dependente não pode ver finanças. O papel é conferido no servidor em toda rota (RNF-I-01).
- **O que a rede alcança (fato):** a política padrão do Tailscale deixa todos os aparelhos da rede falarem entre si; quando há regras próprias, o que não está liberado é negado ([controle de acesso](https://tailscale.com/docs/features/access-control/acls)). O PC também roda a pilha de desenvolvimento, o Postgres e o painel do Supabase, que não passam pela autorização do Ninho.
- **Limite do plano (fato, consultado em 24/12/2026):** o plano Personal é gratuito, aceita até 6 usuários e inclui regras de acesso ([preços](https://tailscale.com/pricing)). A família tem três pessoas.

## Alternativas consideradas

| Opção | Prós | Contras |
| --- | --- | --- |
| **O dependente entra no Tailscale também** | Cumpre a métrica na casa; testa cedo se ele entra sozinho; cabe no plano gratuito | Mais um aparelho para instalar e manter ligado à rede; mais uma pessoa com alcance ao PC, o que pede regra de acesso |
| O dependente só entra quando o Ninho for para a nuvem | Nada muda na casa | A métrica e o critério de parada do PRD valem só para os responsáveis até a nuvem; o risco de usabilidade fica para depois |

Um endereço público só para o dependente já foi descartado no ADR 0006: expõe a API na internet aberta.

## Decisão

**O dependente entra na rede privada do Tailscale no perfil casa, junto com os dois responsáveis.** (Decisão do mantenedor, 23/12/2026, D4 do [design doc da Identidade e família](../design/identidade-e-familia-design-doc.md).)

- **Usuários:** os três membros da família, cada um com o próprio usuário no Tailscale, e mais ninguém.
- **Acesso ao PC:** a política padrão, que libera tudo, é trocada por uma regra que deixa os aparelhos da família chegarem só às portas HTTPS publicadas pelo `tailscale serve` (PWA, API, Storage e Auth). Postgres, painel do Supabase e a pilha de desenvolvimento ficam fora do alcance. (Confirmado pelo mantenedor em 23/12/2026.)
- **A rede não autoriza.** Estar no Tailscale só permite chegar ao Ninho. O que cada pessoa vê continua decidido pelo papel, no servidor (RNF-I-01).
- **Na nuvem, esta regra acaba:** o Tailscale existe só no perfil casa.

## Consequências

- A métrica das 3 contas e o primeiro login do dependente podem ser medidos na casa, sem esperar a nuvem.
- Um aparelho a mais para instalar e apoiar. Se o Tailscale estiver desligado nele, o Ninho não abre o que depende do servidor.
- O primeiro uso do dependente tem um passo além do login, que é instalar o Tailscale. O mantenedor faz essa instalação antes, para o teste de usabilidade medir só o login do Ninho.
- Passa a ser obrigatório, antes de a família começar: a regra de acesso configurada, e um teste no aparelho do dependente de que o PWA abre e de que as portas do Postgres e do painel do Supabase não respondem.
- Os testes de autorização do RNF-I-01 precisam estar passando antes de um módulo financeiro entrar na casa, porque o dependente passa a alcançar a API.
- Risco aceito: a conta do dependente no Tailscale é mais uma conta de terceiro em nome dele.

**Revisar quando:** o Tailscale mudar o limite de usuários ou as regras de acesso do plano gratuito; ou o aparelho do dependente não conseguir usar o Tailscale. Com a mudança para a nuvem, este ADR deixa de valer.
