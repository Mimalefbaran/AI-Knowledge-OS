# Task plan: S0-01 — Establish `npm run gate` and CI

**Stage / allowed now:** S0; yes. AGENTS.md §3 makes this the first stabilization task. No product feature may start before S0 closes.
**Status:** Complete; all automated S0 acceptance criteria passed in hosted CI on 2026-12-03. The task is ready for explicit human stage closure under AGENTS.md §4. The user approved Node.js 22.16.0 / npm 10.9.2 as a development-only runtime override.

## Goal

Create the greenfield repository's reproducible quality gate and a CI job that runs it on every push. The S0 gate must verify typecheck, lint/format, unit tests, a real PostgreSQL 17/pgvector 0.8.7 connectivity/extension check, and build. Migration, RLS, deletion, and idempotency tests become mandatory with the first schema/queue implementation; Python extractor tests become mandatory in S2 when that module is introduced.

## Acceptance criteria

1. `npm run gate` invokes `typecheck`, `lint`, unit tests, `test:db`, and `build` in the prescribed order, refuses a Node runtime other than 22.16.0, and propagates the first non-zero exit code.
2. CI runs `npm run gate` on every push and pull request using Node.js 22.16.0 and npm 10.9.2 and the pinned PostgreSQL/pgvector image `pgvector/pgvector:0.8.7-pg17`. At S0, the database test proves real server connectivity, PostgreSQL 17, and pgvector extension availability; later schema work extends it with empty/N-1 migration, RLS, deletion, and idempotency tests.
3. All required tools and versions are exactly pinned in a lockfile; dependency additions are justified and approved before installation.
4. A clean checkout can install deterministically and run the gate without relying on globally installed tools. The gate must verify every declared development dependency is installed locally at the exact manifest version before invoking checks.
5. Typecheck, lint, and build scripts must call local package entry points and must not fall back to globally installed binaries.
6. The gate reports actual results; missing environment services fail explicitly, never pass by skip or mock.
7. CI configuration itself is reviewed and documented in `STATUS.md`.

## Files/modules involved (opened and read)

- `AGENTS.md`, `STATUS.md`, `README.md`, and `CHANGELOG.md`.
- `docs/plans/ENVIRONMENT-BOOTSTRAP.md`.
- `docs/plans/DEPENDENCY-APPROVAL.md` and this task plan.
- `package.json`, `.npmrc`, `.nvmrc`, `.node-version`, `tsconfig.json`, and `tsconfig.build.json`.
- `eslint.config.mjs` and `.prettierrc.json`.
- `scripts/gate.mjs`, `scripts/test-db.mjs`, and `src/tooling/runtime-policy.mjs`.
- `tests/tooling/gate.test.mjs` and `tests/tooling/dependency-policy.test.mjs`.
- `scripts/dependency-policy.mjs`.

## Work completed in this environment

- User approved the exact five S0 direct dependency pins; the approval and public release/compatibility evidence are recorded in `docs/plans/DEPENDENCY-APPROVAL.md`.
- Added the exact-version package manifest with Node.js 22.16.0 and npm 10.9.2 pins, and enforced both in the manifest/runtime check.
- Added the serial fail-fast quality-gate runner and a real PostgreSQL 17/pgvector 0.8.7 integration check. The DB test fails explicitly without `DATABASE_URL`, the correct server version, or the correct extension. Added an exact local dependency and lockfile preflight and changed typecheck/lint/build commands to invoke local package entry points only.
- Added twelve behavior tests for local dependency matching/mismatch/missing packages, gate ordering, fail-fast exit propagation, exact Node pin, PostgreSQL major policy, and pgvector version policy. A new regression test first failed against the old gate runner (the runner ignored the missing-dependency result); it passed after the fail-closed preflight was implemented.
- `npm test` passes 12/12 under Node 22.16.0 / npm 10.9.2. `npm run typecheck` and `npm run build` require local TypeScript 6.0.3 and fail while it is absent; separately invoked global TypeScript 5.8.3 diagnostics exit 0 but are not accepted gate evidence.

