import { expect } from '@playwright/test';
export async function boot(page, { signedIn=true }={}) {
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
    const url=route.request().url();
    if(url.startsWith('http://127.0.0.1:3000/'))return route.continue();
    if(url.includes('cdn.jsdelivr.net/npm/@supabase/supabase-js'))return route.fulfill({contentType:'application/javascript',body:'export const createClient=()=>window.fixture.client;'});
    if(url.endsWith('/auth/v1/settings'))return route.fulfill({json:{external:{google:true}}});
    if(url.includes('wikidata.org/w/api.php'))return route.fulfill({json:{entities:{Q123:{id:'Q123',labels:{en:{value:'Fixture Film'}},descriptions:{en:{value:'2024 film'}},claims:{P31:[{mainsnak:{datavalue:{value:{id:'Q11424'}}}}],P577:[{mainsnak:{datavalue:{value:{time:'+2024-01-01T00:00:00Z'}}}}]}}}}});
    return route.abort('blockedbyclient');
  });
  await page.addInitScript(({signedIn})=>{
    const title={id:'fixture-a',title:'Fixture Film',release_year:2024,country:'Japan',language:'Japanese',media_type:'Film',editorial_fit:84,psych_score:8,mindbend_score:8,darkness_score:9,provenance:'Discovery',legacy_status:'New',catalog_data:{hook:'Fixture hook',genres:'Mystery'}};
    const enrichment={title_id:title.id,metadata_status:'sourced',synopsis:'Fixture synopsis',metadata:{creator:'Fixture director',cast:'Fixture cast',runtime:'90 min',genres:'Mystery',country:'Japan',language:'Japanese'},sources:[{name:'Fixture evidence',url:'https://example.org/film'}],checked_at:new Date().toISOString()};
    const db={fp_titles:[title],fp_title_enrichment:[enrichment],fp_review_scores:[{id:'review-a',title_id:title.id,platform:'Letterboxd',metric:'overall',display_value:'4.0/5',source_url:'https://example.org/review',source_method:'Test fixture',review_count:'120 ratings',source_notes:'Historical snapshot',checked_on:'2026-11-30'}],fp_user_entries:[],fp_cortex_state:[],fp_cortex_evolution:[],fp_popularity_signals:[],fp_research_runs:[]};
    const fixture=window.fixture={db,writes:[],failWrites:false,rpcCalls:[],metadataCalls:0};
    class Query {
      constructor(table){this.table=table;this.filters=[];this.singleResult=false;}
      select(){return this;} order(){return this;} limit(n){this.limitN=n;return this;} range(a,b){this.rangeN=[a,b];return this;}
      eq(k,v){this.filters.push(r=>r[k]===v);return this;} in(k,v){this.filters.push(r=>v.includes(r[k]));return this;}
      contains(k,v){this.filters.push(r=>Object.entries(v).every(([a,b])=>r[k]?.[a]===b));return this;}
      maybeSingle(){this.singleResult=true;return this;} single(){this.singleResult=true;return this;}
      upsert(value,options){this.write=value;this.conflict=options?.onConflict||'id';return this;}
      insert(value){return this.upsert(value);} delete(){throw Error('Unexpected fixture delete');}
      then(resolve,reject){return Promise.resolve().then(()=>{
        if(this.write){
          if(fixture.failWrites)return {data:null,error:{message:'Fixture save failure'}};
          fixture.writes.push({table:this.table,rows:structuredClone(this.write)});
          for(const row of Array.isArray(this.write)?this.write:[this.write]){
            const rows=db[this.table]||=[];const i=rows.findIndex(x=>this.conflict.split(',').every(k=>x[k]===row[k]));
            if(i>=0)rows[i]={...rows[i],...structuredClone(row)};else rows.push(structuredClone(row));
          }
        }
        let rows=(db[this.table]||[]).filter(r=>this.filters.every(f=>f(r)));
        if(this.rangeN)rows=rows.slice(this.rangeN[0],this.rangeN[1]+1);if(this.limitN)rows=rows.slice(0,this.limitN);
        return {data:structuredClone(this.singleResult?rows[0]||null:rows),error:null};
      }).then(resolve,reject);}
    }
    fixture.client={channel:()=>({on(event,filter,handler){
      if(filter.table==='fp_research_runs')fixture.notifyNightly=handler;
      return this;
    },subscribe(){return this;}}),removeChannel(){},from:table=>new Query(table),auth:{
      onAuthStateChange(){},getSession:async()=>({data:{session:signedIn&&!sessionStorage.getItem('fixtureSignedOut')?{user:{id:'fixture-user'}}:null},error:null}),
      signOut:async()=>{sessionStorage.setItem('fixtureSignedOut','1');return {error:null}},
      signInWithOAuth:async()=>({error:{message:'Fixture provider unavailable'}}),signInWithOtp:async()=>({error:{message:'Fixture email failure'}})
    },functions:{invoke:async()=>{fixture.metadataCalls++;return {data:{results:[{id:title.id,status:'sourced',record:enrichment}]},error:null}}},rpc:async(name,payload)=>{fixture.rpcCalls.push({name,payload});return {data:title.id,error:null}}};
  },{signedIn});
  await page.goto('/');
  if(signedIn)await expect(page.locator('#syncStatus')).toContainText('Connected to Supabase');
  else await expect(page.locator('#gateMessage')).toContainText('Choose Google');
  return errors;
}
