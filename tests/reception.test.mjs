import { test } from 'node:test';
import assert from 'node:assert/strict';
import { receptionSources, parseReception, collectReception } from '../supabase/functions/fp-research-enrich/reception.mjs';
const claim=value=>({mainsnak:{datavalue:{value}}});
const entity={labels:{en:{value:'Fixture Film'}},claims:{P6127:[claim('fixture-film')],P1258:[claim('m/fixture_film')],P1712:[claim('movie/fixture-film')]}};
const jsonld=(platform,override={})=>'<script type="application/ld+json">'+JSON.stringify({'@type':'Movie',name:'Fixture Film',datePublished:'2024-01-01',aggregateRating:{name:platform==='Metacritic'?'Metascore':'Tomatometer',bestRating:platform==='Letterboxd'?5:100,ratingValue:platform==='Letterboxd'?4:81,ratingCount:16},...override})+'</script>';
const rt=jsonld('Rotten Tomatoes')+'<media-scorecard><rt-text slot="critics-score">81%</rt-text><rt-text slot="audience-score">88%</rt-text></media-scorecard><rt-text slot="critics-score">99%</rt-text><rt-text slot="audience-score">97%</rt-text>';
test('reception sources allow only unambiguous structured identifiers',()=>{
 assert.deepEqual(receptionSources(entity).map(x=>x.platform),['Letterboxd','Rotten Tomatoes','Metacritic']);
 assert.equal(receptionSources({claims:{P1258:[claim('https://evil.test')],P6127:[claim('../private')]}}).length,0);
 assert.equal(receptionSources({claims:{P1258:[claim('m/one'),claim('m/two')]}}).length,0);
});
test('direct reception validates title, year, population and original scale',()=>{
 assert.deepEqual(parseReception(rt,{platform:'Rotten Tomatoes'},{title:'Fixture Film',year:2024}).map(x=>[x.metric,x.display_value]),[['critics','81%'],['audience','88%']]);
 assert.equal(parseReception(rt,{platform:'Rotten Tomatoes'},{title:'Other Film',year:2024}).length,0);
 assert.equal(parseReception(rt,{platform:'Rotten Tomatoes'},{title:'Fixture Film',year:1999}).length,0);
 for(const platform of ['Letterboxd','Metacritic'])assert.equal(parseReception(jsonld(platform),{platform},{title:'Fixture Film',year:2024}).length,1);
 assert.equal(parseReception(jsonld('Letterboxd',{'@type':'Review'}),{platform:'Letterboxd'},{title:'Fixture Film'}).length,0);
 assert.equal(parseReception(jsonld('Metacritic',{aggregateRating:{name:'User score',bestRating:10,ratingValue:8,ratingCount:20}}),{platform:'Metacritic'},{title:'Fixture Film'}).length,0);
 const mismatched=rt.replace('>81%','>82%');assert.deepEqual(parseReception(mismatched,{platform:'Rotten Tomatoes'},{title:'Fixture Film'}).map(x=>x.metric),['audience']);
});
const fakeServer=()=>{
 const rows=new Map();return {rows,from(table){assert.equal(table,'fp_review_scores');return {
  upsert:async values=>{for(const v of values)rows.set([v.title_id,v.platform,v.metric].join('|'),v);return {error:null}},
  select:()=>{const filters=[];const query={eq(k,v){filters.push([k,v]);return query},then(resolve){return Promise.resolve({data:[...rows.values()].filter(r=>filters.every(([k,v])=>r[k]===v)),error:null}).then(resolve)}};return query}
 }}};
};
test('import reception writes are idempotent with independent read-back; source errors stay explicit',async()=>{
 const server=fakeServer();
 const fetcher=async url=>url.includes('letterboxd')?new Response('Blocked',{status:403}):new Response(url.includes('rottentomatoes')?rt:jsonld('Metacritic'));
 const options={fetcher,now:'2026-11-30T12:00:00Z'};
 const result=await collectReception(server,{id:'fixture',release_year:2024},entity,options);
 assert.equal(result.verified_metrics,3);assert.equal(result.sources[0].status,'unavailable');assert.match(result.sources[0].reason,/403/);
 await collectReception(server,{id:'fixture',release_year:2024},entity,options);assert.equal(server.rows.size,3);
 assert.match(result.social_status,/Not researched/);
});
test('reception rejects cross-host redirects and failed database read-back',async()=>{
 const server=fakeServer();const e={...entity,claims:{P1258:entity.claims.P1258}};
 const blocked=await collectReception(server,{id:'fixture'},e,{fetcher:async()=>new Response(null,{status:302,headers:{location:'https://internal.example/'}})});
 assert.equal(blocked.verified_metrics,0);assert.equal(server.rows.size,0);
 const bad={from:()=>({upsert:async()=>({error:null}),select:()=>({eq:()=>({eq:async()=>({data:[],error:null})})})})};
 await assert.rejects(()=>collectReception(bad,{id:'fixture',release_year:2024},e,{fetcher:async()=>new Response(rt)}),/read-back/);
});
