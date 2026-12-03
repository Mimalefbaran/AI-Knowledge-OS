# STATUS

Baseline: **new greenfield repository; v1.51.0 explicitly excluded** (approved 2026-12-01) | Runtime: **Node.js 22.16.0 / npm 10.9.2** (development-only override) | Current stage: **S0 — Greenfield stabilization** | WIP: **0 in progress** | Freeze: **ON until explicit human stage closure**

## Current state

**S0-01 — deterministic quality gate, local toolchain, PostgreSQL harness, and CI: COMPLETE.** All automated S0 checks have passed in the hosted bootstrap workflow. The reviewed v3 lockfile is committed on the isolated branch `automation/s0-lockfile-bootstrap`. The stage is ready for human review and explicit closure under AGENTS.md §4; no product work has started.

Latest complete hosted bootstrap evidence: GitHub Actions run **47063405836**, on 2026-12-03. It completed successfully, including lockfile generation, `npm ci`, full-repository Prettier, ESLint, `npm audit --audit-level=moderate`, `npm run gate`, and the audited-lockfile commit step.

## Gates

| Gate                      | Result     | Evidence                                                                                                                                                                                                                           |
| ------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Runtime pin               | PASS       | Hosted runner verified Node.js `22.16.0` and npm `10.9.2`.                                                                                                                                                                         |
| Dependency lockfile       | PASS       | Committed `package-lock.json`, lockfileVersion 3, 113 package entries. Root direct pins match the five approved packages exactly.                                                                                                  |
| Clean install             | PASS       | `npm ci --ignore-scripts --no-audit --no-fund` completed from the regenerated lockfile.                                                                                                                                            |
| Dependency security audit | PASS       | `npm audit --audit-level=moderate` reported **0 vulnerabilities** after the approved scoped override.                                                                                                                              |
| Typecheck                 | PASS       | Local TypeScript `6.0.3`, strict project check.                                                                                                                                                                                    |
| Lint / format             | PASS       | ESLint passed and full-repository Prettier `--check .` reported all matched files use Prettier style.                                                                                                                              |
| Unit / behavior tests     | PASS       | 18 passed, 0 failed, 0 skipped.                                                                                                                                                                                                    |
| Database test             | PASS       | Connected to real PostgreSQL 17 with pgvector 0.8.7; extension availability/version verified.                                                                                                                                      |
| Build                     | PASS       | Local TypeScript `6.0.3` production build completed.                                                                                                                                                                               |
| Hosted bootstrap workflow | PASS       | Run `47063405836`, 2026-12-03; every step completed successfully.                                                                                                                                                                  |
| Push / pull-request CI    | CONFIGURED | `.github/workflows/quality-gate.yml` installs from the committed lockfile, audits at moderate severity, and runs the same gate. A final run against the documentation-updated head is being triggered by the latest branch update. |

## Direct dependency approvals

| Package             | Exact version |
| ------------------- | ------------: |
| `eslint`            |     `10.15.0` |
| `pg`                |      `8.23.1` |
| `prettier`          |      `3.10.1` |
| `typescript`        |       `6.0.3` |
| `typescript-eslint` |      `8.72.2` |

The user separately approved the narrow nested override `@typescript-eslint/typescript-estree → minimatch@11.0.8` on 2026-12-03. The five direct versions above were not changed. The lockfile resolves the nested minimatch entry to exactly `11.0.8`; npm audit is clean.

## Architecture prerequisites

The architecture report dated 2026-11-26 states that ADRs 001–015 are accepted. Their decisions are indexed in `docs/decisions/ARCHITECTURE-ADR-REGISTER.md`. This records source decisions, not implementation completion. S0 adds no application schema. The first schema migration will be tested against an empty database; N-1 migration testing begins with subsequent migrations.

## Work completed in S0

- Exact Node.js and npm pins enforced by manifest, runtime files, and quality gate.
- Exact direct dependency pins recorded and approved.
- v3 package lock generated on a hosted runner, reviewed, and committed to the isolated branch.
- Scoped minimatch security override applied without changing approved direct dependencies.
- Serial fail-fast quality gate and fail-closed local dependency/lockfile preflight.
- Real PostgreSQL 17 / pgvector 0.8.7 compatibility harness.
- 18 behavior tests covering dependency policy, gate order/fail-fast behavior, and runtime/database policy.
- ESLint complexity defects fixed; Prettier formatting applied without disabling checks.
- Push/PR CI includes the moderate-severity dependency audit and full quality gate.

## Parked (do not build during S0)

- Note editor, notes CRUD/version history, capture/extraction, chunking, and search.
- Embeddings, enrichment, assistant, citations, graph, and memory extensions.
- Tasks, actions, integrations, sharing, collaboration, and real-time sync.
- Electron desktop client.
- React/Fastify product application scaffolding.

The approved direction remains a web-first React MVP; Electron is deferred. Product work remains frozen until the human explicitly closes S0 in STATUS.md.
