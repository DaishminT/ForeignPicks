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

The live code includes the Google button. The project owner must configure the Google Cloud OAuth client and enable the Google provider in Supabase. Use the exact callback and origin documented in README. No OAuth client secret belongs in this public repository. Until the provider is configured, email magic-link authentication remains the fallback.
