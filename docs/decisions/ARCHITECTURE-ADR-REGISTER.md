# Architecture ADR register

The architecture report dated 2026-11-26, §20.2, says all ADRs 001–015 are **Accepted as of that report**. This register transcribes the decision summaries for traceability; it is not implementation evidence and does not waive stage gates.

| ADR | Accepted decision                                                                                    | Review trigger (as summarized in the report)         |
| --- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| 001 | Modular monolith with asynchronous workers                                                           | §4.3 scaling/team/workflow triggers                  |
| 002 | PostgreSQL is the system of record; pgvector for vectors; full-text search in PostgreSQL             | Vector and search thresholds in §19.2                |
| 003 | Relational temporal graph; no graph database                                                         | §10.6 graph triggers                                 |
| 004 | Source and derived knowledge are separate; every derived row carries lineage                         | None stated                                          |
| 005 | Single bitemporal assertion table with a predicate registry                                          | None stated                                          |
| 006 | Hybrid retrieval behind a query router; digests for aggregates; no up-front GraphRAG                 | Evaluation shows global-question failures            |
| 007 | One assistant agent plus deterministic workflows                                                     | Evaluation shows a multi-agent gain for a task class |
| 008 | Trust-tiered tools with trigger-source permissions and approvals                                     | Incident or new tool class                           |
| 009 | Proposal-based memory with a status lifecycle and user control                                       | Memory evaluation regression                         |
| 010 | Shared schema, forced RLS, composite foreign keys, and `workspace_id` everywhere                     | Enterprise isolation contract                        |
| 011 | Outbox plus Postgres-backed queue (or Postgres-native durable library); Temporal only at the trigger | §4.3 workflow trigger                                |
| 012 | ProseMirror JSON canonical format with Markdown projection and stable block IDs; Yjs in Phase 7      | Phase 7 planning                                     |
| 013 | In-house model gateway with three tiers, versioned prompts, and versioned embeddings                 | New provider or tier                                 |
| 014 | No end-to-end encryption in MVP; per-workspace envelope keys                                         | Confidential-compute option matures                  |
| 015 | TypeScript core with a Python extraction sandbox                                                     | ML-heavy components appear                           |

For implementation detail, rejected alternatives, reversibility, reasons, and the complete review language, consult §20.2 of `docs/source/AI_Knowledge_OS_Architecture_Report.docx`. Do not infer additional approvals from this index.
