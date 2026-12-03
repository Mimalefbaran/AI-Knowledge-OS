# Task plan: S1-01 — Immutable note-version domain core

**Stage / allowed now:** S1 Foundation. The user explicitly overrode AGENTS.md §§3–4 for this task on 2026-12-03. S0 closure is also recorded by the human in [commit 1671cf0](https://github.com/Mimalefbaran/AI-Knowledge-OS/commit/1671cf0fc4aa93e27007912edaa949c46d537bba).

**Status:** Implementation complete; all hosted quality gates pass; awaiting human review. This is a domain-core subtask, not the end-to-end S1 notes feature.

**Scope boundary:** Pure domain logic only. No database schema, persistence, authentication/session code, authorization, RLS policy, deletion, export, backup, or restore service is included.

## Goal

Establish the deterministic domain primitive for a note's immutable version history. Creating, appending, and restoring a version must create detached snapshots while preserving every earlier version unchanged.

## Acceptance criteria

1. A version factory accepts explicit workspace and note identity, a positive integer version number, a canonical JSON document, and an explicit timestamp; it rejects invalid metadata.
2. Version content is a JSON object and is deep-copied from caller-owned input. The returned snapshot and its nested objects/arrays are deeply immutable.
3. Appending a version retains the prior workspace/note identity, increments the version number by exactly one, and does not mutate the prior version.
4. Restoring a historical version creates a new version after the current latest version, copies the historical content, and never rewrites either input version.
5. Append/restore reject versions whose workspace or note identity differs.
6. Behavior tests cover the valid lifecycle, empty/invalid metadata, non-JSON values, cyclic content, nested mutation attempts, and cross-note/cross-workspace restore attempts.
7. The existing complete S0 `npm run gate` remains green; no quality check is weakened or skipped.

## Files and modules involved

- `src/notes/note-version.mjs` — pure, deterministic immutable version operations.
- `tests/notes/note-version.test.mjs` — eight behavior tests using Node's built-in test runner.
- `tsconfig.json` — includes `src/**/*.mjs` in strict checked-JavaScript analysis.
- `package.json` — includes `tests/notes/*.test.mjs` in the existing unit-test command.
- `docs/plans/S1-01-note-version-domain-core.md` — this plan.
- `STATUS.md`, `README.md`, and `CHANGELOG.md` — task state, approval, and verified results.

## Migrations needed?

None for this isolated domain-core task. No database schema or persistence is introduced. A later persistence task must be separately planned and explicitly reviewed for tenant keys, forced RLS, composite foreign keys, empty-database migration tests, and an N-1 test strategy.

## Invariants touched

- I1: versions are immutable snapshots; restoring creates a new version instead of modifying historical content.
- I5: workspace identity travels with the version and must match during same-note operations. This task does not implement or claim authorization or tenant isolation.

## Risks and unknowns

- ADR 012 identifies ProseMirror JSON as the canonical document format and requires stable block IDs. This task treats that document as opaque JSON and does not rewrite, normalize, or invent schema-specific block attributes.
- Identity strings are opaque domain identifiers here. UUID format, key generation, persistence, and actor attribution are not defined in this task.
- Deep immutability is an in-process domain guarantee only; persistence constraints and API boundary validation remain separate work.

## Explicitly out of scope

- HTTP/API, React UI, authentication, sessions, authorization, workspace membership, RLS, SQL schema, migrations, database roles, and tenant-isolation policy.
- Permanent deletion, retention, export, backup, staged restore, blob storage, or any data-destructive operation.
- New dependencies or changes to the approved five direct dependency pins or scoped minimatch override.
- Electron, capture, search, embeddings, assistant, graph, memory, or integrations.

## Escalation

This task is intentionally scoped to pure domain code and tests and does not touch the section 14 escalation areas. Any subsequent implementation involving schema, authentication, authorization, RLS, deletion/retention, export/restore, or tool approval must stop for separate human review and approval.

## Completion report — implementation and hosted verification

- Test-first: [run 47103607202](https://github.com/Mimalefbaran/AI-Knowledge-OS/actions/runs/47103607202) failed before implementation because `src/notes/note-version.mjs` did not yet exist; this was the expected red baseline.
- Final hosted verification: [Quality Gate run 47105096165](https://github.com/Mimalefbaran/AI-Knowledge-OS/actions/runs/47105096165) passed.
- Clean install: `npm ci` installed 112 packages; no dependency or lockfile change was required.
- Security audit: `npm audit --audit-level=moderate` found 0 vulnerabilities.
- Typecheck: passed with pinned TypeScript 6.0.3.
- Lint and format: ESLint passed; Prettier reported all matched files use project code style.
- Unit tests: 26 passed, 0 failed, 0 skipped (8 new note-version tests and 18 existing tooling tests).
- Database gate: connected to PostgreSQL 17 with pgvector 0.8.7; no schema was created.
- Build: production TypeScript build passed.
- Human diff review remains pending. S1-01 is therefore recorded as `in_progress — review pending` rather than feature-level `done`.
