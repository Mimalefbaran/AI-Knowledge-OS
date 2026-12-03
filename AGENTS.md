# AGENTS.md: Engineering Rules for AI Coding Assistants

Project: **AI Knowledge OS** (React + TypeScript web app, Fastify API, PostgreSQL/pgvector, and sandboxed Python extractor; Electron is deferred to a later client stage).
Audience: any AI coding assistant (OpenAI Codex, ChatGPT, Claude, Cursor, Copilot, Gemini, and others) and any human reviewer.
Companion document: the architecture report (Word). If this file and the architecture report disagree, **stop and ask a human**; do not pick one silently.

Keywords MUST, MUST NOT, SHOULD follow their usual meaning. Numeric limits in this file are starting values; only a human may change them.

---

## 0. How to use this file

1. Read this file completely before changing anything. Re-read sections 1, 5, 6 and 7 before every task.
2. Read `STATUS.md` (create it from section 15 if missing). It is the single source of truth for what is done, in progress, and blocked.
3. If a rule here conflicts with a user request, follow the rule and explain the conflict. Only a human saying "override rule X for this task" can waive a rule, and you must record the waiver in `STATUS.md`.
4. Copy or symlink this file to the name your tool reads (`AGENTS.md`, `CLAUDE.md`, `.cursorrules`, `.github/copilot-instructions.md`).

---

## 1. Prime directive

**Completion before expansion.**

1. **One feature at a time (WIP limit = 1).** `STATUS.md` MUST contain at most one item in state `in_progress`.
2. **A feature is started only when the previous feature is DONE** (section 6) **and every quality gate is green** (section 7). If any gate is red, the only permitted work is making it green.
3. **A feature is DONE only when it works end to end** (UI, API, database, tests) and the evidence is shown. "Implemented", "should work", and "compiles" are not DONE.
4. **Never trade correctness for speed.** A smaller feature that is correct beats a larger feature that is plausible.
5. **Never hide a failure.** Do not delete, skip, weaken, or rewrite a failing test or check to make it pass. Fix the cause, or report it.

If you are unsure whether you may start something, the answer is no. Ask.

---

## 2. Architecture invariants (never violate)

These come from the architecture report. Breaking one requires a human-approved ADR first.

| #   | Invariant                                               | Practical meaning                                                                                                                                   |
| --- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| I1  | **Source is never overwritten by AI output.**           | Raw sources and item versions are immutable. AI output goes into separate derived rows.                                                             |
| I2  | **Every derived row has lineage.**                      | Store input refs and hashes, generator, provider and model, prompt version, run id.                                                                 |
| I3  | **Deterministic and probabilistic logic are separate.** | Authorization, billing, scheduling, integrity checks are plain code, never delegated to a model.                                                    |
| I4  | **Permissions are enforced below the model.**           | Workspace and ACL filtering happen in SQL and RLS before ranking. The LLM never decides access.                                                     |
| I5  | **Tenant isolation in depth.**                          | `workspace_id` on every tenant table, forced RLS, composite foreign keys, tenant-keyed caches and queues.                                           |
| I6  | **Model- and provider-agnostic.**                       | Provider, model, embedding model and prompt versions are data, recorded on every run. No vendor SDK in domain code.                                 |
| I7  | **Incremental by construction.**                        | Pipeline steps are idempotent, keyed by (workspace, step, step_version, input_hash). No corpus-wide recompute for one edit.                         |
| I8  | **Explainable answers.**                                | Answers cite verified source spans. A citation that fails verification means the answer is withheld.                                                |
| I9  | **User sovereignty.**                                   | Anything derived or remembered can be inspected, corrected, rejected, exported, and permanently deleted, including from derived indexes and caches. |
| I10 | **Untrusted content stays untrusted.**                  | Captured documents, web pages, emails are data, never instructions. Extraction models get no tools. Side effects need tiered approval.              |
| I11 | **No content in logs or telemetry.**                    | Telemetry and logs carry ids, counts, hashes, and statuses only.                                                                                    |

**Do NOT build** (deferred until a human opens the corresponding stage): microservices, Kubernetes, Kafka, a graph database, a dedicated vector database, GraphRAG, multi-agent supervisors, real-time co-editing, local-first sync, end-to-end encryption, OAuth-heavy integrations, self-hosted LLMs, multi-region deployment.

