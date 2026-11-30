# Engineering evidence — 2026-11-30

## Baseline and implementation

- Base main: `8514a4d7881029813923ca286b9527ffb677ae04`; clean clone, dedicated branch `codex/v1.7-release-gates`.
- Required engineering documents read and compared with source/database. Prior “network unavailable” limitation no longer applies.
- Four initial Node regression groups passed. Expanded suite: 16 tests pass. Chromium: 12 desktop/mobile cases pass. Fixtures block unexpected external network and contain no live accounts.
- Baseline production asset bytes matched all seven modules/HTML. [Regression run](https://github.com/DaishminT/ForeignPicks/actions/runs/46153982407) and [Pages deployment](https://github.com/DaishminT/ForeignPicks/actions/runs/46153980679) succeeded.
- Initial browser test failures were test-harness issues (clock installed after intervals, hidden desktop selector on mobile, HTTPS-only Google control on 127.0.0.1); corrected harness and reran to 12/12. No failures suppressed.
- Metadata function source imported from production v2 at `b17a487` to make rollback concrete. Version 4 deployed and exact source/JWT flag read back. Final metadata read-back hardening initially encountered MCP internal errors. Project/function-list reads then succeeded; bounded deployment retry produced v5. Exact deployed files and JWT=true were independently read back.
- Deno 2.9.6 type check passed. Import reception parser tests verify canonical IDs, title/year agreement, correct original scales/populations, ambiguous/review rejection, bounded redirects, failed-source status, idempotent upserts and independent reads.

## Database and research evidence

- Live Supabase project healthy; all public tables have RLS. Public REST probes returned HTTP 401 for catalog/ledger/personal/Cortex/shared reads. Edge Function returned 401 without a user session. Public auth settings show Google and email enabled.
- Security advisor: existing leaked-password protection disabled warning; [remediation](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection). No policy weakening or credential changes made.
- `tests/rls-rollback.sql` passed role simulation for outsider/member reads, other-owner write denial, member removal and repeated-import verdict preservation. First attempt had a test argument-count error, explicitly rolled back and verified 1 member/4 entries before corrected rerun. All fixture mutations rolled back.
- Before/after feedback digest: `200a6511b373e03d4cb91337ae867ae6`. Before/after Cortex digest: `d476994af92370b985867a398b0f1009`. Counts remained 36 titles, 152 reviews, 4 feedback records, 7 evolution events, 1 collection, 1 member. These are aggregate integrity hashes, not exported private content.
- Manual source audit: 55 distinct existing review URLs, 23 HTTP 200 and 32 HTTP 403/429. Direct Letterboxd pages for Chime, New Religion, The Yellow Sea and Pieta also returned 403; search results established title identity but did not expose verifiable aggregates. Retained missing values as unknown.
- Updated/revalidated 22 review rows across 12 existing titles. Chime MUBI corrected from 6.9/10 to source-reported 3.4/5 (298 ratings); kept original scale. Added missing metadata to five records and dated Canadian JustWatch reports to three. Those reports do not prove provider rights. Raw page content was kept only in temporary workspace files; committed evidence contains concise facts/URLs.
- Independently selected all intended values and compared them, then inserted/re-read `manual:2026-11-30:v17-release-evidence` at `2026-11-30T12:14:52.297274Z`: mode manual, verified true, inserted 0, updated 12, skipped 24, review rows 22, metadata rows 5, availability rows 3. No nightly record fabricated.

## Remaining release gates

- Updated PR/main/Pages verification pending; append exact commits, run URLs and served hashes after completion.
- Genuine scheduled nightly sync absent. Automation `6b09ea5799888191b0c696fd180a7637` enabled; latest occurrence scheduled 2026-11-30T04:59:00Z recorded completed, but result content unavailable and verified nightly ledger count zero. Next 2026-12-01T04:59:00Z. Schedule unchanged.
- Owner agreed to actual two-account acceptance in their browsers; checklist in DEPLOY.md. Headless production signed-out load succeeded with actual CDN SDK, Google enabled and no page errors. Authenticated invocation, delivery, shared-session UI, live automatic refresh and unrelated-account checks remain open.
- Full direct reception/social/Canadian-provider coverage remains blocked or incomplete; evidence presence is not proof of truth. Do not mark v1.7 stable or begin v1.8.

## Direct-page parser verification before merge

The reception parser was exercised against actual retrieved RT/Metacritic HTML, not only synthetic snippets. Recommendation tiles also contained score slots, initially making otherwise valid pages appear ambiguous. Scoped RT extraction to its unique main media-scorecard and added outside-card distraction scores to regression fixtures. It now extracts 19 verified metrics from the retained source pages; The Vanishing is conservatively skipped because title/release-year evidence needs reconciliation. Node tests remain 16/16. Deployed function v6 and independently confirmed exact files plus JWT=true.
