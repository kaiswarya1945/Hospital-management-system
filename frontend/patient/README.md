# Smart Hospital Management System (SHMS) — CarePoint

> **Scope:** Frontend monorepo (3 independent React + Vite + TypeScript portals) + MongoDB persistence layer (`infra/mongo-init/`). **No backend service is included** per the current phase constraint.

## Architecture

```text
smart-hospital-management/
├── apps/
│   ├── patient-web/      # React 19 + Vite + TypeScript (port 5173)
│   ├── doctor-web/       # React 19 + Vite + TypeScript (port 5174)
│   └── admin-web/        # React 19 + Vite + TypeScript (port 5175)
├── packages/
│   ├── ui/               # Shared CarePoint design tokens + accessible UI primitives
│   ├── api-client/       # Zod schemas, typed /api/v1 REST client + in-browser demo adapter
│   └── config/           # Shared TypeScript & ESLint configs
├── infra/
│   └── mongo-init/       # Replica set init, 15 strict $jsonSchema collections, indexes, synthetic seeds
├── compose.yaml          # MongoDB (rs0) + 3 independent frontend Nginx containers (no backend)
└── .env.example
```

### API Modes (`VITE_API_MODE`)

- **`demo` (default for this phase):** Uses the in-browser `createDemoApiClient` adapter inside `@shms/api-client` (in-memory only — **no medical records stored in `localStorage`**, cleared on logout). Implements all PRD business rules including atomic slot conflict detection (`409`), role/ownership enforcement (`403`), immutable prescription revisions, leave allowance/conflict blocking, rescheduling audit history, and clearly labelled simulated payments.
- **`rest`:** Switches seamlessly to `createRestApiClient`, which targets the exact `/api/v1` REST contract defined in `spec.md` once the shared backend API is built in a later phase.

## Synthetic Demo Accounts (`demo` mode only)

| Portal | URL | Email | Password |
| --- | --- | --- | --- |
| Patient | `http://localhost:5173` | `maya.patel@example.com` | `demo1234` |
| Doctor | `http://localhost:5174` | `elena.rossi@carepoint.example` | `demo1234` |
| Super Admin | `http://localhost:5175` | `admin@carepoint.example` | `demo1234` |

*(Auth pages intentionally do not display or autofill credentials in the UI.)*

## Quick Start (Local Development)

```bash
npm install

# Run each independent portal in its own terminal
npm run dev:patient   # http://localhost:5173
npm run dev:doctor    # http://localhost:5174
npm run dev:admin     # http://localhost:5175
```

## Verification Commands

```bash
# Validate MongoDB JSON Schemas, indexes & synthetic seed referential integrity (no mongosh required)
npm run db:validate

# Type-check all workspaces
npm run typecheck

# Run Vitest + React Testing Library test suites
npm test

# Production Vite builds for all three apps
npm run build
```

## Docker Compose (Frontend + MongoDB Only)

```bash
cp .env.example .env
docker compose up --build
```

Services started:
- `mongodb` (`localhost:27017`, single-node replica set `rs0`)
- `mongo-init` (applies replica set init, 15 strict `$jsonSchema` validators, unique/compound indexes, and idempotent synthetic seeds)
- `patient-web` (`http://localhost:5173`)
- `doctor-web` (`http://localhost:5174`)
- `admin-web` (`http://localhost:5175`)

## Design Notes

- Follows the CarePoint palette in `COLOR_PALETTE.md`: teal `#3494A4`, hover `#277786`, subtle `#E7F3F5`, aqua `#9DCCD5`, mist gradient, `#F2F2F2` canvas, `#FFFFFF` cards, `#D9DBDD` borders, `#101010` primary text/CTAs, and semantic status colours paired with icons and text labels.
- Note: `docs/design.md` was referenced in the prompt but was not present in the attached documents or workspace; layouts follow `COLOR_PALETTE.md`, `PRD.md`, and `spec.md`.
- This is a **prototype MVP** using synthetic data only — not certified for real patient data or real payments.
