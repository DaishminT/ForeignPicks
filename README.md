# Foreign Picks v1.5 — collaborative cinematic discovery

**First deploy target:** v1.5, superseding the unpublished v1.4. This application reuses the full v1.4 research dashboard and adds invitation-based collaboration without changing the original 29 imported titles or the private adaptive Bias Cortex.

## What is implemented

- **Authenticated dashboard:** Supabase email magic-link sign-in, live 29-title research catalog, Letterboxd-first ratings, independently ranked **Mind-bending** and **Dark / disturbing** views, and original reviewed-discovery analysis.
- **Private profile:** watch/not-watched checkboxes, /10 ratings, free-text notes, feature preferences, adaptive 40/35/25 Bias Cortex with cautious learning, restore-baseline control and private evolution history. Personal tables (`fp_user_entries`, `fp_cortex_state`, `fp_cortex_evolution`) remain scoped by the signed-in `auth.uid()`.
- **Shared Library:** any signed-in member can create a collection; its creator is Owner. Only an Owner can create email-specific invitations assigning **Viewer** or **Editor**. Invitations expire in 14 days, and the invited person signs in with that verified email and accepts. Sending the website link is a *separate, manual action*; creating the database invite does **not** automatically send an email invitation.
- **Roles:** Owner can invite, remove and change member roles and edit the shared watch queue. Editor can edit the queue and propose new titles. Viewer can browse the shared queue and share their own verdict voluntarily. All roles can set their own display nickname.
- **Separate privacy:** members have individual watch states, ratings and Cortex learning. No private rating/note is exposed just because someone joins. Every **Share my verdict** action explicitly copies one watched title's rating/note into `fp_shared_verdicts`, visible to members; **Stop sharing** removes this copy but leaves the original private verdict untouched.
- **Suggestions:** editors can submit as-yet-unresearched titles. Suggestions remain separate from verified catalog titles until the research process verifies them.
- **Group suggestions:** the initial *Watch-together suggestions* display is **provisional**, ranked by existing editorial fit rather than an independently trained combined two-person Cortex. Future true group personalization requires sufficient explicitly shared ratings and a separate model.

## Security implementation

Supabase private and shared tables enforce Row Level Security. The collaboration tables are `fp_shared_collections`, `fp_shared_members`, `fp_shared_invitations`, `fp_shared_items`, `fp_shared_verdicts`, `fp_shared_suggestions`. Elevated internal invitation/member-management procedures live in an unexposed `fp_internal` schema, with invoker wrappers for the authenticated API and explicit role / email-verification checks. Data never uses a secret or service-role key in the frontend; only the project's public **publishable** key.

An invitation alone does **not** create access; the friend must log in with the matching confirmed email and accept. A website link alone has no editing authorization. The research catalog can be read by signed-in users, while private user feedback cannot be read by other users.

The Supabase database was migrated **in place**; no new paid infrastructure was enabled. Source is deployable to GitHub Pages, subject to the user's repository and GitHub Pages configuration.

## Files

- `index.html`: restored original UI + Shared Library modal.
- `app.js`: original research cards, watched controls, Bias Cortex.
- `cloud.mjs`: sign-in, research loading, private feedback reads/writes.
- `collab.mjs`: invitation, roles, shared queue, shared verdicts, suggestions.
- `seed_catalog.json`: original research snapshot for backup, **not** account state.
- `DEPLOY.md`: deployment and live acceptance testing.
- `.nojekyll`: GitHub Pages static hosting setting.

## Important limits

**No live website exists until a GitHub repository is created and deployed**, and real email login and friend acceptance must be verified after the Supabase Auth redirect URL is added. Browser integration tests use simulated Supabase sessions and do not create or overwrite any real user viewing history. The user's existing nightly research task is scheduled at 11:59 PM Toronto time, but its *actual scheduled database write* is not confirmed; a truly synchronized recurring discovery process requires an end-to-end scheduled write/read test. The dashboard loads research updates on sign-in or manual refresh, not by push notifications.

See `DEPLOY.md` for the next steps.

## Sign-in troubleshooting (v1.5.1)

- Do **not** open `index.html` directly as `file://` or a ChatGPT sandbox preview: ES module scripts can be blocked and Supabase email redirects cannot complete. Use a real HTTPS deployment.
- Configure the exact deployed URL in Supabase **Auth → URL Configuration** for both Site URL and Redirect URLs.
- Default Supabase SMTP delivers only to pre-authorized organization team email addresses. For a friend or a different email address, configure a transactional SMTP service; do not make your friend a Supabase organization administrator for email delivery.
- Built-in email delivery has a low rate limit and is not recommended for a publicly shared application.
- Check **Supabase → Logs → Auth** for `Email address not authorized`, rate-limit errors and HTTP requests.
