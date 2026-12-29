#!/usr/bin/env bash
# Desenha todos os diagramas Mermaid dos arquivos .md e falha se algum tiver erro.
# Precisa de Node e de um Chrome (PUPPETEER_EXECUTABLE_PATH aponta para ele).
set -euo pipefail
cd "$(dirname "$0")/.."

saida=$(mktemp -d)
trap 'rm -rf "$saida"' EXIT
export saida
# O Ubuntu do GitHub não deixa o Chrome criar o sandbox; aqui ele só abre o repositório.
echo '{"args":["--no-sandbox"]}' > "$saida/puppeteer.json"

# Sem embutir fontes: elas vêm da internet, e uma queda lá reprovava diagrama bom.
conferir() {
  local destino
  destino=$(mktemp -d -p "$saida")
  if npx -y @mermaid-js/mermaid-cli@12.2.0 -q --no-font-embed -p "$saida/puppeteer.json" -i "$1" -o "$destino/saida.md"; then
    echo "ok: $1"
  else
    echo "ERRO: diagrama Mermaid inválido em $1" >&2
    return 1
  fi
}
export -f conferir

# Quatro arquivos por vez.
git grep -lz '^ *```mermaid' -- '*.md' | xargs -0 -P4 -I{} bash -c 'conferir "$1"' _ {}
