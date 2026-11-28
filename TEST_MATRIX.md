# v1.7 test matrix — 2026-11-28
| Gate | Evidence | Status |
|---|---|---|
| Historical commits | All six fetched by SHA | PASS |
| JS syntax | Six current modules parsed in executable V8 isolate, stripping ESM declarations for syntax parse | PASS (isolate) |
| App runtime | 10 synthetic DOM assertions: boot, joint rating, core baseline, new/existing title refresh, personal feedback/history, enrichment, provisional exclusion, baseline reset | PASS (mock DOM) |
| Sync helpers | 11 executable assertions: rating and synopsis content updates, stable canonical key order, manual/empty/invalid/valid ledger, pagination 1101 rows, RT order/dedup/count, third-platform export helper | PASS (mock data) |
| Database integrity | 36 titles incl. 20 original, 36 nonempty sourced cached summaries, 152 rating records with source/date, no exact title/year/type duplicates, 0 legacy RT aliases | PASS (coverage, not complete source revalidation) |
| Manual research ledger | manual:2026-11-28:v17-reception-metadata-audit, mode manual, read-back; 0 new titles, 10 titles updated, 29 review rows written incl 7 normalized aliases | PASS (manual) |
| Research permissions | authenticated SELECT; anon SELECT denied; authenticated INSERT denied | PASS |
| SQL role isolation | Simulated outsider 0 personal/Cortex/evolution/collections/members, could read ledger; simulated owner 4 entries/1 Cortex/1 collection | PASS (read-only role simulation) |
| RLS write isolation | Self-only insert/update policies inspected; real two-user attempted writes not performed | PARTIAL |
| Supabase advisor | Existing leaked password protection disabled warning | WARN |
| Scheduled nightly data write | Last known scheduled run executed, but 0 verified nightly ledger rows | FAIL / OPEN |
| Production asset response | Web fetch failed; container DNS/network blocked | UNVERIFIED |
| Real sign-in / refresh / import / export / mobile | No authenticated browser environment | UNVERIFIED |
| Real two-member access/session tests | Only one member confirmed | UNVERIFIED |
| Node checkout test suite | tests/regression.test.mjs committed; actual remote checkout unavailable here | UNVERIFIED |
Run from a network-enabled checkout: node --test tests/regression.test.mjs. Verify production URL and compare asset versions. Use genuine owner/friend test accounts, not invented live data. Before declaring stable, observe the next real scheduled run and independently query its ledger and changed rows.