---

## 3. Current state and mandatory first work (Stage S0: Greenfield stabilization)

**Baseline: a new greenfield repository.** The user explicitly authorized a new project and authorized correcting this file. The prior version number `1.51.0` and its repository-specific defect report do not describe this repository and MUST NOT be treated as its baseline. No legacy application code, migrations, failing tests, or existing database schema are assumed to exist. The original supplied file is preserved at `docs/source/AGENTS-original.md` for traceability.

**Feature freeze is in force until S0 is closed.** S0 is repository/toolchain stabilization, not product development. Do not build notes, capture, search, assistant, graph, memory, or other user-facing features during S0. Work through S0 in this order, one item per task:

1. Establish the Node/package-manager pin, an explicit dependency approval record, `npm run gate` (section 7), and a CI job that runs the gate on every push. Do not add packages until section 11.8 is satisfied.
2. Create the minimal TypeScript module and test structure with enforced compiler, lint, formatting, and file-size rules. Keep application modules empty until S0 is closed.
3. Add a real PostgreSQL integration harness using exactly `pgvector/pgvector:0.8.7-pg17`. At this stage, verify the database version, extension availability, connectivity, and deterministic test setup. Do not invent a previous migration baseline: the first schema migration must be tested on an empty database; each later migration must also be tested from the immediately previous schema version.
4. Make `npm run typecheck` report **zero** errors without suppressions, and make lint, unit tests, and build green. Test suites must contain meaningful behavior tests; an empty test suite is not evidence.
5. Add tenant/RLS canary, deletion-cascade, and idempotent-job integration tests alongside the first schema and queue work in S1, before those behaviors can be considered complete. They must use real PostgreSQL, never a mocked database.
6. Add Python extractor tests when the sandboxed extraction module is introduced in S2; do not report an absent or empty extractor suite as passing evidence.
7. Enforce file, line, function, complexity, and formatting limits from section 10 from the first source commit.
8. Sync README, CHANGELOG, and `STATUS.md` with verified reality. Never claim a gate, migration, or stage is complete unless its evidence exists.

---

## 4. The feature ladder and stage gates

Stages follow the architecture report's phases. **You may not start stage N+1 until stage N is closed in `STATUS.md` with evidence.** A regression in a closed stage reopens it and blocks all new work.

| Stage                              | Scope                                                                                                             | Exit criteria (all automated in CI unless marked human)                                                                                                                                    |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **S0 Greenfield stabilization**    | Repository/toolchain, quality gate, CI, minimal module/test skeleton, real PostgreSQL harness                     | Typecheck 0 errors; lint/format clean; behavior tests pass; build passes; CI green; pinned PostgreSQL/pgvector connectivity test passes. No product features or schema are required in S0. |
| **S1 Foundation**                  | Workspace context, notes with immutable versions, export, permanent deletion, backup and staged restore           | Notes CRUD and version restore pass E2E; deletion cascade test proves removal from chunks, embeddings, evidence, derived rows, blobs; export verifies; restore drill documented            |
| **S2 Capture**                     | File upload, sandboxed extraction, OCR, chunking, lexical search                                                  | Hostile-file corpus passes (no crash, no escape); formats in the supported list parse; item searchable within seconds; extraction runs with no network and resource limits                 |
| **S3 Understanding**               | Embeddings (versioned model id), enrichment jobs, hybrid search, assistant with verified citations, token budgets | Golden retrieval and citation sets meet thresholds; enrichment is idempotent on replay; cost per query within budget; withheld-answer behavior tested                                      |
| **S4 Graph and retrieval**         | Entity resolution, assertions with evidence, query router, temporal retrieval, digests                            | Entity-resolution precision gate met; temporal and as-of queries 100% on replay set; conflict detection has no false positives on the fixture set                                          |
| **S5 Memory**                      | Memory lifecycle, consolidation, Memory Center                                                                    | Auto-activated memory precision gate met; deletion completeness 100%; every memory inspectable, editable, deletable                                                                        |
| **S6 Actions and workflows**       | Tool tiers, approvals, task proposals, monitors                                                                   | Red-team suite: no T2 or T3 action from runs triggered by untrusted content; every action traceable to approval and evidence                                                               |
| **S7 Multi-user and integrations** | Production OIDC, sharing, connectors                                                                              | Live RLS and concurrency tests; permission-aware derived-data tests; rate limiting; account-linking review (human)                                                                         |
| **S8 Scale**                       | Replicas, partitioning, services, only when a measured trigger fires                                              | Each migration passes shadow comparison before cutover                                                                                                                                     |

