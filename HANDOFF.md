# Foreign Picks v1.7 engineering handoff

Updated 2026-11-30 UTC. Status: release candidate; not stable. Base main was `8514a4d`; work is on `codex/v1.7-release-gates`. Read AGENTS.md, BACKLOG.md, TEST_MATRIX.md, ARCHITECTURE.md and ENGINEERING_LOG.md.

The development environment now works: Node 24, pinned Playwright, system Chromium, network access through the configured proxy. Original four Node groups passed; expanded suite has 16 passing tests. Twelve desktop/mobile Chromium fixture cases passed. These do not establish real authenticated acceptance.

Changes: validated atomic feedback import preserves research and existing Cortex history, logs an actual import event, rejects malformed ratings/dates/features; newer enrichment replaces earlier cache-derived fields without replacing editorial fields; incomplete metadata retries after four days. Imported titles attempt direct identity-linked Letterboxd/RT/Metacritic reception with explicit failures, original scales, idempotent upserts and independent read-back. No fabricated social metrics. Ledger display requires nonnegative inserted/updated/skipped counts and verified nightly mode. Canadian availability distinguishes dated reports from historical notes. PR CI includes browser regressions and production asset comparison follows actual lazy imports.

Supabase: 36 titles, 152 reviews, 4 personal entries, 7 evolution records, 1 collection and 1 member. Feedback and Cortex hashes match the initial audit. JWT enforcement retained; no schema or RLS changes. Edge Function source is tracked; pre-change v2 is recoverable at commit `b17a487`. Version 4 was deployed and source-read-back verified; final additional metadata read-back hardening deployment must be confirmed (see engineering log).

Manual audit `manual:2026-11-30:v17-release-evidence` read back at 12:14:52.297274 UTC: 0 inserted titles, 12 existing titles updated, 24 skipped; 22 existing review rows checked/updated, 5 metadata rows filled in part, 3 Canadian JustWatch reports. Chime MUBI corrected to original 3.4/5 scale. Evidence: evidence/2026-11-30-research-audit.json. 32/55 existing URLs returned 403/429. Four additional Letterboxd pages returned 403. Provider-specific streaming verification remains open.

Existing nightly automation `6b09ea5799888191b0c696fd180a7637` remains enabled at 23:59 America/Toronto. Latest recorded occurrence was 2026-11-30 04:59 UTC, recorded completed, with no result content exposed by the automation tool and zero verified nightly database rows. Next occurrence: 2026-12-01 04:59 UTC. Do not rewrite manual evidence as nightly. Do not change scheduling to manufacture acceptance.

Next: finish PR/Pages deployment and append actual URLs/commit hashes to ENGINEERING_LOG.md, verify function final source, then complete owner acceptance in DEPLOY.md and observe genuine scheduled research writes. Owner agreed to run the two-account browser steps after deployment. Do not begin v1.8.
