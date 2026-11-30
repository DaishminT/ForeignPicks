# Foreign Picks roadmap
## v1.7 — Research Synchronization (release candidate)
Finish verified scheduled research, historical reconciliation, stable identity, database read-back, content-aware automatic refresh and safe user-data handling. Complete release gates in TEST_MATRIX.md before marking stable.
## Next — after v1.7 acceptance
Improve evidence coverage and freshness, Canadian availability, title search, accessibility and mobile performance. Optimize snapshot polling to an incremental server revision only when measurements warrant it. Keep core editorial compatibility distinct from external ratings and popularity; retain independent personal and Shared Cortex.
No unrelated major features until release-critical gates are resolved.

2026-11-30 checkpoint: browser/Node regression, safe imports, metadata completion and direct import reception are implemented; genuine nightly read-back, owner/member acceptance and remaining source/provider validation still gate v1.7. See BACKLOG.md and ENGINEERING_LOG.md. No v1.8 work started.

Deployment checkpoint: v1.7 RC fixes are live from 4ea3bfb (PR #1); all runtime asset bytes, Pages and CI verified. Acceptance status remains unchanged until the outstanding real-account/nightly gates pass.
