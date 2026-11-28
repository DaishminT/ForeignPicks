# Deploy Foreign Picks v1.5 — first published version

Supabase project: `hefvtvzobcersixrootr` · Canada Central. The v1.5 shared tables and policies are already provisioned in this project. Existing 29 titles and review sources remain preserved.

## 1. Create a GitHub repository

Using the GitHub account you connected to ChatGPT, create a repository named `foreign-picks` from <https://github.com/new>. At build time your connected GitHub app returned **no writable repositories**, so this package has been prepared but could not be pushed or deployed. If GitHub Pages on your plan requires a public repository, frontend code will be public but private Supabase database rows remain protected by RLS. Never commit secret/service-role keys, exported private viewing history or auth session tokens.

Upload the **contents** of this ZIP into the repository root:

```
index.html
app.js
cloud.mjs
collab.mjs
seed_catalog.json
README.md
DEPLOY.md
.nojekyll
```

## 2. Enable GitHub Pages

Repository → **Settings → Pages** → **Deploy from branch** → `main` / `/(root)` → Save. Use the exact verified Pages URL that GitHub displays; do not assume a guessed address works.

## 3. Set Supabase Auth redirects

Go to <https://supabase.com/dashboard/project/hefvtvzobcersixrootr/auth/url-configuration>. Set the **Site URL** to the exact deployed Pages address (including `/foreign-picks/` if applicable), and add that same address to **Redirect URLs**. Do not use a broad `*.github.io` wildcard. In Supabase Auth → Providers → Email, verify email magic-link sign-in is enabled; initial SMTP quotas may apply. Do not enable paid email or hosting services without approving their price.

## 4. First live sign-in and private data sync

1. Open the deployed site over HTTPS, enter your email and open the one-time link.
2. Verify the catalog shows 29 original titles (20 existing watchlist titles, nine discoveries).
3. Open a title → **Your verdict**, mark watched, enter a rating and short note → Save.
4. Verify **Synced to Supabase**, reload and verify the verdict and Cortex log persist.
5. Confirm other accounts do not see the private rating in their own collection.
6. If you have earlier browser-local verdicts, export them from the old dashboard and import the JSON through the v1.5 **Method & Export** screen. This affects matching personal feedback, not research records.

## 5. Invite your friend

1. Click **Shared Library** → **Create collection**. You become **Owner**.
2. Under **Invite someone**, enter your friend's email and choose **Editor** (can edit the shared queue) or **Viewer** (read access).
3. Click **Create invite**. **No email is sent automatically**: copy the deployed site link and send it to your friend yourself.
4. Your friend opens the site, signs in using the **same confirmed email** and accepts the pending invitation. The invitation expires after 14 days.
5. Add a researched movie to the shared queue; your friend can see it. Editors can edit queue priority/status or remove titles; viewers cannot.
6. Both parties keep separate **Marked Watched** records and Bias Cortex ratings.
7. To share a rating, mark that movie watched, save your verdict, open **Shared Library** and choose **Share my verdict** on the queued title. Confirm the disclosure. Later use **Stop sharing** to revoke that shared copy while retaining the private version.
8. An Editor can suggest a movie not yet in the database; the suggestion waits for source verification before entering the catalog.

**Invitation privacy:** receiving the site link alone grants no collection access; the email address and signed-in identity must match. Anyone signed in may browse the general research catalog, but only an accepted member can view a shared collection and only the author can modify their personal ratings.

## 6. Nightly discovery synchronization

The 11:59 PM Toronto research automation is configured to attempt non-destructive writes to the Supabase research tables when the connector is available. It has **not** yet been proven on a real scheduled run. Inspect the `fp_research_runs` table for a dated verified research write, then refresh the dashboard and confirm the corresponding discovery/ratings appear before claiming nightly synchronization is complete. Never let the research process overwrite user-private history, other members' verdicts, or collaboration permissions.

## Costs, current state and audit

Supabase project creation was quoted at $0/month. No paid product was enabled for v1.5. Latest Supabase security advisor check found no security warnings; unused indexes on empty newly created collaboration tables are expected. Backend schema is live, but there are currently zero shared collections/members until you sign in and create one.
