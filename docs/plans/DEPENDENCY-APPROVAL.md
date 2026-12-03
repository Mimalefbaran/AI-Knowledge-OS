# S0 dependency approval and verification

**Prepared:** 2026-12-01
**Status:** Five direct dependencies approved; scoped transitive security override approved; hosted lockfile generation, installation, audit, and S0 gate verification passed on 2026-12-03.

AGENTS.md §11.8 requires a written justification, registry and maintenance verification, an exact pin at least two weeks old, and explicit human approval before packages are added. This is the smallest proposed direct dependency set for S0-01. Application framework packages (React, Fastify, Vite, Tailwind, and TypeBox) remain out of scope until the S0 gate is established and their feature tasks are planned.

| Package             | Exact approved pin | Purpose / justification                                                                                                       | Release evidence checked 2026-12-01                                                                                                                                                                                                                                                                                                          |
| ------------------- | -----------------: | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `typescript`        |            `6.0.3` | Strict project typecheck and deterministic TypeScript compilation.                                                            | Microsoft lists 6.0.3 as a stable release dated 2026-04-16. <https://github.com/microsoft/TypeScript/releases>                                                                                                                                                                                                                               |
| `eslint`            |          `10.15.0` | Mandatory static-analysis gate.                                                                                               | Official package metadata specifies Node `^20.19.0                                                                                                                                                                                                                                                                                           |     | ^22.13.0 |     | >=24`; Node 22.16.0 satisfies the Node 22 range. <https://github.com/eslint/eslint/blob/main/package.json> |
| `typescript-eslint` |           `8.72.2` | TypeScript parser and rules for ESLint flat configuration.                                                                    | Official release dated 2026-11-09. Its compatibility matrix supports ESLint `^8.57.0 \|\| ^9.0.0 \|\| ^10.0.0` and TypeScript `>=4.8.4 <6.1.0`, including the approved ESLint 10.15.0 and TypeScript 6.0.3 pair. <https://github.com/typescript-eslint/typescript-eslint/releases> <https://typescript-eslint.io/users/dependency-versions/> |
| `prettier`          |           `3.10.1` | Required formatter and formatting check.                                                                                      | npm version history lists 3.10.1 as published 19 days before this approval (2026-11-12), satisfying the two-week minimum. <https://www.npmjs.com/package/prettier?activeTab=versions>                                                                                                                                                        |
| `pg`                |           `8.23.1` | PostgreSQL client for real integration checks against the pinned pgvector/PostgreSQL test service; no ORM or mocked database. | npm lists 8.23.1 as published about two months before this approval. <https://www.npmjs.com/package/pg?activeTab=versions>                                                                                                                                                                                                                   |

## Runtime and package-manager pins

- Node.js: exactly `22.16.0`, enforced by `engines.node`, `.nvmrc`, `.node-version`, `devEngines.runtime`, and the quality-gate runner. The five direct packages' published runtime ranges admit Node 22.16.0: ESLint 10.15.0 accepts `^22.13.0`; typescript-eslint 8.72.2 documents Node `>=21.1.0`; Prettier 3.10.1 requires Node `>=22`; the published TypeScript 6.0.3 package metadata lists Node `>=14.17`; and `pg` 8.23.1 lists Node `>=16.0.0`. Sources: <https://github.com/eslint/eslint/blob/main/package.json>, <https://typescript-eslint.io/users/dependency-versions/>, <https://github.com/prettier/prettier/blob/main/package.json>, <https://github.com/microsoft/TypeScript/releases>, and <https://www.npmjs.com/package/pg?activeTab=versions>. The exact complete transitive dependency graph still requires a successful install and lockfile review.
- npm: exactly `10.9.2`, recorded in `packageManager` and enforced by `devEngines.packageManager`.

## Approval record

The user explicitly approved these five package names and exact versions in the conversation on 2026-12-01 by stating: **“Approve the five dependencies.”** This approval covers only the five direct dependencies in the table. It does not waive lockfile, transitive-tree inspection, test, database, CI, or other engineering requirements.

## Initial local installation and lockfile attempt (2026-12-01; superseded by hosted verification)

The exact pins are approved, but no package installation or lockfile generation has completed. After the user aligned the runtime with the active workspace, the command below was retried on 2026-12-01:

```sh
npm install --package-lock-only --ignore-scripts --no-audit --no-fund --engine-strict=false --fetch-retries=0 --fetch-timeout=8000
```

It failed before dependency resolution with `EAI_AGAIN` while resolving `registry.npmjs.org`. A separate registry HEAD request also failed DNS resolution. Consequently:

- no `node_modules/` directory was populated;
- no `package-lock.json` was generated;
- the transitive dependency tree has not been inspected;
- `npm ci` and the complete quality gate have not been run;
- the CI workflow is intentionally not activated until a real lockfile exists, so the repository is not knowingly configured with a workflow that fails on every push.

The user explicitly changed the required runtime to Node.js 22.16.0 and npm 10.9.2 on 2026-12-01; the execution environment already matches those versions. Docker is unavailable, so the real `pgvector/pgvector:0.8.7-pg17` service remains an environment blocker. This exact patch is a development-workspace compatibility override only: the official Node.js archive lists `v22.23.5` for the Node 22 line on 2026-12-01, and the November 11 release addresses security issues. A separately reviewed runtime-upgrade task is required before production/release use. <https://nodejs.org/en/download/archive/v22> <https://nodejs.org/en/blog/release/v22.23.5>

## Deliberate omissions

- Unit tests use Node's built-in `node:test` runner; no third-party test framework is added.
- Extractor tests use Python's standard-library `unittest` when the extractor is introduced in S2.
- React, Fastify, Vite, Tailwind, TypeBox, ORM, migration framework, container orchestration package, and external services are not part of this S0-01 approval.

## Approved transitive security override (2026-12-03)

The user explicitly approved a narrowly scoped npm override on 2026-12-03 after the hosted dependency audit found that `@typescript-eslint/typescript-estree@8.72.2` resolved `minimatch@10.2.6`, which was reported by npm audit with two moderate advisories (globparts amplification denial-of-service and `minimatch.escape()` matching correctness).

The approved manifest override is:

```json
{
  "overrides": {
    "@typescript-eslint/typescript-estree": {
      "minimatch": "11.0.8"
    }
  }
}
```

This changes only the nested `minimatch` resolution beneath `@typescript-eslint/typescript-estree`. It does not change any of the five user-approved direct dependency pins above. The override must be present in the regenerated v3 lockfile, the installed tree must resolve that nested dependency to exactly `11.0.8`, and `npm audit --audit-level=moderate` must pass before S0 can close. The full hosted S0 gate must be rerun against the pinned PostgreSQL service after the override. No audit suppression, severity threshold change, forced direct-dependency upgrade, or global override is authorized.

## Final lockfile and audit verification (2026-12-03)

Hosted verification completed successfully on 2026-12-03 (GitHub Actions run `47063744104`). The regenerated and committed `package-lock.json` uses lockfileVersion 3 and contains 113 package entries. Its root development dependency table retains the five exact approved pins listed above; the nested `node_modules/@typescript-eslint/typescript-estree/node_modules/minimatch` entry resolves to exactly `11.0.8`.

The hosted run completed `npm ci`, `npm audit --audit-level=moderate` (0 vulnerabilities), strict TypeScript typecheck, ESLint, full-repository Prettier, 18/18 Node tests, the PostgreSQL 17 / pgvector 0.8.7 integration check, and the production TypeScript build. The audited lockfile and formatter output were committed only to the isolated review branch `automation/s0-lockfile-bootstrap`; `main` was not modified.
