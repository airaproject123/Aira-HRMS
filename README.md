# AIRAOS HRMS

Multi-tenant HRMS — standalone web app now, AIRA OS module later. Turborepo + pnpm
monorepo. See `AIRAOS-HRMS-Build-Document.md` for the authoritative spec.

## Stack
- **API** — NestJS on Fastify, Drizzle ORM, Supabase (Postgres + Auth + Realtime + Storage), BullMQ/Redis.
- **Web** — React 19 + Vite, TanStack Query, React Router v7, Tailwind + shadcn-style UI (indigo, Inter, white sidebar).
- **Shared** — `@airaos/db` (schema + migrations + RLS), `@airaos/types` (Zod DTOs), `@airaos/config` (Tailwind/TS presets).

## Layout
```
apps/api    NestJS backend (modular monolith)
apps/web    React 19 admin dashboard
packages/db Drizzle schema, relations, seed, RLS migration
packages/types  Zod contracts shared by API + web (+ future Flutter)
packages/config Tailwind preset, tsconfig base
infra       docker-compose (dev/prod) + NGINX reverse proxy
```

## Develop
```bash
pnpm install
cp .env.example .env            # fill in Supabase + Redis values
docker compose -f infra/docker-compose.yml up -d   # local Redis

# schema → Supabase (uses DIRECT_URL)
pnpm db:generate
pnpm db:migrate
psql "$DIRECT_URL" -f packages/db/migrations/9999_rls.sql   # RLS + trigger
pnpm db:seed                    # default tenant, roles, permissions

pnpm dev                        # turbo runs api (:3000) + web (:5173)
```

API docs at `/api/docs`. Health at `/api/v1/health`.

## Production
```bash
docker compose -f infra/docker-compose.prod.yml up -d --build
```
Postgres is managed Supabase (no db container). NGINX terminates TLS for `hrms.airaos.io`
and proxies `/api/` → api:3000, `/` → web:80.

## Tenant isolation (non-negotiable)
Drizzle connects with the service role through PgBouncer and **bypasses RLS**, so the
primary isolation layer is the mandatory `tenant_id` predicate in `BaseTenantRepository`
— there is no API to query without it. Postgres RLS is the backstop for any path that
reaches Postgres with a *user* JWT (Realtime, Storage, direct browser SDK calls).

## Roadmap
Phase 1 Foundation · Phase 2 Time (attendance/leave) · Phase 3 Money & flow (payroll/workflow)
· Phase 4 Talent (ATS/performance) · Phase 5 AIRA OS merge (non-breaking by construction).
