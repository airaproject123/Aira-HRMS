# --- builder ---
FROM node:22-alpine AS builder
RUN corepack enable
WORKDIR /repo

# Workspace manifests first for better layer caching.
COPY package.json pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY packages/db/package.json packages/db/
COPY packages/types/package.json packages/types/
COPY packages/config/package.json packages/config/
COPY apps/api/package.json apps/api/

RUN pnpm install --frozen-lockfile=false

# Source
COPY packages ./packages
COPY apps/api ./apps/api

RUN pnpm --filter @airaos/api build
# Deploy a pruned, production node_modules for the api into /app
RUN pnpm --filter @airaos/api --prod deploy /app

# --- runner ---
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /repo/apps/api/dist ./dist
COPY --from=builder /repo/apps/api/package.json ./package.json
EXPOSE 3000
CMD ["node", "dist/main.js"]
