# Foreign Picks v1.6 — Dual Cortex & Shared Cinema

Production-oriented, mobile-friendly static dashboard for GitHub Pages, using Supabase for email sign-in and row-level-protected user data. This update preserves the existing 29-title research catalog and v1.5 cloud feedback.

## New in v1.6

- **Watch Together:** A collection Owner or Editor records a viewing date, title and optional note once. Every collection member can separately open **My verdict** to confirm attendance, rate /10 and add notes. Confirming a joint session also updates that person's **private personal watch history** and queues private Cortex recalculation and cloud sync. Creating a session does NOT automatically mark other members watched.
- **Independent ratings:** A session rating and note start **private**. A member must explicitly tick **Share this session rating and note** to allow the other member to see them. Members can reopen and change this choice. Existing v1.5 `Share my verdict` is a separate, explicit sharing mechanism for ratings on queued films.
- **Opt-in radar chart:** Each member separately selects **Share my Cortex for comparison**. Only shared snapshots of psych/mind-bending/darkness weights, sample size and stage are displayed. Full personal history, rating notes, feature affinity and Cortex evolution events stay private. **Stop sharing** removes other members' access to the snapshot; **Refresh snapshot** updates it after other changes.
- **Paired rating visualization:** A two-person comparison chart renders only those sessions in which both people confirmed, rated and *voluntarily shared* their verdicts. The `taste agreement` indicator is `100 – 10 × mean absolute rating gap`, and is explicitly provisional below five paired ratings; it is not a standardized personality diagnostic.
- **Fairness-first shared ranking:** If and only if both share Cortex snapshots, scored catalog films not in the queue or joint-session history are ranked by `mean(two individually weighted fits) – 0.20 × |fit gap|`. Starting at five shared paired ratings, small evidence-shrunk feature-dependent corrections are added, bounded to ±5 points. Editorial ranking remains fallback if consent is absent. This is a cautious, explainable co-recommendation model, not an independently trained external neural network.

## Existing v1.5 functionality retained

Email login, Letterboxd-led research ratings, original Foreign Picks editorial curation, one-person adaptive Cortex, private notes and watched history, voluntary shared verdicts, roles, invitations, shared queue, research suggestions and data export. No new Supabase project or paid infrastructure.

## Live schema (Supabase project `hefvtvzobcersixrootr`)

Created with RLS enabled:
- `public.fp_shared_watch_sessions`: one session per collection, film and date; members read, Owner/Editor create and remove.
- `public.fp_shared_watch_feedback`: one feedback per session per user; self read/write; other collection members read **only when** `share_with_group = true`.
- `public.fp_shared_cortex_optins`: share current Cortex weight snapshot; self write, other collection members read **only when** `is_shared = true`.

All three have explicit `authenticated` grants, RLS policies invoking the existing private `fp_internal.fp_has_role` membership function, and foreign keys to existing collection/title/auth tables. A public service-role key is never used.

## Deployment

GitHub Pages: `https://daishmint.github.io/ForeignPicks/`, main branch root. Files: `index.html`, `app.js`, `cloud.mjs`, `collab.mjs`, `together.mjs`, `seed_catalog.json`, `.nojekyll`, `.gitignore`, documentation. Supabase Auth Site URL and Redirect URL should be the exact GitHub Pages URL.

## Acceptance tests and limits

A two-person simulated browser integration test passed collection creation, owner session creation, individual rating, private collection update, opt-in radar, friend-provided visible score, group ranking and opt-out. The database schema and RLS-enabled status were confirmed on the live project. The fully authenticated two-person flow has not yet been verified with two real accounts; such a test requires both users to accept a shared-collection invitation and opt in. No existing user feedback was modified in testing.

An email address added under Invite does not automatically receive an email invitation; send the site's URL separately. The existing 11:59 PM research automation has not been verified to persist discoveries into Supabase automatically. Auth email delivery for non-team users may require custom SMTP.


