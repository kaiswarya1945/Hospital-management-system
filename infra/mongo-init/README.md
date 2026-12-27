# MongoDB Database Layer (`infra/mongo-init/`)

This directory contains the complete, standalone MongoDB persistence layer for the Smart Hospital Management System (SHMS), aligned with [`docs/spec.md`](../../docs/spec.md) section 7.

## Scripts (executed in lexicographical order)

| Script | Purpose |
| --- | --- |
| `01-init-replica-set.js` | Initializes single-node replica set `rs0` so multi-document transactions work locally (slot reservation + appointment creation + audit event). |
| `02-collections-and-validators.js` | Creates all **15 collections** with strict `$jsonSchema` validation (`validationLevel: "strict"`, `validationAction: "error"`). |
| `03-indexes.js` | Creates all unique constraints and query-supporting indexes (including unique `(doctorId, startAt)` on `appointment_slots`). |
| `04-seed-data.js` | Inserts idempotent **synthetic** development seed records (zero real patient data, placeholder BCrypt-format hashes only). |
| `validate-schema.mjs` | Pure Node.js verifier that checks syntax, validators, required indexes, and seed referential integrity without needing `mongosh`. |

## Key Constraints & Concurrency Guarantees

- **No double-booking:** `appointment_slots` enforces a unique compound index `ux_appointment_slots_doctor_startAt` on `{ doctorId: 1, startAt: 1 }`. Booking performs an atomic conditional update `AVAILABLE -> RESERVED` inside a replica-set transaction.
- **UTC instants:** All appointment, slot, exception, prescription, invoice, audit, and notification timestamps use BSON `date` in UTC.
- **Money representation:** All fees, treatment prices, invoices, and payments store integer minor units (`amountMinor`, `consultationFeeMinor`, `priceMinor`) plus ISO-4217 `currency`.
- **Immutable prescriptions:** `prescriptions` uses a unique index on `{ appointmentId: 1, revision: -1 }`. Amendments insert linked new revisions instead of mutating issued records.
- **Idempotent payments:** `payments` enforces unique `providerRef`.
- **Redacted audit log:** `audit_events` records append-only operational summaries without clinical details or credentials.

## Verification

Run without MongoDB installed:

```bash
npm run db:validate
```

Run with Docker Compose (starts MongoDB `rs0` + runs all init scripts automatically):

```bash
docker compose up -d mongodb mongo-init
```