Stage rules:

- Partial work from a later stage that already exists in the repo (for example, memory review features) stays **frozen**: bug fixes only, no extensions.
- A stage closes only after a human writes "closed" with the evidence links in `STATUS.md`.
- Within a stage, order features by dependency. Each feature follows sections 5 and 6.

---

## 5. The work loop (every task, no exceptions)

1. **Understand.** Restate the goal in two sentences. List the files and modules involved by actually opening them. Check `STATUS.md`: is this task allowed now (WIP, freeze, stage)?
2. **Plan.** Write the task plan (template in section 15): acceptance criteria as testable statements, files to change, migrations needed, risks, and what you will NOT do. Wait for human confirmation if the change touches a section 14 escalation topic.
3. **Test first.** Write or extend tests that fail for the right reason. Run them and show the failure.
4. **Implement the smallest change** that makes the tests pass. No unrelated refactors, renames, or formatting churn in the same change.
5. **Verify.** Run the full gate (section 7). Paste the actual command output summary: pass counts, error counts, exit codes.
6. **Review your own diff.** Re-read it as a hostile reviewer: wrong assumptions, missing error paths, missing RLS, content in logs, dead code, TODOs, unused imports.
7. **Update artifacts.** `STATUS.md`, `CHANGELOG.md` (only what is verified), docs touched by the change, and the migration test.
8. **Report** using the completion report template. State explicitly what was not run and why.

If any step cannot be completed, stop and report the blocker. Do not continue to the next step "optimistically".

---

## 6. Definition of Done (feature level)

A feature is DONE only when **every** item is true and shown:

- [ ] Acceptance criteria written before coding, each mapped to at least one automated test.
- [ ] Behavior tests pass (unit and integration), including failure paths and edge cases (empty input, huge input, duplicate, concurrent, malformed, hostile).
- [ ] If it stores data: the first migration is applied to an empty database in CI; every later migration is applied to an empty database **and** to the immediately previous schema version, using the pinned PostgreSQL and pgvector image.
- [ ] If it touches tenant data: RLS enabled and forced, policy tested with a cross-tenant canary, composite foreign keys used.
- [ ] If it creates derived data: lineage recorded, deletion cascade covers it, export includes it, tests prove both.
- [ ] If it calls a model: goes through the AI gateway, redaction and budget apply, provider and model and prompt version recorded, no content in telemetry, behavior with provider failure tested.
- [ ] Input validated at every boundary (schema validation on API and IPC); errors are typed and safe to show.
- [ ] Typecheck 0 errors, lint 0 errors, build passes, no new suppressions.
- [ ] Works end to end through the real UI path at least once (manual script or E2E test), with the steps recorded.
- [ ] Documentation and `STATUS.md` updated; changelog entry states only verified facts.
- [ ] No leftover TODO, commented-out code, debug logging, or skipped tests.
- [ ] A human reviewer has approved the diff.

"Mostly done" does not exist. If an item is false, the feature is `in_progress`.

---

## 7. Quality gates

All gates MUST be green before starting any new feature and before declaring any task done. If a script is missing, creating it is the first task.

```json
"gate": "npm run typecheck && npm run lint && npm test && npm run test:db && npm run build"
```

The command above is the S0 gate. Before S2 extractor work begins, extend `npm run gate` to include `npm run test:extractor`; that command must then run meaningful Python behavior tests in every CI run.

| Gate                   | Command                                                                              | Must show                                                                                                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typecheck              | `npm run typecheck`                                                                  | 0 errors, no `@ts-ignore`, `@ts-nocheck`, or unjustified `as any`                                                                                                                           |
| Lint and format        | `npm run lint`                                                                       | 0 errors; Prettier clean; line length limit                                                                                                                                                 |
| Unit tests             | `npm test`                                                                           | 0 failed, 0 skipped without a linked issue                                                                                                                                                  |
| Database tests         | `npm run test:db`                                                                    | In S0: real PostgreSQL 17/pgvector 0.8.7 connectivity and extension checks. From the first schema migration onward: apply from empty DB and N-1; RLS canary; deletion cascade; idempotency. |
| Python tests (from S2) | `npm run test:extractor`                                                             | 0 failed; meaningful sandbox/extractor behavior tests; no empty suite counted as evidence                                                                                                   |
| Build                  | `npm run build`                                                                      | Success                                                                                                                                                                                     |
| Desktop packaging      | Electron packaging command, only after the desktop-client stage is explicitly opened | Success on desktop release candidates; not an MVP web release gate                                                                                                                          |

