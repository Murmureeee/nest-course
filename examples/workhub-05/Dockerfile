FROM node:24-bookworm-slim AS base
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && npm install -g pnpm@11.21.0
COPY package.json pnpm-lock.yaml ./
COPY docker-pnpm.yaml ./pnpm-workspace.yaml

FROM base AS build
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm run build

FROM build AS prepare
CMD ["sh", "-c", "pnpm exec prisma migrate deploy && node prisma/grant.ts && node prisma/seed.ts"]

FROM base AS production-deps
RUN pnpm install --prod --frozen-lockfile

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
COPY --from=production-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
