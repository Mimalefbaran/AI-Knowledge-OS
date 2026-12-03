# AI Knowledge OS

A web-first, personal-first knowledge workspace designed around immutable source material, traceable derived knowledge, permission-aware retrieval, and user-controlled memory.

## Repository status

This is a **new greenfield repository** created under explicit approval on 2026-12-01. Version 1.51.0 and its repository-specific defect report are not this project's baseline.

- Current stage: **S0 — Greenfield stabilization**
- S0-01: **complete; ready for human stage closure**
- Feature freeze: **ON until S0 is explicitly closed in STATUS.md**
- Client direction: **responsive React web app first**; Electron is deferred to a later client stage.
- Review branch: `automation/s0-lockfile-bootstrap`

The hosted S0 bootstrap run on 2026-12-03 passed the full quality gate, dependency audit, and real PostgreSQL compatibility check. The committed `package-lock.json` uses lockfileVersion 3 and preserves all five approved direct dependency pins. `npm audit --audit-level=moderate` reports zero vulnerabilities after the separately approved scoped minimatch override. See `STATUS.md` for the gate-by-gate evidence.

## Governing documents

1. [`AGENTS.md`](./AGENTS.md) — mandatory engineering rules, corrected for the approved greenfield, web-first project. The original supplied file is archived at [`docs/source/AGENTS-original.md`](./docs/source/AGENTS-original.md).
2. [`docs/source/AI_Knowledge_OS_Architecture_Report.docx`](./docs/source/AI_Knowledge_OS_Architecture_Report.docx) — companion architecture report.
3. [`STATUS.md`](./STATUS.md) — the single source of truth for stage, WIP, gates, blockers, and parked work.
4. [`CHANGELOG.md`](./CHANGELOG.md) — verified changes only; no product release has been made.
5. [`docs/decisions/CLIENT-PLATFORM-APPROVAL.md`](./docs/decisions/CLIENT-PLATFORM-APPROVAL.md) — records the user's explicit resolution of the client-platform ambiguity and greenfield-repository override.
6. [`docs/decisions/ARCHITECTURE-ADR-REGISTER.md`](./docs/decisions/ARCHITECTURE-ADR-REGISTER.md) — indexes ADRs 001–015 as accepted in the architecture report.
7. [`docs/plans/S0-01-quality-gate.md`](./docs/plans/S0-01-quality-gate.md) — plan and acceptance criteria for the first stabilization task.
8. [`docs/plans/DEPENDENCY-APPROVAL.md`](./docs/plans/DEPENDENCY-APPROVAL.md) — records the exact S0 dependency pins, nested security override approval, and verification.
9. [`docs/ui/REFERENCE-UI.md`](./docs/ui/REFERENCE-UI.md) and [`design/reference-ui.webp`](./design/reference-ui.webp) — visual reference and observations from the supplied screenshot.
10. [`docs/plans/ENVIRONMENT-BOOTSTRAP.md`](./docs/plans/ENVIRONMENT-BOOTSTRAP.md) — workstation setup and reproducible S0 verification steps.

## S0 toolchain

The five approved direct dependencies are exactly pinned in `package.json` and `package-lock.json`: TypeScript 6.0.3, ESLint 10.15.0, typescript-eslint 8.72.2, Prettier 3.10.1, and pg 8.23.1. The user also approved a narrow override to `minimatch@11.0.8` beneath `@typescript-eslint/typescript-estree`; no direct dependency version changed.

The gate requires Node.js 22.16.0 and npm 10.9.2 in the development workspace. Node 22.16.0 is not approved for production/release use; a separately reviewed upgrade to a then-current patched Node 22 LTS is required before deployment.

`npm run gate` runs strict typecheck, ESLint and full-repository Prettier, unit tests, the live PostgreSQL compatibility check, and build in sequence. It refuses to use missing or mismatched globally installed tools. The hosted S0 run passed all 18 behavior tests and connected to the pinned PostgreSQL 17 / pgvector 0.8.7 service. The dependency audit reported zero vulnerabilities.

## Intended MVP shape

The approved direction is a modular TypeScript monolith with a React web client, Fastify API, PostgreSQL/pgvector as the system of record, asynchronous Postgres-backed jobs/outbox, and a sandboxed Python extraction worker. Raw source and AI-derived records remain separate; every derived row carries lineage; authorization is enforced in SQL/RLS; model calls go through a provider-agnostic gateway. See the architecture report for the full specification and stage gates.

## Continuous integration

The push/pull-request workflow runs on Ubuntu 24.04 with the approved Node/npm versions and pinned PostgreSQL/pgvector service. It runs `npm ci`, `npm audit --audit-level=moderate`, and `npm run gate`. The separate lockfile bootstrap workflow regenerates a candidate without lifecycle scripts, verifies it, and commits the audited lockfile plus formatter-produced files only to the isolated S0 review branch. It does not write to `main`.
