# BookFlow — Salon & Business SaaS

A multi-tenant SaaS platform for service businesses (salons, barbershops). Three portals: Business Owner, Client, and Admin. Features appointment booking, inventory/product management, real-time messaging, analytics/revenue tracking, and subscription management (KES 800/month via KCB Paybill 522533, Account 1331698758) with a 7-day free trial.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/app run dev` — run the React frontend
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL`, `SESSION_SECRET`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite, Tailwind CSS v4, shadcn/ui, TanStack Query, Wouter routing
- API: Express 5
- DB: PostgreSQL + Drizzle ORM (`lib/db`)
- Auth: Replit OIDC (`lib/replit-auth-web`)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec → `lib/api-client-react`)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/db/src/schema/app.ts` — canonical DB schema (all tables)
- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth for generated hooks)
- `lib/api-client-react/src/generated/` — generated React Query hooks + Zod schemas (do not edit manually)
- `artifacts/api-server/src/routes/` — all Express routes (auth, users, businesses, services, products, appointments, messages, analytics, subscription, admin)
- `artifacts/app/src/pages/` — all React pages: `business/`, `client/`, `admin/`, `landing.tsx`, `onboarding.tsx`, `book-appointment.tsx`
- `artifacts/app/src/components/layout.tsx` — shared `DashboardLayout` (business/client/admin)

## Architecture decisions

- **Contract-first API**: OpenAPI spec defined first, hooks/schemas generated from it — never hand-write fetch calls.
- **Multi-tenant via businessId**: every appointment, service, product, message scoped to a `businessId` foreign key.
- **Revenue auto-recorded**: when appointment status → "completed", a row is inserted into `revenueRecordsTable` automatically (no manual step).
- **Subscription tiers**: `trial` (7-day) → `active` → `expired`/`revoked`. Enforced in API middleware; business owner warned in UI when ≤3 days remain.
- **Replit Auth OIDC**: sessions managed server-side via express-session + pg store; client uses `/api/auth/user` to hydrate auth state.

## Product

- **Landing page** (`/`) — marketing page with "Get Started" / "Book a Service" CTAs
- **Onboarding** (`/onboarding`) — new users pick role (business owner vs client) and set up profile
- **Business portal** (`/business/*`) — dashboard (revenue + analytics), appointments (confirm/complete/cancel), services CRUD, products CRUD, chat with clients, settings, subscription management
- **Client portal** (`/client/*`) — dashboard, appointment history, chat with businesses, leave reviews
- **Admin portal** (`/admin/*`) — platform stats, manage all businesses (toggle subscription, delete)
- **Public booking page** (`/book/:businessId`) — 3-step flow: pick service → pick date/time slot → confirm

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- `req.params.XYZ` requires `as string` cast due to Express 5 types returning `string | string[]`.
- DB `decimal` columns must be `Number(value)` in API responses.
- Admin toggle only accepts `"active"` | `"revoked"` | `"expired"` (not `"trial"`).
- Never use `console.log` in server code — use `req.log` in routes, `logger` singleton elsewhere.
- Do NOT run `pnpm dev` at workspace root — use `restart_workflow` instead.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
