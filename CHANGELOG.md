# Changelog

All notable, verified project changes are recorded here. This repository has not made a product release.

## Unreleased

### Project foundation

- Created a new greenfield repository; the historical v1.51.0 baseline and its repository-specific defect report are explicitly excluded.
- Corrected `AGENTS.md` to define a web-first React MVP, with Electron deferred, while preserving the engineering, security, dependency-approval, and quality-gate requirements.
- Archived the originally supplied `AGENTS.md` and retained the architecture report and UI reference materials.
- Recorded the user's explicit greenfield, client-platform, development-runtime, and S0 dependency decisions.
- Defined S0 as greenfield repository/toolchain stabilization; product features remain frozen until S0 exit criteria are met.

### S0-01 — Quality-gate bootstrap (blocked by execution environment)

- Added exact direct dependency pins for TypeScript 6.0.3, ESLint 10.15.0, typescript-eslint 8.72.2, Prettier 3.10.1, and `pg` 8.23.1, with the approval evidence recorded in `docs/plans/DEPENDENCY-APPROVAL.md`.
- Added a serial, fail-fast `npm run gate` runner and the real PostgreSQL 17/pgvector 0.8.7 connectivity harness.
- Added an exact local-dependency and lockfile preflight to stop the gate before checks when the v3 lockfile or a declared development dependency is missing, mismatched, or floating. Updated typecheck, lint, and build scripts to invoke local package entry points so globally installed executables cannot silently substitute for approved versions.
- Added behavior tests for dependency-pin inspection, gate ordering, fail-fast behavior, and runtime/database version policy. `npm test` reports 12 passed, 0 failed, and 0 skipped under Node.js 22.16.0 / npm 10.9.2.
- A separate diagnostic typecheck and build using global TypeScript 5.8.3 exit 0; they are not accepted as pinned-toolchain gate evidence.
- `npm run gate` exits 1 at the local dependency preflight because the five approved packages are not installed. `npm run typecheck`, `npm run lint`, and `npm run build` also fail explicitly when their local package entry points are absent. `npm run test:db` cannot load `pg@8.23.1`; no database connection was attempted.
- Lockfile generation still fails with `EAI_AGAIN` resolving `registry.npmjs.org`. The npm cache is empty. Docker, Podman, and PostgreSQL server/client tools are unavailable. No real PostgreSQL/pgvector test has passed.
- At the initial checkpoint, hosted CI had not been run because no real, reviewed lockfile was available. The follow-on section below records the CI workflow configuration added afterward. No product features or UI have been started; S0-01 remains blocked.


### S0-01 follow-on — CI wiring and npm pin enforcement (not yet hosted-verified)

- Extended the runtime policy and quality gate to enforce the exact npm `10.9.2` pin from npm's execution user-agent, in addition to Node.js `22.16.0`.
- Added behavior tests covering the npm version policy, wrong-version rejection, unknown-version rejection, and reading the version from the npm execution environment. `npm test` reports 18 passed, 0 failed, and 0 skipped.
- Added `.github/workflows/quality-gate.yml` for push, pull request, and manual runs. It configures the pinned PostgreSQL/pgvector service and invokes `npm run gate` even if dependency installation is skipped or fails. Third-party actions are pinned to immutable commit SHAs.
- Added `.github/workflows/lockfile-bootstrap.yml`, a manual workflow that resolves a candidate lockfile with lifecycle scripts disabled, installs from that candidate, runs the quality gate, and uploads the lockfile artifact for review. It does not commit or push changes.
- Both workflow files passed local YAML parsing and structural checks. Hosted workflow execution has not occurred because no Git remote is configured in this checkout.
- A fresh local lockfile-generation attempt still fails with `EAI_AGAIN` resolving `registry.npmjs.org/eslint`. The reviewed lockfile, local dependency installation, ESLint/Prettier, pinned typecheck/build, and real PostgreSQL test remain incomplete; S0-01 remains blocked.