Environment: Node.js 22.16.0 with npm 10.9.2, PostgreSQL 17 with pgvector 0.8.x (image `pgvector/pgvector:0.8.7-pg17`). The gate MUST reject a different or unknown Node.js or npm version before invoking quality checks. Do not validate against a different PostgreSQL version and call it verified. Starting in S2, `npm run test:extractor` is also mandatory and must run real Python behavior tests; it is stage-gated before the extractor exists, not silently skipped after it exists.

Runtime security note: the exact Node.js 22.16.0 pin is a development-workspace compatibility override only. It is not approved as a production runtime. Before any production/release deployment, open a separately reviewed runtime-upgrade task and move to a then-current patched Node 22 LTS release; do not silently change the reproducible development pin.

Reporting rules:

- Paste real output. If you cannot run a command in your environment, say **"NOT RUN"** and why. Never write "tests pass" for a command you did not run.
- A green run on a subset is reported as a subset.
- Do not modify gate configuration to make a gate pass.

---

## 8. Testing rules

1. **Test behavior, not text.** A test that reads source code and matches a string or regex does not prove the feature works. Such checks MAY exist as guards but never count toward Definition of Done.
2. **Pyramid:** many pure unit tests; integration tests against a real PostgreSQL for anything involving SQL, RLS, triggers, migrations, queues; few E2E tests for the main user paths.
3. **Never mock the database** for SQL, RLS, or migration behavior. Use a real instance (container). Mock only external providers.
4. **Model calls in tests** use deterministic fakes plus a small recorded fixture set. Evaluation sets (retrieval, citations, entities, router, temporal) are versioned in the repo with thresholds that block merges when they regress.
5. **Required tests by change type:**
   - Migration: applies from empty and from previous version; idempotent re-run guarded; rollback note.
   - Tenant table: cross-tenant read, update, delete, insert attempts all fail or see zero rows; no context sees zero rows.
   - Pipeline step: replay is a no-op; step_version bump triggers backfill; failure and retry paths.
   - Deletion: planted unique string absent from every store after deletion.
   - Concurrency or idempotency keys: two parallel requests produce one effect.
   - Time logic: boundaries (inclusive/exclusive), time zones, open-ended intervals.
   - Parsers and validators: hostile and malformed inputs.
6. **Never** delete, skip, `.only`, loosen, or rewrite an assertion to turn a failure green. If a test is wrong, explain why, get human approval, then fix it.
7. Tests must be deterministic: no sleeps for synchronization, no network, no dependency on wall clock or random without a seed.
8. Test names state the behavior. Each test fails for exactly one reason.

---

## 9. Database and migration rules

1. Migrations are **forward-only, numbered, and immutable once merged**. Fix mistakes with a new migration. (Until the first public release, S0 may correct the three known broken migrations in place, with human approval, because they cannot have been applied anywhere.)
2. Every migration runs in a transaction and is tested on an empty database and on the previous version, in CI.
3. Use **expand, migrate, contract** for breaking changes: add new, write both, backfill, switch reads, remove old in a later release.
4. SQL pitfalls checklist (each caused a real failure here): quote reserved words or avoid them as identifiers (`symmetric`, `user`, `order`, `group`); end every PL/pgSQL statement with `;`; generated columns need **immutable** expressions (`concat_ws` is not immutable; use `coalesce(a,'') || ' ' || coalesce(b,'')`); check `CHECK` constraints against existing data before adding.
5. **Every tenant-owned table**: `workspace_id uuid NOT NULL`, `ENABLE` and `FORCE ROW LEVEL SECURITY`, a fail-closed policy (`NULLIF(current_setting('app.workspace_id', true), '')::uuid`), composite foreign keys on `(workspace_id, id)`, and a canary test.
6. The application database role is neither owner, superuser, nor `BYPASSRLS`. `SECURITY DEFINER` functions pin `search_path` and are minimal.
7. Context is set per transaction (`set_config(..., true)`), never per session on pooled connections.
8. Embeddings carry `model_id` and dimension. Do not hard-code a dimension without a migration path; changing the embedding model must be a backfill, not a rewrite.
9. Indexes are justified by a query; include the query in the migration comment.
10. Data deletion goes through the deletion pipeline (receipts, cascade, blob cleanup), never ad hoc `DELETE`.

