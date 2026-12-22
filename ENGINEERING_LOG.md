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

- Updated PR/main/Pages verification completed; see deployment evidence below.
- Genuine scheduled nightly sync absent. Automation `6b09ea5799888191b0c696fd180a7637` enabled; latest occurrence scheduled 2026-11-30T04:59:00Z recorded completed, but result content unavailable and verified nightly ledger count zero. Next 2026-12-01T04:59:00Z. Schedule unchanged.
- Owner agreed to actual two-account acceptance in their browsers; checklist in DEPLOY.md. Headless production signed-out load succeeded with actual CDN SDK, Google enabled and no page errors. Authenticated invocation, delivery, shared-session UI, live automatic refresh and unrelated-account checks remain open.
- Full direct reception/social/Canadian-provider coverage remains blocked or incomplete; evidence presence is not proof of truth. Do not mark v1.7 stable or begin v1.8.

## Direct-page parser verification before merge

The reception parser was exercised against actual retrieved RT/Metacritic HTML, not only synthetic snippets. Recommendation tiles also contained score slots, initially making otherwise valid pages appear ambiguous. Scoped RT extraction to its unique main media-scorecard and added outside-card distraction scores to regression fixtures. It now extracts 19 verified metrics from the retained source pages; The Vanishing is conservatively skipped because title/release-year evidence needs reconciliation. Node tests remain 16/16. Deployed function v6 and independently confirmed exact files plus JWT=true.

## Final deployment evidence — 19:50 UTC

