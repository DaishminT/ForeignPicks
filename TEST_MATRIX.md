# v1.7 test matrix — 2026-11-30

| Gate | Actual evidence | Status |
|---|---|---|
| Development environment | Local clone of main 8514a4d; Node v24.22.3, Chromium; dependencies locked | PASS |
| Existing regression | Four original Node groups passed before edits | PASS |
| Expanded Node suite | `npm test`: 16 passing tests, including import validation, metadata completeness, source identity/scale/ambiguity, reception idempotency/read-back, strict ledger, availability labels | PASS |
| Browser regression | `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:browser`: 12 cases, desktop 1440x1000 and mobile 390x844 | PASS (fixtures) |
| Browser coverage | Actual HTML/JS: rendering, metadata, ratings, layout overflow, sign-out, polling deferral during unsaved verdict, preserved feedback/history, failed save/retry, JSON/CSV, exact-ID title import, sign-in errors | PASS (fixtures) |
| Edge Function type check | Deno 2.9.6 `check --node-modules-dir=auto index.ts` | PASS |
| Original production assets | Seven public application assets equal main 8514a4d byte-for-byte; Actions runs 46153982407 and 46153980679 successful | PASS |
| Updated Pages release | PR #1 merged 4ea3bfb; Pages 46499421702 and main regression/production 46499424695 succeeded; all eight assets and versioned URLs match at 19:50 UTC | PASS |
| Live signed-out browser | Actual production 1704 login gate/CDN SDK at 1440x1000 and 390x844; Google enabled, no page errors or overflow; evidence JSON committed | PASS |
| Live public access | Auth settings HTTP 200; Google/email enabled; seven anonymous table reads HTTP 401; function without session HTTP 401 at 12:22 UTC | PASS |
| Data preservation | 36 titles, 152 reviews, 4 entries, 7 evolution events, 1 collection/member; personal and Cortex hashes unchanged | PASS |
| Manual research write/read-back | manual:2026-11-30:v17-release-evidence at 12:14:52 UTC; 22 review, 5 metadata and 3 availability rows independently read back | PASS (manual) |
| Research source coverage | 23/55 URLs retrieved; 32 returned 403/429. Only explicitly parsed/checked values updated. Four additional direct Letterboxd pages blocked | PARTIAL |
| Canadian availability | Three dated JustWatch reports; provider rights not independently confirmed | PARTIAL |
| RLS/import isolation | tests/rls-rollback.sql: outsider denied; co-member reads; other-owner INSERT/UPDATE denied; removal revokes reads; repeated import preserves verdict; all mutations rolled back | PASS (role simulation only) |
| Security advisor | Existing leaked-password-protection warning; no reported RLS warnings | WARN |
| Final function deployment | Version 6 deployed with JWT=true; all deployed source files equal checkout, including final metadata comparison hardening | PASS |
| Scheduled nightly | December 8 Toronto occurrence verified at 05:03:29 UTC December 9. Five new titles, fourteen reception, five reach and three historical social records matched independent SELECTs. Ledger independently reselected. | PASS (database) |
| Actual owner/member sessions | Owner agreed to run DEPLOY.md acceptance; no agent-owned real sessions | OPEN |

Fixture and SQL-role tests do not prove actual authentication, email delivery, two-account UI behavior, or a scheduled run. Release remains a candidate.
