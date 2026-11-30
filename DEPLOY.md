# Foreign Picks v1.7 — deployment and owner acceptance

Production: https://daishmint.github.io/ForeignPicks/ . Release candidate until the gates below pass.

## Reproducible engineering checks

Use Node 24 and Python 3. Run `npm ci`, `npm test`, `npx playwright install chromium`, and `npm run test:browser`. An installed Chromium can be selected with `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium`. The browser suite uses isolated fixtures and never writes production records.

After merge/Pages completion run `npm run verify:production` and `node scripts/verify-public-access.mjs`. The asset checker compares exact bytes for HTML and every locally referenced module, including lazy imports and versioned URLs. In a proxy-managed environment run Node with `NODE_USE_ENV_PROXY=1`; do not disable TLS checks.

Edge source is in `supabase/functions/fp-research-enrich/`. Keep `verify_jwt=true`; deploy index.ts, reception.mjs, deno.json and deno.lock together. Type check with Deno 2.9.6. Source/read-back checks and anonymous 401 do not substitute for a signed-in invocation.

## Owner and second member acceptance (agreed in engineering session)

Use two separate browser profiles on the live site. Use your established accounts; never send passwords, tokens or private exports through chat. Record pass/fail and short errors for each step.

1. **Sign-in and existing records.** Sign in using Google; also confirm email-link delivery if used. Confirm existing watched states, ratings, notes, watch dates and Cortex history. Export JSON as a private backup before editing anything.
2. **Invite and visibility.** Owner opens the shared collection and invites the second account's exact sign-in email. Second member accepts the disclosure. Both should see the other's saved verdicts/Cortex. Check that only your own verdict is editable.
3. **Save, refresh and mobile.** Use a title you actually watched. Save your own rating/note, wait for “Synced to Supabase”, reload, and confirm persistence. Repeat on a narrow/mobile viewport. Open a verdict and type an unsaved note; verify it stays intact while research changes are applied to the database. Close the dialog and blur inputs; the catalog should update on the next eligible 60-second check. Coordinate a real source-backed research change with engineering; do not insert fake research.
4. **Import and reception.** Search a title plus year or exact Wikidata ID. Confirm the identity before adding; repeat the same import to verify no duplicate or lost verdict. Inspect metadata and Reviews: direct reception should show checked source results or explicit unavailable/unverified reasons, never invented scores. Allow a catalog check to load newly saved reviews. Missing social evidence must remain unresearched.
5. **Portable feedback.** Download JSON and CSV. Re-import your own unchanged JSON only if you intend to restore matching feedback. Confirm research titles are unchanged and earlier Cortex events remain; one real import event is appended. An invalid rating/date import must show an error without changing records.
6. **Watch Together.** Create a session for a film genuinely watched together. Session creation alone must not mark either account watched. Each member confirms attendance and enters their own verdict; compare the two independent Cortex profiles.
7. **Access boundaries.** Verify an unrelated authenticated account and an anonymous window cannot see personal/shared records. Remove the second member only if both agree, confirm their access is revoked, then reinvite if desired. Do not share other members' notes outside the collection.

Report these seven results, browser/device used, and any error text. Engineering will independently recheck database writes/counts and release gates; a UI success toast alone is insufficient.

## Scheduled acceptance

The existing automation remains at 23:59 America/Toronto. Independently inspect its next genuine occurrence, intended research rows and `fp_research_runs`. Require stable external_run_id, mode=nightly, status=synced, readback_verified=true and accurate nonnegative inserted/updated/skipped counts. A manual check or “completed” task status does not pass this gate.

## Rollback

Revert the frontend change on main through a reviewable branch and repeat Pages byte verification. Pre-change Edge Function v2 source is available at `b17a487:supabase/functions/fp-research-enrich/index.ts` and the accompanying deno.json; redeploy that source with JWT enforcement on if needed. Do not roll back private data or overwrite current feedback. Manual research updates have before-values/source evidence in evidence/2026-11-30-research-audit.json; review facts before reverting them.
