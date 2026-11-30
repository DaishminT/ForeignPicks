# Architecture — v1.7
GitHub Pages static app on main; index.html loads versioned cloud.mjs, which uses authenticated Supabase JS. app.js owns UI state and Cortex; collab.mjs/together.mjs read authorized member data; title_import.mjs resolves stable Wikidata IDs; metadata.mjs progressively invokes fp-research-enrich (JWT required).
## Research sync
Nightly discovery validates identity and source evidence, writes research tables idempotently, independently SELECTs intended changes, then writes and re-reads fp_research_runs. Contract: stable external_run_id; research_status synced only after read-back; highlights object with mode nightly/manual, readback_verified boolean, inserted/updated/skipped integer counts; sources array, run_at actual verification timestamp. Only verified nightly rows count as nightly sync.
Browser obtains paginated ordered snapshots of fp_titles, fp_review_scores, fp_popularity_signals, fp_title_enrichment; initial signature derived from initial read. Canonical JSON detects in-place changes and additions. Poll every 60 seconds when visible and safe, with capped failure backoff. Merge research in place by stable ID; retain personal keys, settings and evolution log. Pending writes/open dialogs/active form inputs defer replacement. New metadata lookups bounded and guarded by session.
## Data separation
Research rows shared only as policy permits; research job never writes personal or collaboration tables. Authenticated owner can write own verdicts/Cortex; co-member visibility via RLS helper, no anonymous personal read. Shared Cortex derives comparison from current independent profiles. Review uniqueness title_id/platform/metric; RT critics and audience share platform and distinct metric. Original scales and provenance retained. No service-role keys in frontend.

## v1.7 completion work (2026-11-30)

`feedback.mjs` validates an entire personal import before any state mutation. It copies only permitted feedback fields and optional learning mode, preserves research and existing history, and the app appends one real import event. Unknown title IDs are skipped; malformed values fail atomically.

Metadata completeness includes creator, cast, runtime, genres, country and language, not just synopsis. Missing fields retry after four days; existing sourced synopsis is retained. Cache-derived fields can update to newer cache values while editorial fields remain authoritative. Imported titles also schedule missing/stale reception checks independently of metadata completeness.

The JWT-protected `fp-research-enrich` function resolves identity from Wikidata, then attempts direct Letterboxd, Rotten Tomatoes and Metacritic evidence using validated external identifiers. Reception parsing requires matching title/year where available, correct aggregate scale/type, and separate RT populations. Downloads are size/time bounded and cannot redirect across hosts. Upserts use the existing title_id/platform/metric key and require independent SELECT read-back. Attempt outcomes live in metadata.reception; blocked sources remain unavailable, not invented. Social research stays with the scheduled source review and never derives fake buzz from rating counts.

Optional catalog_data.availability_evidence stores region CA, checked_on, source_url, status and summary. UI labels aggregator reports and treats legacy availability as historical, not current verification. No schema/RLS changes were needed.

PR CI runs Node and Playwright fixtures. Production checks recursively compare actual module bytes and versioned references, then test anonymous access boundaries. Real-account and genuine-nightly gates remain distinct.
