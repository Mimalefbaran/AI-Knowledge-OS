# STATUS

Baseline: **new greenfield repository; v1.51.0 explicitly excluded** (user-approved 2026-12-01) | Runtime: **Node.js 22.16.0 / npm 10.9.2** (user-approved development override) | Current stage: **S0 — Greenfield stabilization** | WIP: **0 in progress; 1 blocked** | Freeze: **ON**

## Gates (latest run: 2026-12-01)

| Gate                          | Result                         | Evidence                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Runtime pin                   | PASS                           | `node --version` → `v22.16.0`; `npm --version` → `10.9.2`; `npm run gate` accepts the npm execution user-agent only when it reports the exact pin.                                                                                                                                                                                                             |
| Typecheck                     | BLOCKED for approved toolchain | `npm run typecheck` exits 1 because local `typescript@6.0.3` is not installed. A separate diagnostic `tsc --project tsconfig.json --noEmit` exits 0 with global TypeScript 5.8.3; this is not accepted as gate evidence.                                                                                                                                       |
| Lint / format                 | BLOCKED                        | `npm run lint` exits 1 because local `eslint@10.15.0` is not installed. Prettier is also absent.                                                                                                                                                                                                                                                               |
| Unit / behavior tests         | PASS                           | `npm test`: 18 passed, 0 failed, 0 skipped; exit 0.                                                                                                                                                                                                                                                                                                            |
| Database tests                | BLOCKED                        | `npm run test:db` exits 1 with `ERR_MODULE_NOT_FOUND` for `pg@8.23.1`. No PostgreSQL/container executable or pinned database service is available.                                                                                                                                                                                                             |
| Build                         | BLOCKED for approved toolchain | `npm run build` exits 1 because local `typescript@6.0.3` is not installed. A separate diagnostic build with global TypeScript 5.8.3 exits 0; this is not accepted as gate evidence.                                                                                                                                                                            |
| CI                            | CONFIGURED; HOSTED RUN NOT RUN | `.github/workflows/quality-gate.yml` runs the gate on push, pull request, and manual dispatch with the pinned database service. `.github/workflows/lockfile-bootstrap.yml` generates a candidate lockfile artifact for review. Both YAML files pass local parse/structure checks. No Git remote is configured in this checkout, so no hosted run has occurred. |
| Full `npm run gate`           | BLOCKED                        | Exits 1 at the fail-closed lockfile preflight: `A valid package-lock.json using lockfileVersion 3 is required.` It does not fall back to global executables.                                                                                                                                                                                                   |
| Source limits (manual checks) | PASS, partial                  | All checked `scripts/`, `src/`, and `tests/` files are under 400 lines; source lines are at most 120 characters; trailing-whitespace scan is clean. ESLint complexity/function checks remain NOT RUN.                                                                                                                                                          |
| Python extractor tests        | NOT REQUIRED IN S0             | Extractor is introduced in S2; no extractor test result is counted.                                                                                                                                                                                                                                                                                            |
| Desktop packaging             | NOT REQUIRED IN S0             | Electron is deferred to a later client stage.                                                                                                                                                                                                                                                                                                                  |

## Features and work items

| ID    | Feature                                                                             | Stage | State       | Evidence                                                                                                                                                                                                                                                                                                                               | Reviewer             |
| ----- | ----------------------------------------------------------------------------------- | ----- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| S0-01 | Establish a deterministic quality gate, local toolchain, PostgreSQL harness, and CI | S0    | **blocked** | `package.json`, runtime pins, `scripts/gate.mjs`, `scripts/dependency-policy.mjs`, `scripts/test-db.mjs`, `src/tooling/runtime-policy.mjs`, 18 behavior tests, and two YAML-validated GitHub Actions workflows. Lockfile, approved local dependency execution, real PostgreSQL verification, and hosted CI evidence remain incomplete. | Pending human review |

There is no item in `in_progress`; S0-01 is the single blocked item. Product work remains frozen.

## User approvals and scope decisions

| Date       | Approval                                                                                     | Scope                                                                                                                                                                                  |
| ---------- | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-01 | Create a new greenfield repository; exclude v1.51.0 assumptions; correct project `AGENTS.md` | The original supplied file is archived at `docs/source/AGENTS-original.md`. Remaining engineering rules remain in force.                                                               |
| 2026-12-01 | Web-first React MVP; defer Electron                                                          | Resolves the client-platform ambiguity between supplied documents.                                                                                                                     |
| 2026-12-01 | Approve exact S0 dependencies                                                                | `typescript@6.0.3`, `eslint@10.15.0`, `typescript-eslint@8.72.2`, `prettier@3.10.1`, and `pg@8.23.1`. Installation, lockfile review, transitive review, and all gates remain required. |
| 2026-12-01 | Use Node.js 22.16.0 and npm 10.9.2 in the development workspace                              | Updates `AGENTS.md`, `.nvmrc`, `.node-version`, `package.json`, and runtime policy. This is a development-only override, not production approval.                                      |

## Architecture prerequisites

The architecture report dated 2026-11-26 states that ADRs 001–015 are accepted. Their decisions are indexed in `docs/decisions/ARCHITECTURE-ADR-REGISTER.md`. This records source decisions, not implementation completion. S0 has no application schema; the first schema migration will be tested against an empty database. N-1 migration testing begins with subsequent migrations.

## Work completed in this S0 task