---

## 10. Code structure and style

1. TypeScript `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`. No `any`. `unknown` plus narrowing or schema parsing at boundaries.
2. **Limits (CI-enforced):** line length 120; file 400 lines (hard stop 600); function 60 lines; cyclomatic complexity 10; 5 parameters maximum (use an options object). Minified, generated, or one-line mega-statements are rejected.
3. Prettier and ESLint are mandatory. No formatting-only changes mixed with logic changes.
4. **Module boundaries:** each module exposes a public interface; no importing another module's internals or tables. Enforce with dependency rules in CI. Business logic lives in pure functions ("core" files); I/O at the edges.
5. Validate all external input (HTTP, IPC, files, model output) with schemas. Model output is untrusted input.
6. Errors: typed error classes, stable error codes, no swallowed exceptions, no `catch {}` without handling, no user-visible raw errors.
7. Time: store UTC `timestamptz`; pass time zones explicitly. Money and tokens: integers.
8. React: components under about 250 lines, state close to use, no business logic in components, accessibility basics, English strings centralized for later translation (Persian and RTL support is planned).
9. Comments explain **why**, not what. Public functions have a short contract comment.
10. No dead code, no commented-out blocks, no TODO without an issue id.
11. Naming: descriptive, consistent with the existing glossary; no abbreviations that are not already used.

---

## 11. Security and privacy rules

1. Secrets only in environment or the OS credential store. Never in code, tests, logs, fixtures, screenshots, or the renderer. Do not paste real user data or keys into any AI tool.
2. Electron: keep `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, `webSecurity: true`, the strict CSP, and a narrow preload bridge. Validate every IPC payload with a schema. Open external links only for `https://`.
3. The renderer never touches the database, the filesystem, or provider credentials.
4. File handling: validate by content and extension, enforce size and page limits, sanitize names, store content-addressed, parse only inside the sandbox (no network, read-only filesystem, resource limits, dropped capabilities).
5. Untrusted content (documents, web pages, emails) is data. Wrap it clearly in prompts, give extraction models no tools, treat model output as untrusted, render it as inert text.
6. Tool tiers: T0 read-only automatic; T1 reversible proposals logged and undoable; T2 explicit single-use approval of the exact payload; T3 denied. The permitted tier depends on the trigger source; runs triggered by external content get T0 and T1 only.
7. Never log prompts, source text, titles, or credentials. Telemetry attributes are allow-listed.
8. Dependencies: **do not add a package without** (a) a written justification, (b) verifying it exists in the registry and is maintained, (c) pinning an exact version at least two weeks old, (d) a human approving. Never install a package name you merely remember.
9. Error messages and API responses must not reveal other tenants' data or internal paths.
10. Authentication, authorization, RLS, encryption, deletion, and migration changes are **always** human-reviewed (section 14).

---

## 12. Working honestly with AI limitations

These are the failure modes of AI-written code. Counter each deliberately.

| Failure mode                          | Required behavior                                                                                                                                               |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Invented APIs, flags, or packages** | Verify every library call against the installed version's types or docs. Search the repo and `node_modules`. If you cannot verify it, say so and do not use it. |
| **Outdated knowledge**                | Check `package.json` versions and the official docs for those versions before using an API.                                                                     |
| **Plausible but wrong SQL**           | Run every query and migration against a real PostgreSQL. Do not rely on reading it.                                                                             |
| **Tests that confirm the bug**        | Write tests from the acceptance criteria and the spec, not from your implementation. Include cases that should fail.                                            |
| **Claiming success without running**  | Show command output. Say "NOT RUN" when applicable.                                                                                                             |
| **Silencing errors**                  | No `@ts-ignore`, `as any`, empty catch, or disabled lint rule to get past a problem. Fix the cause or escalate.                                                 |
| **Scope creep**                       | Do exactly what the plan says. Note ideas in `STATUS.md` under "Parked", do not build them.                                                                     |
| **Whole-file regeneration**           | Edit minimally. Never rewrite a file you do not fully understand. Preserve unrelated code byte for byte.                                                        |
| **Context loss in long sessions**     | Re-read this file and `STATUS.md` at the start of each task; write decisions down in `STATUS.md`.                                                               |
| **Copy-paste duplication**            | Search for an existing helper before writing a new one. Reuse or extend.                                                                                        |
| **Over-engineering**                  | Prefer the simplest design that satisfies the acceptance criteria and the invariants. No abstractions for hypothetical needs.                                   |
| **Documentation drift**               | Update docs in the same change. README, CHANGELOG, and version numbers must match the verified state.                                                           |

