#!/usr/bin/env bash
# Verificação do repositório (RNT-20). Roda tudo e no fim diz o que falhou.
#   scripts/verificar.sh         rápida: tipos, lint, fronteiras e testes, sem Docker
#   scripts/verificar.sh --tudo  completa, a que o CI vai rodar (card #115); ganha os testes com Docker no card #118
set -uo pipefail
cd "$(dirname "$0")/.."

case "${1:-}" in
  "" | --tudo) ;;
  *)
    echo "uso: scripts/verificar.sh [--tudo]" >&2
    exit 2
    ;;
esac

if [ ! -d node_modules ]; then
  echo "Faltam as dependências: rode npm ci." >&2
  exit 2
fi

falhas=()
passo() {
  local nome=$1
  shift
  echo "== $nome"
  "$@" || falhas+=("$nome")
}

passo tipos npm run --silent tipos
passo lint npm run --silent lint
passo fronteiras npm run --silent fronteiras
passo testes npm run --silent test

if [ ${#falhas[@]} -gt 0 ]; then
  echo "FALHOU: ${falhas[*]}" >&2
  exit 1
fi
echo "Tudo certo."