## Google sign-in (v1.6.1)

The sign-in screen supports Google OAuth using Supabase Auth. It is available after the project owner configures Google's OAuth provider; the website cannot turn on a disabled Supabase provider on its own.

1. In Google Cloud's [Auth Platform](https://console.cloud.google.com/auth/overview), set an External audience (test mode with both viewers as test users is sufficient for a two-person private pilot), add the `openid`, `userinfo.email`, and `userinfo.profile` scopes, and create a Web application OAuth client.
2. Set Authorized JavaScript origins to `https://daishmint.github.io` (origin only, no path).
3. Set Authorized redirect URI to `https://hefvtvzobcersixrootr.supabase.co/auth/v1/callback` (Supabase's callback URL, **not** the GitHub Pages page).
4. In [Supabase Google provider settings](https://supabase.com/dashboard/project/hefvtvzobcersixrootr/auth/providers?provider=Google), enable Google and paste the Google Client ID and Client Secret into the secure admin form. **Never commit the secret or share it in chat.**
5. Ensure [Supabase URL Configuration](https://supabase.com/dashboard/project/hefvtvzobcersixrootr/auth/url-configuration) includes `https://daishmint.github.io/ForeignPicks/` as a redirect.
6. Open Foreign Picks in Chrome/your browser, not an in-app browser (which Google can block), and choose **Continue with Google** using the same verified email as your existing magic-link account; Supabase can automatically link verified same-email identities.

The Google button checks the Auth provider status and shows a setup note if Google is disabled. Existing email magic-link login remains available.


## Foreign Picks v1.6.2 — Search & Add Title

After signing in, tap **+ Add Title** in the top toolbar. Search by an English/alternate/original movie or series title, choose a Wikidata result, review/edit the sourced fields, and select **Add to My Collection**. The site imports the title into the shared canonical catalog as **Community import — unreviewed**, and adds it to the requesting user's **Not Watched Yet** list without changing anyone's ratings or watch history. Existing curated titles are reused rather than overwritten; a friend can subsequently add the imported title to the Shared Library watch queue. The API is a signed-in-only, 20-new-title-per-day Supabase RPC, and no service-role secret is exposed.

Wikidata search/autofill is a public third-party browser request (CORS); availability depends on Wikimedia. Autopopulated fields include title, release year, format, country, language, original title, director, cast, runtime, genres and short sourced description *where supplied*. This is **not** a source of current Letterboxd/Rotten Tomatoes/IMDb scores, current streaming availability or personalized psychological intensity. Those values remain blank/unresearched until separately verified. No background research is triggered merely by importing a title. All user-facing imports require selection and confirmation.

The Google OAuth sign-in configuration remains separate from the import feature.


## Foreign Picks v1.6.3 — outside-catalog search repair

The Add Title control initializes before the main dashboard, has a visible Search action, and accepts title plus year (such as **Hope 2026**). The search merges Wikimedia entity labels and Wikipedia disambiguation/film-year matches, then ranks the appropriate year first. An exact Wikidata Q-ID or full Wikidata URL provides a reliable fallback for ambiguous titles. On mobile browsers that block direct cross-origin Wikimedia requests, the authenticated `fp-title-metadata` Supabase Edge Function relays only read-only, allowlisted Wikimedia metadata endpoints. The function has JWT verification enabled; it does not accept arbitrary URLs or OAuth secrets. No commercial TMDB/IMDb API is required.

Searching is **outside** the 29-title research pool; importing a selected Wikidata match saves a tagged, unreviewed shared research row and a private **Not Watched Yet** entry for the requesting user. A new work is not automatically scored for taste, reviews, buzz or streaming. The import RPC is unchanged, authenticated and rate-limited to 20 new entries per day.

This feature depends on Wikimedia coverage/uptime. Search is not guaranteed to find every film, but now provides explicit errors and an exact-ID fallback rather than silently ignoring user input.
