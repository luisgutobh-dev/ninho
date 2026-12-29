# 15. O backup da casa espera a Memória de gastos

Data: 29/12/2026

## Status

Aceita em 29/12/2026 (issue #135). Substitui em parte:

- o [ADR 0014](0014-perfil-casa-roda-em-ubuntu.md): a seção "Backup", o aviso de falha do backup e o teste de restauração antes de a família começar;
- o [ADR 0006](0006-mvp-roda-no-pc-de-casa-antes-da-nuvem.md): a exigência da tarefa de backup com teste de restauração antes de a família começar.

O resto dos dois continua valendo, inclusive a cópia local do banco antes de cada migração.

## Contexto

O ADR 0014 escolheu o Google Drive, pelo rclone, e deixou um risco em aberto: não conseguir publicar o aplicativo no Google. O risco se confirmou em 29/12/2026. O botão de publicar fica desligado, e o [guia do rclone](https://github.com/rclone/rclone/blob/master/docs/content/drive.md#making-your-own-client_id) diz que, nesse caso, o Google pede uma página inicial e uma política de privacidade. Sem publicar, o acesso expira a cada 7 dias. O destino voltou ao mantenedor, como o ADR previa.

Forças em jogo:

- **O que há para perder agora:** o código está no GitHub. No primeiro ciclo, o banco da casa só tem a conta e a família, que se refazem em minutos.
- **O que haverá depois:** com a Memória de gastos, perder o disco é perder meses de anotações, que não se refazem.
- **RNF-P-10:** pede cópia automática e criptografada, com restauração testada. Adiar é descumprir o requisito na casa por um tempo, e isso precisa de um limite claro.
- **Tempo:** o ciclo 1 estava com folga de cerca de 1 card.

## Alternativas consideradas

| Opção | Prós | Contras |
| --- | --- | --- |
| **Adiar até antes do primeiro gasto real** | Nada para configurar agora; libera 1 card do ciclo 1; o destino é escolhido sabendo o tamanho real dos dados | Perder o disco neste ciclo obriga a recriar as contas e a família; um card a mais no ciclo da Memória de gastos |
| Publicar o aplicativo, com site e política no GitHub Pages | Mantém o ADR 0014 como está | Duas páginas públicas para manter, só para uma cópia que ainda não protege nada de valor |
| E-mail do Ninho, com a cópia anexada | Usa a senha de app que o login já exige; fica fora de casa | O Gmail limita o anexo a [25 MB](https://support.google.com/mail/answer/6584?hl=pt-BR), e as fotos de cupons não cabem; login e cópias na mesma conta |
| HD externo ou pendrive | Sem conta nem internet; cabe tudo | Fica na mesma casa que o PC; precisa estar sempre conectado |
| OneDrive, pelo rclone | Não exige registrar aplicativo; cabe tudo; fora de casa | Mais uma conta, só do Ninho; o acesso expira após 90 dias sem uso |

## Decisão

**A casa roda sem backup enquanto só guardar contas e a família. Nenhum gasto real entra no Ninho antes de um backup automático estar no ar e ter sido restaurado com sucesso.** (Decidido pelo mantenedor em 29/12/2026.)

- Na casa, a flag `memoria-de-gastos` só é ligada para a família depois do teste de restauração.
- O destino é escolhido no começo do ciclo da Memória de gastos, entre as opções acima, e vira um ADR novo. O Google Drive com aplicativo próprio fica descartado, a não ser que o Google mude a exigência.
- Continuam valendo para esse backup as outras regras do ADR 0014: a cada 24 horas, criptografado com `age` e com a chave privada fora do PC, cópias de 8 semanas, aviso quando falhar.
- Outro dado real que não se refaz em minutos segue a mesma regra dos gastos.

## Consequências

- O card de backup sai do ciclo 1 da Identidade e família e entra no ciclo 1 da Memória de gastos.
- O mantenedor não precisa de projeto no Google Cloud. A conta Gmail do Ninho continua necessária para o login (ADR 0008).
- Risco aceito: se o disco do PC falhar antes disso, a família entra e se cadastra de novo.
- A cópia antes de cada migração fica no mesmo disco. Ela protege de uma migração errada, não da perda do PC.
- A mudança para a nuvem não é afetada: lá valem os ADRs 0002 e 0004.

**Revisar quando:** começar o ciclo da Memória de gastos, ou antes, se outro módulo for guardar dado real na casa.
