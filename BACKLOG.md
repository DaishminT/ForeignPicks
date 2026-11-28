# Prioritized engineering backlog — 2026-11-28
## P0 release gates still open
- [ ] Confirm production GitHub Pages serves the actual latest asset revisions, not just repository main.
- [ ] Observe a genuine scheduled nightly research run with canonical ledger mode=nightly, readback_verified=true and accurate counts. Manual audit is NOT a nightly run.
- [ ] Test actual signed-in browser: Google/email authentication, automatic refresh during a real DB change, open feedback/unsaved changes, add/import, exports, watch history and mobile layout.
- [ ] Test real second member: read each other's verdicts/Cortex, neither can edit other's records; unrelated account denied; invitation and joint session regression.
- [ ] Run repository Node regression suite in actual checkout/CI; JS isolate tests passed, local network checkout blocked.
## P0 implementation completed
- [x] First-poll and in-place change detection, including review/popularity/enrichment.
- [x] Safe in-place catalog refresh preserving personal verdicts, history and mode; defer while forms/dialogs or pending writes are active.
- [x] Read-run ledger permissions; strict verified-nightly contract with inserted count and actual read-back timestamp.
- [x] Cache versions for changed JS modules and HTML; source checks completed, production propagation unverified.
- [x] Three previous discoveries found and historical reconciliation confirmed, no duplicate title/year/type group.
- [x] Simulated outsider and existing owner read-policy tests, anonymous grants restricted.
## P1
- [x] Audit metadata/reception coverage across all 36 titles; repair Chime synopsis; 152 rating rows, source URL/date present, normalize legacy RT aliases.
- [ ] Independently revalidate older reception/metadata source URLs and values; do not treat URL presence as validation. Complete 3+ independent platforms where available; Letterboxd priority. Distinguish cached mirror from direct.
- [ ] Automatic independently verified reviews/buzz for newly imported films; Wikipedia/Wikidata metadata only does not supply external review or social evidence.
- [ ] Validate Canadian streaming with dated region-specific provider evidence; older snapshots not current availability.
- [ ] Improve per-title metadata coverage beyond synopsis; provisional editorial scores must not train core Cortex.
## P2
- [ ] Mobile/browser performance, accessibility and import reliability against actual accounts.
- [ ] Improve sync efficiency and error recovery at scale. Preserve stable IDs and all personal/shared data.
