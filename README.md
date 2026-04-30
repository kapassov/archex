# Archex

Private SaaS platform for ethical behavioral profiling, assessment links, AI reports, profile comparison, people library, interview kits and profile chat.

## Architecture

- **Frontend/full-stack:** Next.js 15 App Router, React, TypeScript, Tailwind CSS.
- **UI:** Russian business UI, Archex branding, light/dark theme toggle and responsive private app shell.
- **Auth:** NextAuth Credentials with JWT sessions, protected `/app/*` layout and workspace membership checks.
- **Database:** PostgreSQL, Prisma ORM, migrations and seed scripts.
- **Domain layer:** scoring, derived traits, confidence, risk profile and artifact workflow live in `lib/domain`.
- **AI layer:** `lib/ai/service.ts` returns structured JSON sections. If `OPENAI_API_KEY` is empty, deterministic fallback reports are generated.
- **Privacy/RBAC:** private reports are scoped by workspace; public assessment uses unpredictable tokens; API actions validate workspace membership, rate-limit public submissions/chat and write audit logs.
- **Billing:** abstract subscription model in DB, ready for Stripe provider fields.

## Local Run

```bash
npm install
npm run docker:up
npm run db:migrate
npm run db:seed
npm run dev -- --port 3001
```

Local app: `http://localhost:3001`

Docker Desktop must be running before `npm run docker:up`; the app expects PostgreSQL on `localhost:5433`.

Demo account after seed:

```txt
email: demo@archex.local
password: demo12345
```

PostgreSQL is exposed on `localhost:5433` in `docker-compose.yml` to avoid collisions with existing local Postgres on `5432`.

## Environment

Copy `.env.example` to `.env` and adjust:

```txt
DATABASE_URL="postgresql://archex:archex@localhost:5433/archex?schema=public"
NEXTAUTH_URL="http://localhost:3001"
NEXTAUTH_SECRET="replace-with-a-strong-secret"
APP_URL="http://localhost:3001"
OPENAI_API_KEY=""
OPENAI_MODEL="gpt-4.1-mini"
AI_REPORT_MODE="auto"
```

Set `AI_REPORT_MODE="fallback"` to force local deterministic reports.

## Seed Data

The seed creates:

- 24 categories: 8 psychotypes, 8 male archetypes, 8 female archetypes.
- 240 questions with required ID ranges: `161-240`, `241-320`, `321-400`.
- `trait_mappings` for 16 derived traits.
- demo user and personal workspace.

`afd.txt` currently contains 160 question texts. The seed preserves those texts exactly and marks missing female archetype texts with `source = "generated_placeholder_pending_source"` so they can be replaced without changing DB structure or scoring logic.

## Core Scenario

1. Register or login.
2. Complete onboarding and your own test.
3. Create an assessment link in `/app/links/new`.
4. Open `/assessment/[token]` as another person.
5. Complete the gender-aware test.
6. Open the created person card in `/app/people`.
7. Review report, risk profile, comparison and AI chat.
8. Add notes/tags and manage status.
9. Export workspace data from `/app/settings`.

## Verification

```bash
npm run typecheck
npm run lint
npm run test
npm run test:e2e
npm run build
npx prisma validate
```

`npm run test` covers domain scoring. `npm run test:e2e` is a Playwright smoke suite for the public auth surface and will reuse the local server on `3001` when it is already running.
# archex
