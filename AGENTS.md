# Foreign Picks engineering protocol

Read this file before changes. Maintain a durable backlog and evidence of tests. Never equate commits with deployment. Preserve existing personal and shared data, RLS and auth. Never expose secrets. Use source-grounded research; missing values remain unknown. Rotten Tomatoes critics and audience are distinct, critics first. Keep nightly research separate from engineering review.

## Release gates
- Inspect current source and schema; implement bounded changes with rollback path.
- Test syntax, catalog rendering, authentication, personal feedback, shared collections, Cortex, imports, export, refresh and mobile layout.
- Verify public deployment and actual nightly database writes with read-back. Mark untested gates explicitly.
- Update engineering log with evidence, commit IDs, defects and next action. Do not claim success without evidence.

## v1.7 backlog (2026-11-28)
Committed polling and rating separation; three discoveries inserted and read back. Outstanding: verify deployment, authenticated browser regression, nightly write, source enrichment, true research sync timestamp and discovery count. Polling currently reloads the page; inspect unsaved modal safety and first-poll race. Review rating fallback and shared renderer for separate RT metrics. Avoid destructive migrations. No user-data writes during research.
