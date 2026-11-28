# Engineering lessons
- A commit is not a Pages deployment; verify live asset versions independently.
- A completed scheduled task is not a successful research sync. Require intended data read-back, actual timestamp and canonical ledger record. A manual backfill never proves nightly execution.
- A first-poll signature seeded after startup has a race. Derive from initial research snapshot; compare all content, not counts/created_at only. Include metadata cache.
- Never reload during unsaved feedback; separate research merge from personal state. Guard before and after asynchronous reads.
- Two RT metrics are one independent platform. Normalize aliases non-destructively, retain separate scores, source provenance and original scales; avoid duplicates.
- A cached source-linked synopsis or mirrored rating does not prove current direct upstream verification. Record uncertainty and do not invent absent values.
- Synthetic DOM/SQL role tests are valuable but not real browser or real two-member auth acceptance.
- Connector writes work, but this session container cannot resolve production/GitHub hosts; browser/Node checkout unavailable. Use reproducible repository tests and explicitly record limitations.