## Blockers / not completed

- Package lock generation failed with `EAI_AGAIN` resolving `registry.npmjs.org`; no packages were installed and no lockfile was produced. The exact blocker is recorded in `STATUS.md` and `docs/plans/DEPENDENCY-APPROVAL.md`.
- `npm run lint` cannot start because local ESLint 10.15.0 and Prettier 3.10.1 are not installed; the updated script reports the missing local package entry point.
- Registry DNS is unavailable (`EAI_AGAIN` resolving `registry.npmjs.org`), so approved direct dependencies cannot be installed and no real `package-lock.json` can be generated.
- Docker, Podman, `psql`, `postgres`, and `pg_ctl` are unavailable; `npm run test:db` exits 1 because approved package `pg` is not installed, and no real pinned PostgreSQL/pgvector service is available.
- At the initial S0 checkpoint, the push-triggered CI workflow was deferred because no lockfile existed. This checkpoint was superseded by the follow-on work below: the workflow now exists, invokes the gate on every push/pull request, and fails closed until a reviewed lockfile is committed.

## Migrations needed?

None for this task. The new repository has no database schema yet. The real PostgreSQL service and migration-test harness must be ready before the first schema-bearing task; later migrations must be tested from an empty DB and N-1 schema as required by AGENTS.md §9.

## Invariants touched

No data-plane invariant is intentionally changed. The DB compatibility check uses only fixed SQL and does not create application schema or tenant data.

## Explicitly out of scope

- Product UI, notes, capture, search, assistant, memory, graph, integrations, or Electron.
- New service, datastore, cloud account, auth provider, or database schema.
- Any weakening of test coverage or quality gates.

## Escalation

The user approved the five exact direct dependencies on 2026-12-01 and explicitly overrode the runtime pin to Node.js 22.16.0 / npm 10.9.2 on the same date. No additional dependency or security-sensitive change is part of this task. Any auth, RLS, encryption, deletion, retention, export/restore, or tool-approval change remains subject to AGENTS.md §14 and separate approval.

## Follow-on work: CI wiring and npm runtime enforcement

**Allowed now:** yes; this remains the single S0-01 stabilization task and does not start a later feature.

### Goal

Make the approved npm runtime pin executable policy and add GitHub Actions workflows without pretending a lockfile or hosted CI run already exists. The push workflow must call the gate on every push and pull request. Until a reviewed `package-lock.json` is committed, the gate is expected to fail closed. A manually dispatched bootstrap workflow may generate a candidate lockfile on a hosted runner and publish it as a short-lived artifact for human review; it must not commit or push that file automatically.

### Acceptance criteria

1. `npm run gate` rejects any npm version other than 10.9.2 before running checks.
2. Unit tests cover the exact npm patch policy and the fail-closed gate behavior for a wrong or unknown npm version.
3. The push/pull-request workflow runs on `ubuntu-24.04`, verifies Node.js 22.16.0 and npm 10.9.2, starts `pgvector/pgvector:0.8.7-pg17`, and invokes `npm run gate` even when dependency installation fails or the lockfile is missing.
4. Third-party GitHub Actions are pinned to immutable full commit SHAs verified against their official release pages.
5. The manual lockfile workflow resolves dependencies with lifecycle scripts disabled, installs from that generated lockfile, runs the same gate against the pinned database service, and uploads only the candidate lockfile for review. It never writes to the repository or pushes commits.
6. Both workflow files parse as YAML; workflow semantics and hosted execution are explicitly reported as NOT RUN until the repository is pushed and the workflows execute on GitHub.
7. `STATUS.md`, `README.md`, and `CHANGELOG.md` state only verified facts. S0 remains blocked until a reviewed lockfile is committed and a hosted CI run plus all required gates pass.

### Files involved

`AGENTS.md`, `STATUS.md`, `README.md`, `CHANGELOG.md`, `package.json`, `src/tooling/runtime-policy.mjs`, `scripts/gate.mjs`, `tests/tooling/gate.test.mjs`, `.github/workflows/quality-gate.yml`, `.github/workflows/lockfile-bootstrap.yml`, and this plan.

