# Foreign Picks v1.7 — Research Synchronization

Mobile-friendly GitHub Pages dashboard backed by Supabase Auth and row-level security. Existing catalog, IDs, and personal feedback are retained.

## Current behavior
- Title imports use Wikidata lookup and initiate authenticated metadata enrichment immediately after import. Existing catalog rows load cached source-linked synopses and metadata. Unavailable or ambiguous data remains explicitly unverified.
- Research metadata is stored in `fp_title_enrichment`. The JWT-protected `fp-research-enrich` function preserves existing sourced synopses; partial results can be enriched without discarding prior evidence.
- Imports attempt identity-linked direct Letterboxd, Rotten Tomatoes and Metacritic reception, with explicit source failures and read-back. Reviews list Letterboxd first, separate Rotten Tomatoes critic and audience percentages, and show source links, method and checked date. Cached aggregator mirrors are identified as such, not direct fresh ratings. Rating counts are reach proxies, not audience totals or social buzz.
- Provisional synopsis-based intensity and compatibility estimates are labeled and excluded from core Cortex training. Unavailable fields remain unverified; no fabricated critic scores, streaming rights or social counts.
- Sharing is automatic between authenticated current members of the same collection. Members can see each other's saved viewing status, ratings, thoughts, and Cortex information. Only the record owner can edit personal feedback. Unrelated accounts and anonymous visitors have no access to those personal records.
- Watch Together records a session once, then each member confirms attendance and submits their own verdict. Session creation does not mark others watched. Member comparison uses independent Cortex profiles; the shared recommendation is a fairness-aware combination, not a new independently trained model.
- Invitations and role-based shared queue management remain available. Legacy consent switches are no longer required; legacy snapshot tables may remain for compatibility.
- Existing nightly discovery task remains enabled at 11:59 PM Toronto time, with member-scoped instructions. Scheduled database writes have not been independently observed.

## Deployment and verification
GitHub Pages: https://daishmint.github.io/ForeignPicks/ (main branch root). Supabase project: `hefvtvzobcersixrootr`.
Public frontend files: index.html, app.js, cloud.mjs, collab.mjs, together.mjs, title_import.mjs, metadata.mjs, seed_catalog.json.
Database: `fp_titles`, `fp_title_enrichment`, `fp_review_scores`, `fp_popularity_signals`, personal and shared tables. Never expose a service-role key. See DEPLOY.md for acceptance tests.
The catalog backfill and source commits are verified; fully authenticated two-account browser acceptance testing is outstanding. This is a release candidate, not a final verified release.

## Google sign-in (v1.6.1)

The sign-in screen supports Google OAuth using Supabase Auth. It is available after the project owner configures Google's OAuth provider; the website cannot turn on a disabled Supabase provider on its own.

1. In Google Cloud's [Auth Platform](https://console.cloud.google.com/auth/overview), set an External audience (test mode with both viewers as test users is sufficient for a two-person private pilot), add the `openid`, `userinfo.email`, and `userinfo.profile` scopes, and create a Web application OAuth client.
2. Set Authorized JavaScript origins to `https://daishmint.github.io` (origin only, no path).
3. Set Authorized redirect URI to `https://hefvtvzobcersixrootr.supabase.co/auth/v1/callback` (Supabase's callback URL, **not** the GitHub Pages page).
4. In [Supabase Google provider settings](https://supabase.com/dashboard/project/hefvtvzobcersixrootr/auth/providers?provider=Google), enable Google and paste the Google Client ID and Client Secret into the secure admin form. **Never commit the secret or share it in chat.**
5. Ensure [Supabase URL Configuration](https://supabase.com/dashboard/project/hefvtvzobcersixrootr/auth/url-configuration) includes `https://daishmint.github.io/ForeignPicks/` as a redirect.
6. Open Foreign Picks in Chrome/your browser, not an in-app browser (which Google can block), and choose **Continue with Google** using the same verified email as your existing magic-link account; Supabase can automatically link verified same-email identities.

Google and email providers were confirmed enabled on 2026-11-30; real-account delivery/sign-in acceptance remains open. The Google button checks provider status and shows a setup note if disabled. Existing email magic-link login remains available.


## Engineering

Use Node 24. `npm ci && npm test` runs the regression suite; install Chromium with `npx playwright install chromium`, then `npm run test:browser` runs desktop/mobile fixtures. See DEPLOY.md for production verification, rollback and the owner acceptance checklist. ENGINEERING_LOG.md records evidence and unresolved release gates. This is still a release candidate.
