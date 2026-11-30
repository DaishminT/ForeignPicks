/* Foreign Picks v1.7: signed-in, sourced Wikipedia/Wikidata metadata enrichment.
   Writes only public research enrichment rows, never personal ratings, and never invents reviews.
   SUPABASE_SERVICE_ROLE_KEY stays in Supabase's server runtime, never exposed to clients. */
import { createClient } from 'npm:@supabase/supabase-js@2.57.0';
import { collectReception } from './reception.mjs';
const ORIGIN = 'https://daishmint.github.io';
const CORS = {'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version','Access-Control-Allow-Methods':'POST,OPTIONS','Vary':'Origin'};
const json=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers:{...CORS,'Content-Type':'application/json','Cache-Control':'no-store'}});
const WD='https://www.wikidata.org/w/api.php';const WIKI='https://en.wikipedia.org/w/api.php';
const clean=(v:unknown,max=240)=>String(v??'').replace(/\s+/g,' ').trim().slice(0,max);
const yearOf=(v:unknown)=>{const m=clean(v).match(/\b(18\d\d|19\d\d|20\d\d)\b/);return m?Number(m[1]):null};
async function fetchAPI(url:string){const resp=await fetch(url,{headers:{'User-Agent':'ForeignPicks/1.6.4 (https://daishmint.github.io/ForeignPicks/; open cinematic metadata)',Accept:'application/json'},signal:AbortSignal.timeout(10000),redirect:'error'});if(!resp.ok)throw Error('Wikimedia returned '+resp.status);const bytes=await resp.text();if(bytes.length>1200000)throw Error('Metadata response too large');const obj=JSON.parse(bytes);if(obj.error)throw Error(obj.error.info||'Wikimedia error');return obj;}
function wdUrl(params:Record<string,string>){return WD+'?'+new URLSearchParams({format:'json',...params}).toString();}
const claims=(e:any,p:string):any[]=> (e?.claims?.[p]||[]).filter((v:any)=>v.rank!=='deprecated'&&v.mainsnak?.datavalue?.value).map((v:any)=>v.mainsnak.datavalue.value);
const qids=(e:any,p:string,n=8):string[]=>claims(e,p).map((v:any)=>v?.id).filter((v:any)=>typeof v==='string'&&/^Q\d+$/.test(v)).slice(0,n);
const release=(e:any)=>yearOf(claims(e,'P577')[0]?.time)||yearOf(claims(e,'P580')[0]?.time);
const filmLike=(d:string)=>/film|movie|motion picture|television|series|mini.?series|drama|documentary|anime|cinema/i.test(d);
const metadataComplete=(row:any)=>row?.metadata_status==='sourced'&&!!row.synopsis&&['creator','cast','runtime','genres','country','language'].every(k=>typeof row.metadata?.[k]==='string'&&row.metadata[k].trim());
const cacheFresh=(row:any)=>row&&Number.isFinite(Date.parse(row.checked_at))&&Date.now()-Date.parse(row.checked_at)<4*86400000;
const canonical=(value:any):any=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
async function matchEntity(row:any){
  const direct=/^wikidata-(Q\d+)$/i.exec(row.id)?.[1];
  if(direct){
    const obj=await fetchAPI(wdUrl({action:'wbgetentities',ids:direct,props:'labels|descriptions|claims|sitelinks',languages:'en'}));const e=obj.entities?.[direct];
    if(!e||e.missing||(!filmLike(e.descriptions?.en?.value||'')&&!qids(e,'P31').some(v=>['Q11424','Q5398426','Q1259759','Q506240','Q24856'].includes(v))))return null;
    const year=release(e);if(year&&row.release_year&&Math.abs(year-row.release_year)>1)return null;
    return {qid:direct,entity:e,quality:'direct'};
  }
  const title=clean(row.title,160).replace(/\s*\([^)]*\)\s*$/,'').trim();const expectedYear=Number(row.release_year||0);if(!title)return null;
  const search=await fetchAPI(wdUrl({action:'wbsearchentities',search:title,language:'en',limit:'40',type:'item'}));
  const results=(search.search||[]).filter((x:any)=>/^Q\d+$/.test(x.id)).slice(0,25);
  if(!results.length)return null;
  const ids=results.map((x:any)=>x.id).join('|');const details=await fetchAPI(wdUrl({action:'wbgetentities',ids,props:'labels|descriptions|claims|sitelinks',languages:'en'}));
  const candidates=results.map((x:any)=>{
    const e=details.entities?.[x.id]; if(!e||e.missing)return null;
    const label=clean(e.labels?.en?.value||x.label).toLocaleLowerCase();const desc=clean(e.descriptions?.en?.value||x.description).toLocaleLowerCase();
    const actualYear=release(e)||yearOf(desc);
    const equal=label===title.toLocaleLowerCase();const alt=label.includes(title.toLocaleLowerCase())||title.toLocaleLowerCase().includes(label);
    const matchingYear=expectedYear>0&&actualYear!==null&&Math.abs(expectedYear-actualYear)<=1;
    const mismatchYear=expectedYear>0&&actualYear!==null&&Math.abs(expectedYear-actualYear)>1;
    const movie=filmLike(desc)||qids(e,'P31',5).some((v:string)=>['Q11424','Q5398426','Q1259759','Q506240','Q24856'].includes(v));
    const score=(movie?45:-80)+(equal?70:alt?20:-45)+(matchingYear?95:mismatchYear?-130:0)+(e.sitelinks?.enwiki?.title?12:0);
    return {qid:x.id,entity:e,score,movie,matchingYear,mismatchYear,equal};
  }).filter(Boolean).sort((a:any,b:any)=>b.score-a.score);
  const best=candidates[0];if(!best||!best.movie||best.score<90||best.mismatchYear||(!best.equal&&!best.matchingYear))return null;
  // Reject insufficiently distinguished same-name works when release year cannot be verified.
  if(expectedYear&&!(best.matchingYear||best.equal&&best.score>125))return null;
  if(candidates[1]&&Math.abs(best.score-candidates[1].score)<15)return null;
  return {qid:best.qid,entity:best.entity,quality:best.matchingYear?'year-verified':'title-and-type'};
}
async function describe(row:any,matched:any=undefined){
  if(matched===undefined)matched=await matchEntity(row);
  if(!matched?.entity)return {title_id:row.id,metadata_status:'ambiguous',metadata:{},sources:[],synopsis:'',checked_at:new Date().toISOString()};
  const {qid,entity:e,quality}=matched;
  const related=[...new Set(['P57','P161','P136','P495','P364','P58'].flatMap(p=>qids(e,p,p==='P161'?8:5)))].slice(0,45);
  let labelMap:Record<string,string>={};
  if(related.length){try{const obj=await fetchAPI(wdUrl({action:'wbgetentities',ids:related.join('|'),props:'labels',languages:'en'}));for(const [key,val] of Object.entries(obj.entities||{}))labelMap[key]=clean((val as any)?.labels?.en?.value||'',160);}catch{/* retain Wikidata IDs only when labels unavailable */}}
  const labels=(p:string,n=6)=>qids(e,p,n).map((id:string)=>labelMap[id]).filter(Boolean);
  const article=e.sitelinks?.enwiki?.title;
  let synopsis='';let articleUrl='';
  if(article){articleUrl='https://en.wikipedia.org/wiki/'+encodeURIComponent(article.replace(/ /g,'_'));
    try{const json=await fetchAPI(WIKI+'?'+new URLSearchParams({action:'query',prop:'extracts',exintro:'1',explaintext:'1',redirects:'1',titles:article,format:'json'}));const pages=json.query?.pages||{};const first=Object.values(pages)[0] as any;const raw=String(first?.extract||'').replace(/\s+/g,' ').trim();synopsis=raw.slice(0,1500);}catch{/* Wikimedia may have no article intro available */}
  }
  const runtimes=claims(e,'P2047').map((v:any)=>typeof v?.amount==='string'?Math.round(Number(v.amount.replace('+',''))):null).filter((v:any)=>Number.isFinite(v)&&v>0&&v<1000);
  const enLabel=clean(e.labels?.en?.value||row.title,200);
  const nativeTitle=claims(e,'P1476').map((v:any)=>clean(v?.text,200)).find(Boolean)||'';
  const imdb=claims(e,'P345').map((v:any)=>clean(v,40)).find(v=>/^tt\d+$/.test(v))||'';
  const genre=labels('P136',8).join(', ');
  const media=e.descriptions?.en?.value||'';
  const metadata={title:enLabel,year:release(e)||row.release_year||null,creator:labels('P57',4).join(', ')||labels('P58',3).join(', '),cast:labels('P161',8).join(', '),country:labels('P495',4).join(', '),language:labels('P364',3).join(', '),genres:genre,original:nativeTitle,runtime:runtimes.length?String(runtimes[0])+' min':'',type:row.media_type,imdb_id:imdb,wikidata_qid:qid,article_title:article||'',short_description:clean(media,280),source_quality:quality};
  const sources=[{name:'Wikidata',url:'https://www.wikidata.org/wiki/'+qid,checked_at:new Date().toISOString()},...(articleUrl?[{name:'Wikipedia (overview)',url:articleUrl,checked_at:new Date().toISOString()}]:[])];
  return {title_id:row.id,source_qid:qid,metadata,synopsis,metadata_status:synopsis.length>75?'sourced':'partial',sources,checked_at:new Date().toISOString()};
}
Deno.serve(async(req:Request)=>{
  if(req.method==='OPTIONS')return new Response('ok',{headers:CORS});
  if(req.method!=='POST')return json({error:'Method not allowed'},405);
  try{
    const auth=req.headers.get('Authorization')||'';if(!/^Bearer [A-Za-z0-9._-]+$/.test(auth))return json({error:'Sign in required'},401);
    const endpoint=Deno.env.get('SUPABASE_URL')||'';const secret=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'';
    if(!endpoint||!secret)throw Error('Supabase server configuration unavailable');
    const server=createClient(endpoint,secret,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data:identity,error:userError}=await server.auth.getUser(auth.slice(7));if(userError||!identity.user)return json({error:'Invalid authentication session'},401);
    const body=await req.json();const ids=Array.isArray(body?.ids)?body.ids:[];
    if(ids.length<1||ids.length>3||ids.some((id:unknown)=>typeof id!=='string'||id.length>150))return json({error:'Provide one to three valid catalog IDs'},400);
    const {data:rows,error:readError}=await server.from('fp_titles').select('id,title,release_year,media_type,provenance').in('id',ids);
    if(readError)throw readError;
    const output=[];
    for(const row of rows||[]){try{
      const {data:prior,error:cacheError}=await server.from('fp_title_enrichment').select('*').eq('title_id',row.id).maybeSingle();
      if(cacheError)throw cacheError;
      const receptionDate=Date.parse(prior?.metadata?.reception?.checked_at||'');
      const needsReception=/import/i.test(row.provenance||'')&&(!Number.isFinite(receptionDate)||Date.now()-receptionDate>4*86400000);
      const needsMetadata=!(metadataComplete(prior)||cacheFresh(prior));
      if(!needsMetadata&&!needsReception){
        output.push({id:row.id,status:prior.metadata_status,record:prior});continue;
      }
      const matched=await matchEntity(row);
      const fresh=needsMetadata?await describe(row,matched):{...prior,checked_at:new Date().toISOString()};
      const retained=Object.fromEntries(Object.entries(prior?.metadata||{}).filter(([,v])=>v!==null&&v!==''&&v!==undefined));
      const additions=Object.fromEntries(Object.entries(fresh.metadata||{}).filter(([,v])=>v!==null&&v!==''&&v!==undefined));
      const sources=Array.from(new Map([...(prior?.sources||[]),...(fresh.sources||[])].filter((x:any)=>x?.url).map((x:any)=>[x.url,x])).values());
      const synopsis=prior?.synopsis||fresh.synopsis||'';
      const value={...fresh,source_qid:('source_qid' in fresh?fresh.source_qid:null)||prior?.source_qid||null,metadata:{...retained,...additions},synopsis,sources,metadata_status:prior?.metadata_status==='sourced'&&prior.synopsis?'sourced':fresh.metadata_status==='ambiguous'&&prior?.metadata_status==='partial'?'partial':fresh.metadata_status};
      if(needsReception)value.metadata.reception=await collectReception(server,row,matched?.entity);
      const {error:writeError}=await server.from('fp_title_enrichment').upsert(value,{onConflict:'title_id'});
      if(writeError)throw writeError;
      const {data:verified,error:verifyError}=await server.from('fp_title_enrichment').select('*').eq('title_id',row.id).single();
      if(verifyError||!verified||Date.parse(verified.checked_at)!==Date.parse(value.checked_at)||verified.synopsis!==value.synopsis||JSON.stringify(canonical(verified.metadata))!==JSON.stringify(canonical(value.metadata))||JSON.stringify(canonical(verified.sources))!==JSON.stringify(canonical(value.sources)))throw Error('Metadata read-back failed');
      output.push({id:row.id,status:verified.metadata_status,record:verified});
    }catch(e){output.push({id:row.id,status:'error',error:clean((e as Error).message,180)});}}
    return json({results:output});
  }catch(error){return json({error:clean((error as Error).message,160)},500)}
});
