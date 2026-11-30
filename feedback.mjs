// Validate the entire import before changing any account state.
const personalKeys = ['status','userRating','watchDate','thoughts','likedFeatures','dislikedFeatures'];
const own = (o,k) => Object.hasOwn(o,k);
export function prepareFeedbackImport(catalog, input, featureKeys, now = new Date().toISOString()) {
  if (!input || !Array.isArray(input.data) || input.data.length > 20000) throw Error('Invalid Foreign Picks catalog structure');
  const seen = new Set(), allowed = new Set(featureKeys);
  for (const row of input.data) {
    if (!row || typeof row.id !== 'string' || !row.id || typeof row.title !== 'string' || seen.has(row.id)) throw Error('Invalid or duplicate stable ID in import');
    seen.add(row.id);
    if (own(row,'status') && !['New','To Watch','Watched','Skipped','Upcoming','Shortlisted'].includes(row.status)) throw Error('Invalid watch status');
    if (own(row,'userRating') && row.userRating !== null && (typeof row.userRating !== 'number' || !Number.isFinite(row.userRating) || row.userRating < 0 || row.userRating > 10)) throw Error('Personal ratings must be numbers from 0 to 10 or null');
    if (own(row,'thoughts') && (typeof row.thoughts !== 'string' || row.thoughts.length > 4000)) throw Error('Thoughts must contain at most 4000 characters');
    if (own(row,'watchDate') && row.watchDate !== null && row.watchDate !== '' && (typeof row.watchDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.watchDate) || !Number.isFinite(Date.parse(row.watchDate)) || new Date(row.watchDate).toISOString().slice(0,10) !== row.watchDate)) throw Error('Invalid watch date');
    for (const key of ['likedFeatures','dislikedFeatures']) if (own(row,key) && (!Array.isArray(row[key]) || row[key].some(x => !allowed.has(x)) || new Set(row[key]).size !== row[key].length)) throw Error('Invalid feedback features');
    if ((row.likedFeatures || []).some(x => (row.dislikedFeatures || []).includes(x))) throw Error('A feature cannot be both liked and disliked');
  }
  if (input.settings && own(input.settings,'learningMode') && !['baseline','adaptive'].includes(input.settings.learningMode)) throw Error('Invalid Cortex learning mode');
  const result = structuredClone(catalog), byId = new Map(result.data.map(r => [r.id,r]));
  let matched = 0;
  for (const row of input.data) {
    const target = byId.get(row.id); if (!target) continue;
    const keys = personalKeys.filter(k => own(row,k)); if (!keys.length) continue;
    for (const key of keys) target[key] = structuredClone(row[key]);
    if ((target.likedFeatures||[]).some(x=>(target.dislikedFeatures||[]).includes(x))) throw Error('Imported features conflict with existing feedback');
    if (target.status !== 'Watched') target.watchDate = null;
    target.userFeedbackUpdated = now;
    matched++;
  }
  // Foreign exports must never replace this account's model history or research.
  if (input.settings?.learningMode) result.settings.learningMode = input.settings.learningMode;
  return { catalog: result, matched, skipped: input.data.length - matched };
}