- [PR #1](https://github.com/DaishminT/ForeignPicks/pull/1) merged as `4ea3bfb8bd1469b18301930e9f1d434e5f0f600e`. Final source head `b686fff3bd0d50b2236566ff692124a22bf15758` passed [PR CI](https://github.com/DaishminT/ForeignPicks/actions/runs/46499258928).
- [Pages build/deployment](https://github.com/DaishminT/ForeignPicks/actions/runs/46499421702) completed successfully for the merge.
- [Main regression and production verification](https://github.com/DaishminT/ForeignPicks/actions/runs/46499424695) passed both jobs: Node/browser tests, deployed-byte/versioned-asset checks and anonymous access checks.
- Independent local production comparison passed at `2026-11-30T19:50:15.768Z`: eight files (index.html, cloud.mjs, title_import.mjs, app.js, metadata.mjs, collab.mjs, feedback.mjs, together.mjs), including all actual versioned references. SHA-256 evidence is in evidence/2026-11-30-production-assets.json.
- Actual Chromium production login smoke at desktop/mobile sizes passed at `19:50:17Z`: cloud revision 1704, real CDN SDK, Google enabled, no page errors or horizontal overflow. See evidence/2026-11-30-production-browser.json. No authenticated account acceptance is implied.
- Live public access retested at `19:49:13Z`; see evidence/2026-11-30-public-access.json. Function v6 source/JWT read-back verified. Feedback/Cortex digests still equal baseline; 4 entries, 7 evolution rows, 1 member, 1 collection, 36 titles and 152 reviews. Verified nightly count remains zero.
- Release is deployed as v1.7 RC, not accepted stable. Owner/two-member checklist, genuine scheduled sync and unresolved direct source/provider/social coverage remain explicit gates. No v1.8 work started.

## Visible version correction — 20:01 UTC

- Owner reported v1.6.3 in the UI. A fresh production HTML fetch confirmed the hero label was hard-coded to v1.6.3 even though the deployed assets matched the v1.7 implementation. Prior byte checks proved delivery but missed this stale content.
- Updated hero, footer and collaboration heading to v1.7 RC, matching the pending acceptance status. Existing desktop/mobile catalog browser cases passed (2/2); no database changes. Deployment must pass PR/main CI, Pages and served-byte verification before reporting this correction live.

## December 3 — discovery delivery and Cortex

Live SQL found three watched ratings and zero matching editorial dimension triples. The persisted count had measured eligible dimension samples. Corrected the saved rating count to three and verified equal foundation weights in Supabase. The five-dimension-rated-title learning threshold still applies. Shared predictions and training now use the same two-person score. Existing evolution records retain their historical weights.

Published only fp_research_runs to Supabase Realtime. The authenticated site now listens for committed ledger changes and refreshes the catalog, respecting unsaved edits and retaining polling for recovery. The December 2 scheduled report disclosed failed verification and the database contained no nightly run. Replaced its schedule with the same 23:59 Toronto task in the engineering conversation with connected tools, updated the discovery rubric to equal thirds and required write/read-back before reporting. The previous schedule is paused. New task Automation_e68a1e54e6288191a1d19aad43b2f6e1 requires verification on an actual scheduled execution.

## December 3 scheduled execution

The December 2 Toronto occurrence synced at 05:00:25 UTC on December 3. Verified five catalog inserts, three editorial profile updates, 18 reception rows and five reach rows, then reselected the canonical ledger. The catalog now contains 41 titles including the 20 originals. Public research export is in evidence/2026-12-03-nightly.json. Outstanding acceptance includes observing delivery in an already-open authenticated browser and member-account checks.

## December 4 Toronto scheduled execution

Verified six new titles, 29 review rows, seven reach rows and the updated footprint for Hope. Independently compared intended fields before writing and re-reading nightly:2026-12-04:23:59 at 2026-12-05 05:02:52 UTC. Catalog count 47. Public export in evidence/2026-12-05-nightly.json. No December 3 Toronto ledger was present. The cloud executor failed to start. Signed-in live event receipt and two-member acceptance are still open.

## December 5 Toronto scheduled execution

Verified six new titles, 27 reception records, six reach records and Canadian provider evidence for The Empty Man. Re-read nightly:2026-12-05:23:59 at 04:58:33 UTC December 6. The actual timestamp precedes the nominal minute; the scheduled invocation arrived early. Catalog count 53. Research export commit dea7dd550706a5bede21127954c3ab98ef9000b7. The cloud checkout was unavailable. Actual open-session receipt and owner/member acceptance remain open.

## December 6 Toronto scheduled execution

Re-selected six new titles, 29 reception rows, six reach rows and the new editorial dimension assessment for Hope before publishing. Independently read back nightly:2026-12-06:23:59 with status synced and catalog count 59 at 04:58:48.046169 UTC December 7. Public research export commit 566be865103bf26bacd289d24e3d9a85cec1837f. Corrected obsolete gate guidance in AGENTS.md. Real-account acceptance and open-session delivery remain pending.

## December 7 Toronto scheduled execution

Verified five catalog inserts, 21 reception values, five reach and four historical social records. The independently selected ledger recorded 2026-12-08 05:02:29.557253+00 and 64 catalog titles. See evidence/2026-12-08-nightly.json. Historical reception values and provisional editorial estimates are explicitly labeled. The three previously reported rated imports have complete database dimension profiles. Research writes touched only the four research tables.

A metadata refresh could erase a provisional catalog estimate. Separated enrichment estimates from catalog estimates, versioned both frontend entry points, and exercised the synthetic DOM fixture (13 assertions). Local executor unavailable. Check the pull request's CI for browser and production results. Two-account and open-browser delivery acceptance remain open.

PR #9 merged at 4cb8ce063e6d568723b2cbe86b19b85d7cb7c0de. Run 47991256354 passed 16 Node tests and 14 desktop/mobile Chromium cases. Anonymous requests returned no private rows. Its production fingerprints matched the preceding main revision, so that run only verifies the earlier deployment. Post-merge verification must match index.html SHA-256 48c895c031ed5c2c0c2bc99a4fe889e5ddc37a6c4b1dc2109361588419af3e86 for the new 1706 assets.

## December 8 Toronto scheduled execution

Independently reselected every intended value in five new title, fourteen reception and eight public signal records, then the canonical ledger nightly:2026-12-08:23:59 at 2026-12-09 05:03:29.462515+00. The catalog has 69 titles. Two profiles are based on published criticism and three carry provisional estimates. Current Canadian rights and contemporary social reach remain unverified. See evidence/2026-12-09-nightly.json.

The December 8 post-merge verification (run 47991577447) passed, including eight served assets and anonymous access checks for the changes merged in 4cb8ce0. Today's source inspection found that review counts masked source notes in the cloud catalog mapper. Preserve both fields in Reviews and cover this case in the existing desktop/mobile browser regression. The cloud executor was unavailable. CI and independent production fingerprints are the release evidence. Owner/member and open-browser acceptance remain pending.

## December 9 Toronto scheduled execution

The previous verification run (48233428879) passed regression and production checks on the review-provenance release. Merged its handoff PR #12 as ae034712d88c6a3a3fdd18e057ac453ccae798b1. Main references cloud.mjs?v=1707 and displays v1.7 RC.

Reconciled both previously deferred leads. Independently verified 5 new titles, 19 reception scores, 5 reach records, and 3 archived Twitter signals. Four community imports still described their dimension profiles as unreviewed. Changed only the two review-label keys after checking each dated assessment and its source. Full catalog_data equality against the intended merged objects passed for all four. Read back nightly:2026-12-09:23:59 as synced at 2026-12-10 04:58:46.827015+00, with 74 total titles and 20 seeds. See evidence/2026-12-10-nightly.json. Direct Canadian rights, contemporary social research, and authenticated release acceptance remain pending. The selected shell environment was unavailable. The documentation PR runs the existing Node, Chromium, production-asset and anonymous-boundary checks.

## December 11 Toronto scheduled execution

Recovered six leads whose titles and prior-night ledger were absent at startup. Re-read the intended six title objects, three existing catalog updates including complete JSON equality, 24 reception values and eight reach/social records. Re-selected nightly:2026-12-11:23:59 at 2026-12-12 05:08:47.503926+00. The catalog contains 80 titles and all 20 seed IDs. No historical ledger was created. Source links and coverage gaps are in evidence/2026-12-12-nightly.json.

Checked out production revision 196cbe8 in an isolated worktree. npm ci succeeded, all 16 Node tests and 14 Chromium desktop/mobile cases passed, including nightly event delivery with fixtures. Production verification matched eight runtime assets and the anonymous access check exposed zero rows in seven table reads. Fresh title-specific Rotten Tomatoes scorecards and JustWatch Canada listings were accessible. Owner/member live-session and unrelated-account acceptance remain open. No application or access-policy changes in this cycle.

## December 13 Toronto nightly occurrence

Supabase read-back confirmed five new titles, 18 reception measures, five reach signals and the scheduled ledger at 05:01:12 UTC on December 14. The catalog contains 61 discoveries, 20 seed titles and four imports. Evidence commit `563bae3b8fde5f7e808ffdb644dd5c771c684766`. Historical ratings use pinned mirror provenance. Regional availability and current social evidence remain open. The selected Cloud executor failed provisioning. Real-account refresh and isolation tests remain unverified. Next acceptance work requires observing a catalog refresh in an open authenticated session.

## December 14 Toronto nightly occurrence

The ledger for 23:59 was independently selected at 05:03:22 UTC on December 15. Independent row comparisons matched six titles, 29 reception measures and six reach records. The 91 catalog entries include 67 discoveries, 20 original picks and four imports. Two unrelated Rotten Tomatoes productions named Penance were excluded.

Commit 9c5c56a435b867416178875c706fa2025cbdd51f preserves the New label in Discoveries and uses an action label in intensity rankings for titles with unknown viewing status. The dated export contains the public evidence. Local tests passed on the changed checkout (16 Node, 14 Chromium desktop/mobile fixtures including the New label). Eight production assets and seven anonymous boundaries passed on the pre-change deployment. Signed-in refresh and independent account acceptance still require observation with actual sessions.

## December 21 Toronto nightly occurrence

Database read-back at 05:03:41 UTC on December 22 confirmed six new titles, 24 rating records and six reach signals. The 118 catalog entries include 94 discoveries, 20 original picks and four imports. Source URLs, reviewed values and the ledger receipt are in evidence/2026-12-22-nightly.json.

Main 2c19fbada87b21b8899e1722df970db0d429e62d passed 16 Node tests, 14 Chromium desktop/mobile fixture cases, production asset comparison and the public-access checks. A first production comparison against an older checkout reported an index.html mismatch. Repeating it against fetched main resolved the discrepancy. Actual signed-in refresh and independent-account browser acceptance remain open. No application code changed.
