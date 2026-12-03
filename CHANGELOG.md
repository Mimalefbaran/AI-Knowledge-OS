# Changelog

All notable, verified project changes are recorded here. This repository has not made a product release.

## Unreleased

### Project foundation

- Created a new greenfield repository; the historical v1.51.0 baseline and its repository-specific defect report are explicitly excluded.
- Corrected `AGENTS.md` to define a web-first React MVP, with Electron deferred, while preserving the engineering, security, dependency-approval, and quality-gate requirements.
- Archived the originally supplied `AGENTS.md` and retained the architecture report and UI reference materials.
- Recorded the user's explicit greenfield, client-platform, development-runtime, and S0 dependency decisions.
- Defined S0 as greenfield repository/toolchain stabilization; product features remained frozen until the human recorded S0 closure in `STATUS.md`.

### S0-01 — Initial quality-gate checkpoint (2026-12-01; superseded by completion below)

- Added exact direct dependency pins for TypeScript 6.0.3, ESLint 10.15.0, typescript-eslint 8.72.2, Prettier 3.10.1, and `pg` 8.23.1, with the approval evidence recorded in `docs/plans/DEPENDENCY-APPROVAL.md`.
- Added a serial, fail-fast `npm run gate` runner and the real PostgreSQL 17/pgvector 0.8.7 connectivity harness.
- Added an exact local-dependency and lockfile preflight to stop the gate before checks when the v3 lockfile or a declared development dependency is missing, mismatched, or floating. Updated typecheck, lint, and build scripts to invoke local package entry points so globally installed executables cannot silently substitute for approved versions.
- Added behavior tests for dependency-pin inspection, gate ordering, fail-fast behavior, and runtime/database version policy. `npm test` reports 12 passed, 0 failed, and 0 skipped under Node.js 22.16.0 / npm 10.9.2.
- A separate diagnostic typecheck and build using global TypeScript 5.8.3 exit 0; they are not accepted as pinned-toolchain gate evidence.
- `npm run gate` exits 1 at the local dependency preflight because the five approved packages are not installed. `npm run typecheck`, `npm run lint`, and `npm run build` also fail explicitly when their local package entry points are absent. `npm run test:db` cannot load `pg@8.23.1`; no database connection was attempted.
- Lockfile generation still fails with `EAI_AGAIN` resolving `registry.npmjs.org`. The npm cache is empty. Docker, Podman, and PostgreSQL server/client tools are unavailable. No real PostgreSQL/pgvector test has passed.
- At the initial checkpoint, hosted CI had not been run because no real, reviewed lockfile was available. The follow-on section below records the CI workflow configuration added afterward. No product features or UI have been started; S0-01 remains blocked.

### S0-01 follow-on — CI wiring and npm pin enforcement (initial checkpoint; superseded 2026-12-03)

- Extended the runtime policy and quality gate to enforce the exact npm `10.9.2` pin from npm's execution user-agent, in addition to Node.js `22.16.0`.
- Added behavior tests covering the npm version policy, wrong-version rejection, unknown-version rejection, and reading the version from the npm execution environment. `npm test` reports 18 passed, 0 failed, and 0 skipped.
- Added `.github/workflows/quality-gate.yml` for push, pull request, and manual runs. It configures the pinned PostgreSQL/pgvector service and invokes `npm run gate` even if dependency installation is skipped or fails. Third-party actions are pinned to immutable commit SHAs.
- Added `.github/workflows/lockfile-bootstrap.yml`, a manual workflow that resolves a candidate lockfile with lifecycle scripts disabled, installs from that candidate, runs the quality gate, and uploads the lockfile artifact for review. It does not commit or push changes.
- Both workflow files passed local YAML parsing and structural checks. Hosted workflow execution had not occurred at this checkpoint because no Git remote was configured in the local environment.
- A fresh local lockfile-generation attempt still failed with `EAI_AGAIN` resolving `registry.npmjs.org/eslint`. The checkpoint was superseded by the hosted lockfile-generation and CI evidence recorded below.

### S0-01 — Greenfield stabilization completed and closed (2026-12-03)

- Finalized the deterministic quality gate, pinned development runtime, dependency approval record, and PostgreSQL integration harness.
- Committed a v3 `package-lock.json` with 113 package entries. The five approved direct dependency versions remain unchanged.
- Applied the user-approved scoped override `@typescript-eslint/typescript-estree → minimatch@11.0.8`. The lockfile records the nested version exactly; `npm audit --audit-level=moderate` reports 0 vulnerabilities.
- Corrected two ESLint complexity violations without disabling lint rules, and formatted the affected Markdown/source files with the pinned Prettier tool.
- Hosted S0 bootstrap verification passed: exact Node.js/npm pins, lockfile generation, `npm ci`, full-repository Prettier, ESLint, all 18 unit tests, PostgreSQL 17 / pgvector 0.8.7 integration, TypeScript build, and dependency audit.
- Added the moderate-severity npm audit to the normal push/pull-request quality workflow. No product feature or application schema was introduced.
- The S0 review PR was merged and post-merge CI passed. The human then recorded `closed` in `STATUS.md` in commit [1671cf0](https://github.com/Mimalefbaran/AI-Knowledge-OS/commit/1671cf0fc4aa93e27007912edaa949c46d537bba).

### S1-01 — Immutable note-version domain core (2026-12-03; implementation awaiting review)

- Added pure `createNoteVersion`, `appendNoteVersion`, and `restoreNoteVersion` operations. Version records carry opaque workspace/note identity, a positive safe-integer version, a normalized ISO 8601 timestamp, and an opaque JSON document.
- Version documents are deep-copied and deeply frozen. Invalid identities, version counters, timestamps, non-JSON values, cyclic structures, sparse arrays, accessor properties, symbol keys, and non-plain objects are rejected.
- Historical restore appends a new version after the latest version, enforces workspace/note identity equality, and leaves historical snapshots unchanged.
- Added eight note-version behavior tests and included the new source folder in strict JavaScript typechecking. The five approved direct dependencies and committed lockfile are unchanged; no package was added.
- The full hosted gate passed on [run 47105096165](https://github.com/Mimalefbaran/AI-Knowledge-OS/actions/runs/47105096165): `npm ci` installed 112 packages; `npm audit --audit-level=moderate` found 0 vulnerabilities; strict typecheck, ESLint, Prettier, all 26 unit tests, PostgreSQL 17 / pgvector 0.8.7, and the production TypeScript build passed.
- This task adds no persistence, SQL schema, migrations, API, UI, authentication, authorization, RLS, deletion, export, backup, or staged restore. Those remain separate tasks requiring their own plan and review.
