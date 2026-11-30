# Changelog
## v1.7 RC — 2026-11-28
- Prior six commits confirmed: b649801, 23ad7ae, c3e1cc7, f6c8827, 8f0c299, d08a777.
- 07d0a52: content-based paginated research polling, first-read signature and strict ledger status.
- d16093f: preserve personal state during in-place refresh; rating ordering and independent platform counting.
- 750a3c8: shared library title lookup uses live catalog.
- c7e5a79: browser asset cache revision.
- 3b9cbd2: executable regression suite.
- 01f4be2, 26fc8a4, 1d18f1a, 8f5621a: progressive metadata retries, stale response guard, open-dialog guard and asset cache revision 1703.
- Manual database audit: 36 titles, 36 nonempty sourced cache rows, 152 reception records (20 new, 2 corrected, 7 legacy metric aliases normalized); source/date fields present, not a guarantee of every source's accuracy. No title IDs changed. Existing 4 personal entries preserved.
- Manual research ledger read-back verified; nightly configuration updated, no genuine scheduled synced row yet.
- Security advisor: pre-existing leaked-password protection warning; no newly reported RLS issue.
Release candidate only; production and real-account acceptance remain unverified.

## v1.7 RC completion work — 2026-11-30

- Added validated feedback imports that preserve research and Cortex history and record a truthful import event; invalid imports fail before state changes.
- Added metadata completeness retries and replacement of stale cache-derived values.
- Implemented imported-title direct reception attempts (Letterboxd, RT critics/audience, Metacritic), explicit failure states, source identity/scale validation, idempotent writes and read-back. No fabricated buzz or availability.
- Added dated Canadian availability display; old notes are labeled historical.
- Tightened nightly ledger count validation; manual passes remain distinct.
- Established locked Node/Playwright toolchain, desktop/mobile browser regression, PR CI and recursive production asset verification.
- Manual research evidence: 22 review records checked, five metadata rows improved, three Canadian aggregator reports. Preserved personal feedback/Cortex hashes and stable title IDs.
- v1.7 remains a release candidate pending genuine nightly sync, real-account acceptance, remaining source coverage. PR #1 merged as 4ea3bfb; Pages and main CI passed, all eight runtime assets verified, and function v6 source/JWT read back.

- Corrected stale v1.6.3 hero label; visible release labels now consistently say v1.7 RC.
