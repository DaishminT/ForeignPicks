import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { metadataComplete } from '../metadata.mjs';
const source=readFileSync(new URL('../supabase/functions/fp-research-enrich/index.ts',import.meta.url),'utf8');
const helpers=stripTypeScriptTypes(source.slice(source.indexOf('const WD='),source.indexOf('Deno.serve(')));
test('synopsis alone does not prevent metadata completion; browser/server policies agree',()=>{
 const server=new Function(helpers+'return {metadataComplete,cacheFresh}')();
 const complete={metadata_status:'sourced',synopsis:'Real synopsis',metadata:{creator:'A',cast:'B',runtime:'90 min',genres:'Drama',country:'Japan',language:'Japanese'}};
 assert.ok(metadataComplete(complete));assert.ok(server.metadataComplete(complete));
 for(const field of Object.keys(complete.metadata)){
  const partial=structuredClone(complete);delete partial.metadata[field];
  assert.equal(metadataComplete(partial),false);assert.equal(server.metadataComplete(partial),false);
 }
 assert.equal(server.cacheFresh({...complete,checked_at:new Date().toISOString()}),true);
 assert.equal(server.cacheFresh({...complete,checked_at:'2020-01-01'}),false);
});
test('metadata lookup refuses ambiguous same-title productions',async()=>{
 const entity=(id)=>({labels:{en:{value:'Test Film'}},descriptions:{en:{value:'2024 film'}},claims:{P577:[{mainsnak:{datavalue:{value:{time:'+2024-01-01T00:00:00Z'}}}}]}});
 const mockFetch=async url=>({ok:true,text:async()=>JSON.stringify(url.includes('wbsearchentities')?{search:[{id:'Q1'},{id:'Q2'}]}:{entities:{Q1:entity('Q1'),Q2:entity('Q2')}})});
 const {matchEntity}=new Function('fetch',helpers+'return {matchEntity}')(mockFetch);
 assert.equal(await matchEntity({id:'test',title:'Test Film',release_year:2024}),null);
});
function handlerFor({prior=null,verified=null,authenticated=true,imported=false}={}){
 let handler,writes=0,receptionCalls=0,saved;
 const server={auth:{getUser:async()=>({data:{user:authenticated?{id:'fixture'}:null},error:authenticated?null:Error('Denied')})},from(table){
  if(table==='fp_titles')return {select:()=>({in:async()=>({data:[{id:'fixture',title:'Fixture',release_year:2024,provenance:imported?'Community import — unreviewed':'Research'}],error:null})})};
  return {select:()=>({eq:()=>({maybeSingle:async()=>({data:prior,error:null}),single:async()=>({data:verified==='saved'?saved:verified,error:null})})}),upsert:async value=>{writes++;saved=value;return {error:null}}};
 }};
 const deno={env:{get:()=> 'server-only-fixture'},serve:fn=>handler=fn};
 const code=stripTypeScriptTypes(source.replace(/^import .*;$/gm,''));
 new Function('Deno','createClient','fetch','collectReception',code)(deno,()=>server,async()=>({ok:true,text:async()=>'{"search":[]}'}),async()=>{receptionCalls++;return {checked_at:new Date().toISOString(),sources:[],status:'unavailable',verified_metrics:0}});
 return {request:()=>handler(new Request('https://example.org',{method:'POST',headers:{Authorization:'Bearer test-session'},body:JSON.stringify({ids:['fixture']})})),writes:()=>writes,receptionCalls:()=>receptionCalls};
}
test('enrichment handler rejects unauthenticated callers before database writes',async()=>{
 const h=handlerFor({authenticated:false});assert.equal((await h.request()).status,401);assert.equal(h.writes(),0);
});
test('recent imported metadata still runs missing reception checks and preserves its synopsis',async()=>{
 const prior={title_id:'fixture',metadata_status:'sourced',synopsis:'Existing verified synopsis',metadata:{creator:'Verified director'},sources:[],checked_at:new Date().toISOString()};
 const h=handlerFor({prior,verified:'saved',imported:true});const data=await (await h.request()).json();
 assert.equal(h.receptionCalls(),1);assert.equal(data.results[0].record.synopsis,prior.synopsis);
 assert.equal(data.results[0].record.metadata.creator,'Verified director');assert.equal(data.results[0].record.metadata.reception.status,'unavailable');
});
test('enrichment handler uses recent cache without writes and detects failed read-back',async()=>{
 const prior={title_id:'fixture',metadata_status:'sourced',synopsis:'Existing verified synopsis',metadata:{},checked_at:new Date().toISOString()};
 const cached=handlerFor({prior});const data=await (await cached.request()).json();
 assert.equal(data.results[0].record.synopsis,prior.synopsis);assert.equal(cached.writes(),0);
 const failed=handlerFor({prior:{...prior,checked_at:'2020-01-01'},verified:{...prior,synopsis:'Incorrect'}});
 const failure=await (await failed.request()).json();assert.equal(failure.results[0].status,'error');assert.equal(failed.writes(),1);
});
