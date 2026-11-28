# Foreign Picks engineering protocol

Read this file before changes. Maintain a durable backlog and evidence of tests. Never equate commits with deployment. Preserve existing personal and shared data, RLS and auth. Never expose secrets. Use source-grounded research; missing values remain unknown. Rotten Tomatoes critics and audience are distinct, critics first. Keep nightly research separate from engineering review.

## Release gates
- Inspect current source and schema; implement bounded changes with rollback path.
- Test syntax, catalog rendering, authentication, personal feedback, shared collections, Cortex, imports, export, refresh and mobile layout.
- Verify public deployment and actual nightly database writes with read-back. Mark untested gates explicitly.
- Update engineering log with evidence, commit IDs, defects and next action. Do not claim success without evidence.

## Persistent engineering memory
Read BACKLOG.md, TEST_MATRIX.md, HANDOFF.md and ARCHITECTURE.md first; maintain CHANGELOG.md, LESSONS.md and ROADMAP.md with evidence. Current v1.7 source implements guarded in-place research refresh; production and scheduled-nightly verification still open. Run node --test tests/regression.test.mjs from a checkout. Use read-only SQL simulation only as supplementary evidence, never as genuine two-account acceptance. Require explicit read-back ledger mode and accurate counts; manual mode is not nightly. All external ratings and availability need actual source evidence. Continue bounded fixes and keep personal/shared records untouched.
