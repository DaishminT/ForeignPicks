import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const source=await readFile(new URL('../cloud.mjs',import.meta.url),'utf8');
const endpoint=source.match(/const PROJECT_URL = '([^']+)'/)[1];
const apikey=source.match(/const PUBLISHABLE_KEY = '([^']+)'/)[1];
const results=[];
const settings=await fetch(endpoint+'/auth/v1/settings',{headers:{apikey},signal:AbortSignal.timeout(15000)});
assert.equal(settings.status,200);const auth=await settings.json();
results.push({auth_settings:200,google_enabled:auth.external?.google,email_enabled:auth.external?.email});
for(const table of ['fp_titles','fp_research_runs','fp_user_entries','fp_cortex_state','fp_cortex_evolution','fp_shared_collections','fp_shared_members']){
 const response=await fetch(endpoint+'/rest/v1/'+table+'?select=*&limit=1',{headers:{apikey},signal:AbortSignal.timeout(15000)});
 const data=await response.json();
 assert.ok([401,403].includes(response.status)||(response.ok&&Array.isArray(data)&&data.length===0),`Anonymous access exposed ${table}`);
 results.push({table,status:response.status,anonymous_rows_visible:0});
}
const edge=await fetch(endpoint+'/functions/v1/fp-research-enrich',{method:'POST',headers:{apikey,'Content-Type':'application/json'},body:JSON.stringify({ids:[]}),signal:AbortSignal.timeout(15000)});
assert.equal(edge.status,401);results.push({enrichment_without_session:edge.status});
console.log(JSON.stringify({verified_at:new Date().toISOString(),checks:results},null,2));
