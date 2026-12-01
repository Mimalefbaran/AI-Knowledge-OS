# Client platform and repository approval

**Date:** 2026-12-01
**Status:** Approved by the user in this conversation

## Approved decisions

1. Create a completely new repository; the previous v1.51.0 version is not a starting point or baseline for this project.
2. Correct the project `AGENTS.md` for a greenfield repository, removing version-specific defect claims while preserving the general engineering, quality, and security rules. Preserve the originally supplied file under `docs/source/AGENTS-original.md` for traceability.
3. Use a responsive, web-first React client for the MVP, following assumption A2 and the roadmap in the architecture report.
4. Defer Electron to a later desktop-client stage.
5. Continue to follow every other applicable rule in the corrected `AGENTS.md` and the architecture report. In particular, S0 feature freeze, WIP=1, dependency approval, security invariants, real-PostgreSQL testing, and quality gates remain in force.

## Rationale and source alignment

The architecture report's §2.1 assumption A2 specifies a web app first (responsive and installable), followed by browser/mobile capture, then desktop. The supplied `AGENTS.md` project label says Electron + React + Fastify, creating a client-platform ambiguity. The user explicitly resolved that ambiguity in favor of the report's web-first direction.

## Explicitly not approved

This approval does not approve any new npm/Python dependency, database migration, external service, authentication provider, cloud host, or security-policy change. Those remain subject to the supplied engineering rules and the relevant human-review requirements.