- Exact Node.js/npm pins are enforced by the manifest, `.nvmrc`, `.node-version`, and runtime policy.
- `npm run gate` executes the required checks serially and stops at the first non-zero result. It rejects Node.js versions other than 22.16.0 and rejects npm versions other than 10.9.2; npm is identified through `npm_config_user_agent` when invoked by `npm run`.
- Added an exact local-dependency and lockfile preflight. It requires a v3 `package-lock.json`, matches each root/installed direct package entry to the exact manifest version, and stops before the gate if a package or lock entry is missing, mismatched, or floating. This prevents global tools from masking absent approved local tools.
- Updated `typecheck`, `lint`, and `build` scripts to invoke the local package entry points directly instead of resolving a potentially global executable.
- Added a real-PostgreSQL compatibility harness that checks PostgreSQL 17 and pgvector 0.8.7. It is not counted as passed because neither the `pg` package nor a real test database is available here.
- Added behavior tests for local dependency matching/mismatch/missing packages, gate ordering, fail-fast exit propagation, exact Node.js and npm versions, PostgreSQL major, and pgvector version.

## Current blockers

- `npm install --package-lock-only --ignore-scripts --no-audit --no-fund --engine-strict --fetch-retries=0 --fetch-timeout=8000` fails with `EAI_AGAIN` resolving `registry.npmjs.org/eslint`. A direct HTTPS probe also cannot resolve/connect to the registry. The npm cache is empty.
- No `node_modules/` directory or `package-lock.json` exists. The direct dependency versions have public release evidence recorded in `docs/plans/DEPENDENCY-APPROVAL.md`, but the complete transitive dependency graph cannot be reviewed until npm can resolve and generate the lockfile.
- `eslint`, `prettier`, `typescript@6.0.3`, and `pg@8.23.1` are not installed locally. Global TypeScript 5.8.3 is present but is deliberately not accepted as pinned-toolchain evidence.
- Docker, Podman, `psql`, `postgres`, and `pg_ctl` are unavailable. A real `pgvector/pgvector:0.8.7-pg17` service is mandatory for the S0 database check; no mock or substitute has been used.
- Workflow configuration now exists. The push/PR workflow invokes `npm run gate` even when `npm ci` is skipped or fails, so a missing lockfile remains an explicit red gate. The manual bootstrap workflow can generate a lockfile candidate, install from it, run the gate against the pinned database, and upload the candidate for human review without committing it. Neither hosted workflow has been run because the local checkout has no Git remote and no repository push has occurred.

## Latest command evidence

| Command                                                            | Exit | Actual result                                                                                                                                                                 |
| ------------------------------------------------------------------ | ---: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm test`                                                         |    0 | 18 passed, 0 failed, 0 skipped.                                                                                                                                               |
| `tsc --project tsconfig.json --noEmit`                             |    0 | Diagnostic only; global TypeScript 5.8.3, not approved TypeScript 6.0.3.                                                                                                      |
| `tsc --project tsconfig.build.json`                                |    0 | Diagnostic only; global TypeScript 5.8.3.                                                                                                                                     |
| `npm run typecheck`                                                |    1 | Local `node_modules/typescript/bin/tsc` is missing.                                                                                                                           |
| `npm run lint`                                                     |    1 | Local `node_modules/eslint/bin/eslint.js` is missing.                                                                                                                         |
| `npm run test:db`                                                  |    1 | Cannot load approved `pg` package; no DB connection was attempted.                                                                                                            |
| `npm run build`                                                    |    1 | Local `node_modules/typescript/bin/tsc` is missing.                                                                                                                           |
| `npm run gate`                                                     |    1 | Node/npm runtime checks pass; gate exits at the missing v3 package-lock preflight.                                                                                            |
| `node --check` for every `.mjs` under `scripts/`, `src/`, `tests/` |    0 | JavaScript syntax checks passed.                                                                                                                                              |
| source line length and trailing-whitespace scans                   |    0 | No source/workflow line exceeded 120 characters; `git diff --check` found no whitespace errors.                                                                               |
| npm lockfile generation                                            |    1 | `EAI_AGAIN` resolving `registry.npmjs.org/eslint`; no lockfile created.                                                                                                       |
| workflow YAML / structure checks                                   |    0 | PyYAML 6.0.3 parsed both files; trigger, database image, gate invocation, lockfile artifact, and full 40-character action SHA checks passed. Hosted semantics remain NOT RUN. |

## Parked (do not build during S0)

- Note editor, notes CRUD/version history, capture/extraction, chunking, and search.
- Embeddings, enrichment, assistant, citations, graph, and memory extensions.
- Tasks, actions, integrations, sharing, collaboration, and real-time sync.
- Electron desktop client.
- React/Fastify product application scaffolding.

The supplied UI reference is preserved for the first product UI task after S0 closes. No S0 waiver permits a product feature to start while any gate remains blocked.

## Current subtask plan (2026-12-01)

Added fail-closed npm 10.9.2 enforcement and both GitHub Actions workflows. The local YAML/structure checks and 18 behavior tests pass. The hosted workflows are not yet executed: no Git remote is configured in this checkout. Lockfile generation still fails locally with `EAI_AGAIN`; run the manual workflow after publishing this repository, review its artifact, and commit the approved lockfile. Acceptance criteria and exact scopes are recorded in `docs/plans/S0-01-quality-gate.md`.