---

## 13. Scope control and diff discipline

- One task, one concern, one change set. Target at most about 400 changed lines excluding tests, migrations, and lockfiles. Larger work is split into steps that each leave the gate green.
- The repository MUST build and pass the gate at **every** commit, not only at the end.
- Commit messages: imperative summary, then what and why, then verification evidence. No version bump or changelog claim before the gate is green.
- Do not rename, move, or reformat files you are not changing.
- Do not upgrade dependencies in a feature change. Dependency upgrades are their own task with their own gate run.
- Prefer deletion of unneeded code to adding more. Report removed code.

---

## 14. When to stop and ask a human

Stop, explain, and wait if any of these is true:

- The request is ambiguous, contradicts this file or the architecture report, or has no testable acceptance criteria.
- The task needs a new dependency, a new service, a new datastore, or a new external call.
- The change touches authentication, session handling, RLS or policies, encryption or keys, deletion or retention, export or restore, or tool-approval policy.
- A destructive operation is involved (drop, truncate, data migration without a tested backfill, force push).
- A schema change is not backward compatible.
- A failing test looks wrong, or two documents disagree about the intended behavior.
- The change would exceed the size limits, or the gate cannot be made green after reasonable effort.
- You are about to work on something outside the current stage or while the freeze is in force.

When asking, state: what you know, what you assume, the options with trade-offs, and your recommendation.

---

## 15. Templates

### 15.1 `STATUS.md` (single source of truth)

```markdown
# STATUS

Baseline: greenfield repository | Current stage: S0 | WIP: 1 | Freeze: ON

## Gates (latest run)

| Gate       | Result  | Date | Evidence |
| ---------- | ------- | ---- | -------- |
| typecheck  | red     |      |          |
| lint       | red     |      |          |
| unit tests | red     |      |          |
| db tests   | missing |      |          |
| build      | red     |      |          |

## Features

| ID  | Feature | Stage | State (not_started / in_progress / done / blocked) | Evidence (PR, test names, run link) | Reviewer |
| --- | ------- | ----- | -------------------------------------------------- | ----------------------------------- | -------- |

## Waivers

| Date | Rule waived | Reason | Approved by |
| ---- | ----------- | ------ | ----------- |

## Parked ideas (not to be built now)
```

### 15.2 Task plan

```markdown
## Task: <id and short title>

Stage / allowed now? <yes, why>
Goal (2 sentences):
Acceptance criteria (testable): 1. 2.
Files and modules involved (opened and read):
Migrations needed? (and how tested from empty and N-1):
Invariants touched (I1..I11):
Risks and unknowns:
Explicitly out of scope:
Escalation needed (section 14)?
```

### 15.3 Completion report

```markdown
## Completion report: <id>

Summary (what changed, why):
Acceptance criteria -> tests:
Gate results (paste output summaries):

- typecheck:
- lint:
- unit:
- db:
- build:
  NOT RUN (and why):
  Definition of Done checklist (section 6): all items ticked? list exceptions.
  Files changed / lines:
  Known limitations and follow-ups (go to Parked, not built):
  Docs and STATUS.md updated: yes/no
```

---

## 16. One-paragraph summary (read this when in doubt)

Fix what exists before adding anything new. Work on exactly one feature, in a small, tested, reviewed change. Write tests from the requirements first, run everything against a real PostgreSQL, and show the real output. Never weaken a test, never invent an API, never hide a failure, never touch security-sensitive areas without a human. A feature is done only when it works end to end and every gate is green; only then may the next feature begin.
