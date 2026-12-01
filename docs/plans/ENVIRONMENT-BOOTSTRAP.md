# Environment bootstrap

The repository now targets the exact runtime available in the development workspace and explicitly approved by the user:

- Node.js `22.16.0` (`.nvmrc`, `.node-version`, `engines.node`, and the quality-gate runtime policy).
- npm `10.9.2` (`packageManager` and `devEngines.packageManager`).
- PostgreSQL 17 with pgvector 0.8.7, using `pgvector/pgvector:0.8.7-pg17` for database verification.

## Verify the runtime

```sh
node --version
npm --version
```

Expected output is `v22.16.0` and `10.9.2`. The package manifest and quality gate reject other Node versions. The gate also reads npm's `npm_config_user_agent` and rejects any npm version other than `10.9.2` so local runs and CI use the same runtime.

**Security caveat:** this exact patch pin is a development-workspace compatibility override, not a production recommendation. The official Node.js archive shows the Node 22 line at `v22.23.5` on 2026-12-01, and the November 11, 2026 release addresses security issues. Before production/release deployment, complete a separately reviewed runtime-upgrade task to a then-current patched Node 22 LTS build. <https://nodejs.org/en/download/archive/v22> <https://nodejs.org/en/blog/release/v22.23.5>

## Install dependencies and create the lockfile

Run these commands from the repository root when npm registry access is available:

```sh
npm install --package-lock-only --ignore-scripts --no-audit --no-fund
npm ci --ignore-scripts --no-audit --no-fund
```

Review the generated `package-lock.json`, including every transitive package version, engine requirement, integrity hash, and install script. Do not fabricate a lockfile or commit one generated from a partially populated cache.

## Run the quality gate

```sh
npm run gate
```

Before running any check, the gate requires a v3 `package-lock.json` and verifies every `devDependency` declared in `package.json` against the lockfile and local `node_modules` tree. A missing, mismatched, or floating direct dependency causes an immediate failure; globally installed tools are never accepted as substitutes. Typecheck, lint/format, and build scripts also invoke their local package entry points explicitly.

The gate then runs typecheck, lint/format, behavior tests, real PostgreSQL/pgvector checks, and build serially, stopping at the first failure.

## PostgreSQL integration environment

Use the pinned image `pgvector/pgvector:0.8.7-pg17`. Verify the server reports PostgreSQL 17 and that extension `vector` reports exactly version 0.8.7. The test harness must connect to a real disposable database; do not mock PostgreSQL or substitute another PostgreSQL/pgvector version and call it verified.

## GitHub Actions workflows

- `.github/workflows/quality-gate.yml` runs on every push and pull request. It uses Ubuntu 24.04, checks the exact Node.js/npm pins, starts `pgvector/pgvector:0.8.7-pg17`, and invokes `npm run gate` even when dependency installation is skipped or fails. The gate remains red until a reviewed lockfile is committed.
- `.github/workflows/lockfile-bootstrap.yml` is manually dispatched from GitHub Actions. It resolves a candidate lockfile with lifecycle scripts disabled, runs `npm ci`, runs the complete gate against the pinned database, and uploads the candidate lockfile for review. It never commits or pushes changes.
- Review the artifact's transitive package versions, engine requirements, integrity hashes, and install scripts before committing `package-lock.json`. Then push the commit to trigger the normal quality workflow.

## Current known limitation

The development container has the approved Node.js and npm versions, but Docker/Podman and PostgreSQL client/server tools are not installed. Registry DNS still fails with `EAI_AGAIN` for `registry.npmjs.org`. The workflow YAML and structure pass local checks, but the local Git checkout has no remote configured, so hosted execution is NOT RUN. Until a candidate lockfile is reviewed and committed, local dependencies are installed, and a real pinned PostgreSQL run completes, `npm run gate` and S0 remain blocked.
