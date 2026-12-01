# AI Knowledge OS

A web-first, personal-first knowledge workspace designed around immutable source material, traceable derived knowledge, permission-aware retrieval, and user-controlled memory.

## Repository status

This is a **new greenfield repository** created under the user's explicit approval on 2026-12-01. Version 1.51.0 and its repository-specific defect report are not this project's baseline. The project is currently in Stage S0 stabilization; product features remain frozen.

- Current stage: **S0 — Greenfield stabilization**
- WIP limit: **1**
- Feature freeze: **ON**
- Current task: **S0-01 — Establish the quality gate and CI** (blocked by missing lockfile, registry DNS, and real PostgreSQL prerequisites; workflow files are prepared but hosted CI has not run)
- Client direction: **responsive React web app first**; Electron is deferred to a later client stage.

## Governing documents

1. [`AGENTS.md`](./AGENTS.md) — mandatory engineering rules, corrected for the approved greenfield, web-first project. The original supplied file is preserved at [`docs/source/AGENTS-original.md`](./docs/source/AGENTS-original.md).
2. [`docs/source/AI_Knowledge_OS_Architecture_Report.docx`](./docs/source/AI_Knowledge_OS_Architecture_Report.docx) — companion architecture report.
3. [`STATUS.md`](./STATUS.md) — the single source of truth for stage, WIP, gates, blockers, and parked work.
4. [`CHANGELOG.md`](./CHANGELOG.md) — verified changes only; no product release has been made.
5. [`docs/decisions/CLIENT-PLATFORM-APPROVAL.md`](./docs/decisions/CLIENT-PLATFORM-APPROVAL.md) — records the user's explicit resolution of the client-platform ambiguity and greenfield-repository override.
6. [`docs/decisions/ARCHITECTURE-ADR-REGISTER.md`](./docs/decisions/ARCHITECTURE-ADR-REGISTER.md) — indexes ADRs 001–015 as accepted in the architecture report.
7. [`docs/plans/S0-01-quality-gate.md`](./docs/plans/S0-01-quality-gate.md) — plan and acceptance criteria for the first stabilization task.
8. [`docs/plans/DEPENDENCY-APPROVAL.md`](./docs/plans/DEPENDENCY-APPROVAL.md) — records the approved exact S0 dependency pins and the registry/lockfile blocker.
9. [`docs/ui/REFERENCE-UI.md`](./docs/ui/REFERENCE-UI.md) and [`design/reference-ui.webp`](./design/reference-ui.webp) — visual reference and observations from the supplied screenshot.
10. [`docs/plans/ENVIRONMENT-BOOTSTRAP.md`](./docs/plans/ENVIRONMENT-BOOTSTRAP.md) — workstation setup and reproducible S0 verification steps.

## S0 toolchain bootstrap

The approved S0 direct dependency pins are recorded in `docs/plans/DEPENDENCY-APPROVAL.md`. The repository now includes an exact-version package manifest, strict Node.js 22.16.0 and npm 10.9.2 runtime/package-manager pins, a fail-fast quality-gate runner, a PostgreSQL/pgvector compatibility check, ESLint/Prettier configuration, and eighteen behavior tests for the gate, dependency-pin preflight, and runtime/database policy. The gate enforces both Node.js 22.16.0 and npm 10.9.2.

The active environment now matches the approved development-only Node.js 22.16.0 / npm 10.9.2 pins. Node 22.16.0 is not approved for production/release use; a separately reviewed upgrade to a then-current patched Node 22 LTS is required before deployment. The runtime guard and eighteen behavior tests pass. The quality gate now fails closed when any approved local dependency is absent, preventing a globally installed tool from masking the missing pinned version. Package installation and lockfile generation still fail because registry DNS cannot resolve `registry.npmjs.org` (`EAI_AGAIN`). The workspace also has no Docker or Podman executable and no PostgreSQL tools. Direct `npm run typecheck`, `npm run lint`, and `npm run build` commands now resolve local package entry points only; they fail instead of silently using global binaries when the local dependencies are absent. No `package-lock.json` exists yet. `.github/workflows/quality-gate.yml` invokes the gate on every push and pull request and fails closed until the reviewed lockfile is committed. `.github/workflows/lockfile-bootstrap.yml` is a manual workflow that resolves a candidate lockfile on a hosted runner, runs the same gate, and uploads the candidate for human review without committing it. Both workflows pass local YAML and structure checks, but hosted execution is **NOT RUN** because this local checkout has no configured Git remote. The full gate is therefore **not green** and S0-01 remains blocked. Follow `docs/plans/ENVIRONMENT-BOOTSTRAP.md`; see `STATUS.md` for actual command results.

## Intended MVP shape

The approved direction is a modular TypeScript monolith with a React web client, Fastify API, PostgreSQL/pgvector as the system of record, asynchronous Postgres-backed jobs/outbox, and a sandboxed Python extraction worker. Raw source and AI-derived records remain separate; every derived row carries lineage; authorization is enforced in SQL/RLS; model calls go through a provider-agnostic gateway. See the architecture report for the full specification and stage gates.

## Continuous integration

The quality workflow uses Ubuntu 24.04, the approved Node/npm versions, and `pgvector/pgvector:0.8.7-pg17`; it runs `npm run gate` on pushes and pull requests. A missing or unreviewed lockfile is an intentional failure, not a bypass. To prepare the lockfile, publish the repository and manually run **Resolve Dependency Lockfile** in GitHub Actions. Review the `package-lock-candidate` artifact, then commit the approved `package-lock.json` yourself. The bootstrap workflow does not write to the repository or push changes.
