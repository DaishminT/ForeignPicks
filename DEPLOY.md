# Foreign Picks v1.6 — live acceptance checklist

1. Open https://daishmint.github.io/ForeignPicks/ and hard-refresh the browser. The top banner should display v1.6.
2. Sign in by email as the collection owner and open **Shared Library**; its heading should read **Shared Cinema · v1.6**.
3. Create a shared collection, invite your friend by the exact email they use to authenticate, then send them the website URL separately. They must sign in and **Accept invitation** in their own Shared Library. Owner/Editor can create sessions; Viewer can submit their own session verdict.
4. Under **Watch Together**, choose a researched film, date and optional session note. Create the session. Each person opens **My verdict** for the same session and individually confirms, rates and enters any notes.
5. Check that submitting a confirmed session updates the submitter's **private** Collection and saved personal rating; after cloud sync, refresh the page to verify persistence.
6. To see two-person session ratings, each member must tick **Share this session rating and note**. To compare the two Bias Cortex profiles visually, both must separately select **Share my Cortex for comparison**. The radar chart then shows the two sets of three weights and the shared recommendation scores are fairness-aware.
7. Verify **Stop sharing my Cortex** removes your weight snapshot from another member's view on next refresh. Unchecking shared session rating similarly hides that person's previously shared session rating.
8. Verify five or more voluntarily shared paired ratings unlock cautious learned adjustment rather than an inflated precision claim.

No testing should modify someone else's private `fp_user_entries` or `fp_cortex_state`. A locally mocked browser test is not a substitute for real Supabase two-account acceptance testing.

### v1.6.1 Google OAuth activation

See the README's Google sign-in checklist. Publishing the Google button does **not** enable the Google provider server-side; the owner must configure Google Cloud and Supabase, and then test with a real account. Do not put the OAuth client secret in this public repository.


## Foreign Picks v1.6.2 — Search & Add Title

After signing in, tap **+ Add Title** in the top toolbar. Search by an English/alternate/original movie or series title, choose a Wikidata result, review/edit the sourced fields, and select **Add to My Collection**. The site imports the title into the shared canonical catalog as **Community import — unreviewed**, and adds it to the requesting user's **Not Watched Yet** list without changing anyone's ratings or watch history. Existing curated titles are reused rather than overwritten; a friend can subsequently add the imported title to the Shared Library watch queue. The API is a signed-in-only, 20-new-title-per-day Supabase RPC, and no service-role secret is exposed.

Wikidata search/autofill is a public third-party browser request (CORS); availability depends on Wikimedia. Autopopulated fields include title, release year, format, country, language, original title, director, cast, runtime, genres and short sourced description *where supplied*. This is **not** a source of current Letterboxd/Rotten Tomatoes/IMDb scores, current streaming availability or personalized psychological intensity. Those values remain blank/unresearched until separately verified. No background research is triggered merely by importing a title. All user-facing imports require selection and confirmation.

The Google OAuth sign-in configuration remains separate from the import feature.


### v1.6.3

- GitHub Pages files changed: `index.html`, `cloud.mjs`, and `title_import.mjs` (with cache-busting module URL).
- Supabase Edge Function `fp-title-metadata` deployed with `verify_jwt=true`. Only Wikimedia Action API read operations are allowed. The frontend invokes this only after a direct third-party API error.
- Search a title with a year (`Hope 2026`) and check the correct 2026 movie is identified before saving.