### Explicitly out of scope

No package additions or version changes; no generated/hand-written lockfile; no automatic commit/push; no product application code; no change to PostgreSQL/pgvector pins or architecture decisions.

### Follow-on implementation results

- Test-first evidence: the two npm-version gate tests were added first and failed against the prior gate implementation (14 passed, 2 failed); after enforcing the npm version, the full suite passed (18 passed, 0 failed, 0 skipped).
- Added `isSupportedNpmVersion` and gate parsing for npm's `npm_config_user_agent`. `npm run gate` accepted the active `npm/10.9.2` user-agent and then correctly failed at the missing v3 lockfile preflight.
- Added `.github/workflows/quality-gate.yml` (push, pull request, workflow dispatch) and `.github/workflows/lockfile-bootstrap.yml` (manual lockfile resolution and artifact upload). Action references are immutable full commit SHAs: checkout v7.0.1, setup-node v7.1.0, and upload-artifact v7.0.2. The release commit references were checked against the official GitHub release pages.
- Local YAML parsing, workflow structure assertions, action SHA assertions, source line-length check, JavaScript syntax check, and `git diff --check` passed. These checks do not substitute for hosted Actions execution.
- The bootstrap workflow is not triggered because this local repository has no Git remote configured. The candidate lockfile remains absent; the latest local generation attempt fails with `EAI_AGAIN` resolving `registry.npmjs.org/eslint`.
- Follow-on acceptance criteria 1–5 have local implementation evidence; criteria 6 is locally validated but hosted semantics/run remains NOT RUN; criterion 7 is updated. S0-01 remains blocked until a candidate lockfile is reviewed and committed, all gate stages pass on the pinned PostgreSQL service, hosted CI is green, and a human approves the change.


## Final completion report (2026-12-03)

### Acceptance criteria and evidence

1. **Deterministic fail-fast quality gate:** PASS. Runtime pins, exact local dependency/lockfile preflight, serial check order, and first-failure exit propagation are enforced.
2. **Real PostgreSQL integration:** PASS. Hosted runner connected to PostgreSQL 17 with pgvector 0.8.7 and verified the installed extension version.
3. **Approved dependencies and lockfile:** PASS. All five direct pins remain unchanged; committed v3 lockfile contains 113 package entries and exact integrity metadata.
4. **Clean installation:** PASS. `npm ci --ignore-scripts --no-audit --no-fund` completed from the regenerated committed lockfile.
5. **No global executable fallback:** PASS. Typecheck, lint, and build scripts invoke local package entry points only.
6. **No hidden or skipped checks:** PASS. The complete gate ran; no required S0 check was skipped or mocked.
7. **CI and documentation:** PASS. Push/PR CI includes `npm ci`, `npm audit --audit-level=moderate`, and the full gate; the bootstrap workflow is pinned to immutable action SHAs and uses the real database service.

### Final hosted results

- Node.js `22.16.0` / npm `10.9.2`: PASS.
- `npm ci`: PASS.
- `npm audit --audit-level=moderate`: PASS, 0 vulnerabilities.
- Strict TypeScript typecheck: PASS.
- ESLint and full-repository Prettier: PASS.
- Unit tests: 18 passed, 0 failed, 0 skipped.
- PostgreSQL 17 / pgvector 0.8.7: PASS.
- TypeScript production build: PASS.

### Approved security override

The user approved `@typescript-eslint/typescript-estree → minimatch@11.0.8` on 2026-12-03. Only that scoped nested resolution changed; the five direct dependencies stayed at their approved exact versions. The audit was rerun against the regenerated lockfile and is clean.

### Out of scope / NOT REQUIRED IN S0

No application schema or migration was added. Tenant/RLS canaries, deletion cascades, and idempotent job integration tests are introduced with the first schema/queue work in S1. Python extractor tests are introduced in S2. Electron packaging is deferred. No product UI or feature work started.

### Closure

S0-01 is complete and ready for explicit human stage closure. Product work remains frozen until the human records S0 as closed in `STATUS.md`.
