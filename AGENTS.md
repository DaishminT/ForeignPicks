# Foreign Picks engineering protocol

Read this file before changes. Maintain a durable backlog and evidence of tests. Never equate commits with deployment. Preserve existing personal and shared data, RLS and auth. Never expose secrets. Use source-grounded research; missing values remain unknown. Rotten Tomatoes critics and audience are distinct, critics first. Keep nightly research separate from engineering review.

## Release gates
- Inspect current source and schema; implement bounded changes with rollback path.
- Test syntax, catalog rendering, authentication, personal feedback, shared collections, Cortex, imports, export, refresh and mobile layout.
- Verify public deployment and actual nightly database writes with read-back. Mark untested gates explicitly.
- Update engineering log with evidence, commit IDs, defects and next action. Do not claim success without evidence.

## Persistent engineering memory
Read BACKLOG.md, TEST_MATRIX.md, HANDOFF.md and ARCHITECTURE.md first; maintain CHANGELOG.md, LESSONS.md and ROADMAP.md with evidence. Production asset checks and scheduled database read-back have passed. Real-account acceptance and observation of delivery in an open authenticated browser remain open. See TEST_MATRIX.md for evidence. Run node --test tests/regression.test.mjs from a checkout. Use read-only SQL simulation only as supplementary evidence, never as genuine two-account acceptance. Require explicit read-back ledger mode and accurate counts; manual mode is not nightly. All external ratings and availability need actual source evidence. Continue bounded fixes and keep personal/shared records untouched.

## Current reproducible checks (2026-11-30)

Use Node 24: `npm ci`, `npm test`, `npm run test:browser` (install Playwright Chromium first or set PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH). Use `npm run verify:production` after Pages deployment and `node scripts/verify-public-access.mjs` for anonymous boundaries. Managed proxy environments need NODE_USE_ENV_PROXY=1 for Node fetch. Source/function rollback and owner acceptance are in DEPLOY.md. Read ENGINEERING_LOG.md for actual evidence. tests/rls-rollback.sql is supplementary administrator-run role simulation; never call it real two-account acceptance.
