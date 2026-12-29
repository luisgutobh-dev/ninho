#!/usr/bin/env bash
# Separa o que o revisor de segurança lê (card #117): revisao/pr.diff e revisao/descricao.md.
#   scripts/separar-pr.sh <arquivo do evento do GitHub>
# Roda na raiz do repositório, no commit que o GitHub monta para o PR: o primeiro pai é a main.
set -euo pipefail

# O .gitattributes do PR poderia tirar código do diff ("*.ts -diff"). Este arquivo vale mais que ele.
atributos=$(git rev-parse --git-path info/attributes)
mkdir -p "$(dirname "$atributos")" revisao
echo '* !diff' >"$atributos"

git diff HEAD^1 HEAD >revisao/pr.diff
jq -r '"# " + .pull_request.title + "\n\n" + (.pull_request.body // "")' "$1" >revisao/descricao.md
