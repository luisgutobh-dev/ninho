# As duas imagens do Ninho: monolito (a mesma do Lightsail, ADR 0006) e pwa.
# Sem recursos do BuildKit: o Docker do Ubuntu não traz o buildx.
# O digest garante o mesmo conteúdo sempre; o Dependabot propõe as versões novas.
FROM node:22.24.0-trixie-slim@sha256:45721e27b64d8e502e2f73c1662ecc4ec1e21da6c750402cbff7b508b4e42298 AS construcao
WORKDIR /app
COPY package.json package-lock.json prisma.config.ts ./
COPY pwa/package.json pwa/
COPY prisma prisma
RUN npm ci
COPY . .
RUN npm run build

FROM node:22.24.0-trixie-slim@sha256:45721e27b64d8e502e2f73c1662ecc4ec1e21da6c750402cbff7b508b4e42298 AS dependencias
WORKDIR /app
COPY package.json package-lock.json ./
# Só o que o monólito usa rodando. O postinstall gera o cliente do Prisma, que já vem no build.
RUN npm ci --omit=dev --ignore-scripts --workspaces=false

FROM node:22.24.0-trixie-slim@sha256:45721e27b64d8e502e2f73c1662ecc4ec1e21da6c750402cbff7b508b4e42298 AS monolito
WORKDIR /app
# Dentro do contêiner; quem decide o que abre no PC é o compose.
ENV NODE_ENV=production PORT=3000 ESCUTAR_EM=0.0.0.0
COPY package.json ./
COPY --from=dependencias /app/node_modules node_modules
COPY --from=construcao /app/dist dist
USER node
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --start-interval=1s \
  CMD ["node", "-e", "fetch(`http://127.0.0.1:${process.env.PORT}/saude`).then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "dist/main.js"]

FROM caddy:2.11.9-alpine@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0 AS pwa
# O programa vem com permissão para portas baixas, e sem ela o contêiner restrito do compose não o abriria.
RUN setcap -r /usr/bin/caddy
COPY casa/Caddyfile /etc/caddy/Caddyfile
COPY --from=construcao /app/pwa/dist /srv
USER nobody
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --start-interval=1s \
  CMD ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:8080/"]
