# Foreign Picks v1.6.4 — live acceptance checklist

1. Hard-refresh https://daishmint.github.io/ForeignPicks/ and confirm v1.6.4.
2. Sign in as the owner. Open Cure (1997), Sleep (2023) and Hope (2026); confirm source-linked synopses, creator/cast where available, labeled review provenance and appropriate uncertainty.
3. Test Add Title with a new, unambiguous title/year. Verify the imported record, metadata lookup, error state, refresh persistence and duplicate handling. Do not invent ratings.
4. Create or open a shared collection, invite the second viewer using the exact sign-in email, and accept the invitation in the other account. The join prompt must disclose automatic member visibility. Send the site link separately; an invite is not necessarily an email.
5. Each member independently marks a film watched, rates it and writes a distinct note. Both members should see the records automatically after sync and refresh, with no share toggles. Confirm each can edit only their own record.
6. Create a Watch Together session, then confirm attendance and enter distinct verdicts from both accounts. Check paired rating and current independent Cortex comparison; session creation alone must not mark anyone watched.
7. Use an unrelated authenticated account and an anonymous window to confirm personal ratings, thoughts and Cortex data are inaccessible. Verify removal from membership revokes access. Do not expose credentials or modify other users' data.
8. Verify provisional intensity estimates are labeled and do not train core weights. Check desktop/mobile layout, modal tabs, saved ratings, and browser-console errors.
9. Verify the existing nightly task's next real run and database writes; do not treat prompt changes as proof of successful scheduled execution.

## Status
Database backfill and main-branch source changes were verified on November 27, 2026. Real authenticated two-account browser testing remains outstanding. Google OAuth activation requires the owner configuration in README.md. The Supabase security advisor reported the existing leaked-password-protection warning; review it before declaring production-ready.
