# Prioritized engineering backlog — 2026-11-30

## P0 release gates
- [x] Functioning checkout and local Node regression suite (16 tests).
- [x] Automated Chromium regression suite (12 cases at desktop/mobile sizes); isolated API fixtures.
- [x] Original production main `8514a4d` served identical application bytes; Actions regression and Pages deployment successful.
- [x] PR #1 merged as 4ea3bfb; PR/main CI and Pages passed. Eight served assets/versioned URLs independently verified at 19:50 UTC.
- [x] Final metadata/reception function v6 deployed; exact source and JWT=true read back.
- [x] Scheduled write/read-back passed December 3 at 05:00:25 UTC. Five new titles, three updated profiles and a verified nightly ledger. Actual receipt in an open authenticated browser remains to be observed.
- [ ] Owner + second member real browser acceptance, including sign-in, import, automatic refresh during real DB change, unsaved feedback, exports, invitation, independent verdicts/Cortex and Watch Together. Owner agreed; see DEPLOY.md.
- [ ] Real unrelated-account isolation acceptance. Rollback-only SQL role tests passed; not a substitute for actual sessions.

## P0 implementation and preservation
- [x] Existing content-aware refresh/pagination and safe-dialog guards verified in browser fixtures.
- [x] Feedback imports validate before mutation, preserve research/history, and append a truthful import event.
- [x] Strict nightly counts and separate manual status.
- [x] Newer enrichment updates earlier cache-derived fields; stale replies rejected.
- [x] Original title IDs, personal data and Cortex preserved; counts/hashes verified.
- [x] Public anonymous REST access denied; JWT-required function returns 401 without session. No RLS/schema changes.
- [x] Rollback-only role simulation: outsider denied, member reads allowed, cross-owner writes denied, removal revokes access, repeated import preserves verdict.

## P1 research and imports
- [x] Implement direct identity-linked Letterboxd/RT/Metacritic reception attempts after import, with bounded downloads, explicit source failures, original scales, idempotent writes and read-back. Authenticated production execution remains part of the owner gate.
- [x] Improve metadata completeness policy beyond synopsis; preserve sourced summaries and fill missing fields.
- [x] Manual source revalidation: 22 review rows across 12 titles; five metadata records improved; Chime MUBI scale corrected.
- [ ] Complete source revalidation across all titles, especially direct Letterboxd and three independent platforms where available. 32/55 existing source URLs blocked by 403/429; four direct Letterboxd pages also blocked. URL presence is not verification.
- [ ] Independently source social/buzz evidence for imports via genuine nightly research. Automatic rating extraction does not establish social research.
- [ ] Complete metadata fields still absent; missing/unavailable values remain unknown.
- [ ] Verify Canadian providers directly; three dated JustWatch reports added, labeled as aggregator reports. Historical availability is explicitly not current confirmation.

## P2
- [ ] Authenticated mobile/performance/accessibility follow-up after owner acceptance.
- [ ] Scale snapshot synchronization only when measurements justify changes.

v1.8 remains blocked until release-critical v1.7 acceptance is resolved.
