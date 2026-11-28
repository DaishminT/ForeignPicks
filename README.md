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

Foreign Picks now offers a Google OAuth button alongside email magic links. The Google provider must be enabled by the project owner; code alone cannot activate it.

1. Open [Google Auth Platform](https://console.cloud.google.com/auth/overview), create/select a Cloud project and configure External audience (testing with the two users added as test users is sufficient for a private pilot).
2. Create a **Web application** OAuth client. Authorized JavaScript origin: `https://daishmint.github.io` (no path). Authorized redirect URI: `https://hefvtvzobcersixrootr.supabase.co/auth/v1/callback` (Supabase callback, NOT the GitHub Pages path).
3. In [Supabase Google provider settings](https://supabase.com/dashboard/project/hefvtvzobcersixrootr/auth/providers?provider=Google), enable Google and enter the Client ID and Secret in the secure Dashboard fields. **NEVER put the client secret in GitHub or chat.**
4. Make sure [Supabase Auth URL Configuration](https://supabase.com/dashboard/project/hefvtvzobcersixrootr/auth/url-configuration) allows `https://daishmint.github.io/ForeignPicks/`.
5. Test in Chrome, not an embedded/in-app browser. Use the **same verified Google email** as your existing Foreign Picks account to allow Supabase's automatic same-email identity linking; otherwise a different account might be created.

The login screen automatically checks the public Supabase Auth provider status. When Google is disabled, it shows a setup reminder rather than redirecting to an unconfigured provider. Email login remains available as fallback.
