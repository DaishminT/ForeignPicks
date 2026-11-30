// Direct reception only. External IDs come from the independently resolved Wikidata entity.
// No guessed URLs, individual review stars, synthetic scores, or cross-platform averages.
const definitions=[
 ['Letterboxd','P6127',/^(?:film:[1-9][0-9]*|[a-z0-9]+(?:[-_][a-z0-9]+)*)$/,'https://letterboxd.com/film/','/'],
 ['Rotten Tomatoes','P1258',/^(?:m|tv)\/[a-z0-9_-]+$/,'https://www.rottentomatoes.com/',''],
 ['Metacritic','P1712',/^(?:movie|tv)\/[a-z0-9_-]+$/,'https://www.metacritic.com/','/'],
];
export function receptionSources(entity){
 return definitions.flatMap(([platform,property,pattern,base,suffix])=>{
  const ids=(entity?.claims?.[property]||[]).filter(x=>x.rank!=='deprecated').map(x=>x.mainsnak?.datavalue?.value).filter(x=>typeof x==='string'&&pattern.test(x));
  // Conflicting identifiers require a human identity check.
  return new Set(ids).size===1?[{platform,url:base+ids[0]+suffix}]:[];
 });
}
const normalize=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/\s*\(\d{4}\)\s*$/,'').toLowerCase().replace(/[^a-z0-9]/g,'');
function structuredWorks(html){
 const objects=[];
 for(const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
  try{
   const parsed=JSON.parse(match[1].replace(/^\s*\/\*\s*<!\[CDATA\[\s*\*\//,'').replace(/\/\*\s*\]\]>\s*\*\/\s*$/,''));
   const walk=x=>{if(Array.isArray(x))x.forEach(walk);else if(x&&typeof x==='object'){if(['Movie','TVSeries'].includes(x['@type']))objects.push(x);if(x['@graph'])walk(x['@graph']);}};
   walk(parsed);
  }catch{/* An invalid data block is not evidence. */}
 }
 return objects;
}
export function parseReception(html,source,identity){
 const wanted=normalize(identity.title);if(!wanted)return [];
 const works=structuredWorks(html).filter(x=>normalize(x.name)===wanted);
 if(works.length!==1)return [];
 const work=works[0],year=Number(String(work.datePublished||work.dateCreated||'').slice(0,4));
 if(year&&identity.year&&Math.abs(year-identity.year)>1)return [];
 const aggregate=work.aggregateRating;
 const validScore=(v,max)=>v!==null&&v!==undefined&&String(v).trim()!==''&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
 if(source.platform==='Rotten Tomatoes'){
  // Recommendation tiles also contain score slots. Only the title's main scorecard is evidence.
  const cards=[...html.matchAll(/<media-scorecard\b[^>]*>([\s\S]*?)<\/media-scorecard>/gi)];
  if(cards.length!==1)return [];
  return ['critics','audience'].flatMap(metric=>{
   const values=[...cards[0][1].matchAll(new RegExp('<rt-text\\b[^>]*slot=["\\\']'+metric+'-score["\\\'][^>]*>\\s*(\\d{1,3})%\\s*</rt-text>','gi'))];
   if(values.length!==1||!validScore(values[0][1],100))return [];
   // Verify the structured aggregate agrees when it describes this population.
   const kind=aggregate?.name==='Tomatometer'?'critics':aggregate?.name==='AudienceScore'?'audience':null;
   if(kind===metric&&Number(aggregate.ratingValue)!==Number(values[0][1]))return [];
   return [{metric,display_value:values[0][1]+'%',review_count:kind===metric&&Number(aggregate.reviewCount)>0?aggregate.reviewCount+' reviews':null}];
  });
 }
 const scale=source.platform==='Letterboxd'?5:100;
 if(!aggregate||Number(aggregate.bestRating)!==scale||!validScore(aggregate.ratingValue,scale))return [];
 if(source.platform==='Metacritic'&&aggregate.name!=='Metascore')return [];
 const count=Number(aggregate.ratingCount||aggregate.reviewCount);
 if(!Number.isInteger(count)||count<=0)return [];
 return [{metric:'overall',display_value:Number(aggregate.ratingValue)+'/'+scale,review_count:count+' ratings/reviews'}];
}
async function readSource(source,fetcher){
 const allowed=new URL(source.url);let url=allowed;
 for(let redirects=0;redirects<=2;redirects++){
  const response=await fetcher(url.href,{redirect:'manual',signal:AbortSignal.timeout(10000),headers:{'User-Agent':'ForeignPicks/1.7 (source-linked reception)','Accept':'text/html'}});
  if([301,302,303,307,308].includes(response.status)){
   const location=response.headers.get('location');if(!location)throw Error('Redirect without location');
   url=new URL(location,url);if(url.origin!==allowed.origin||url.username||url.password)throw Error('Source redirect requires review');continue;
  }
  if(!response.ok)throw Error('Source HTTP '+response.status);
  const reader=response.body.getReader();let bytes=0;const chunks=[];
  try{for(;;){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>2000000)throw Error('Source page exceeds size limit');chunks.push(value);}}
  finally{await reader.cancel();}
  const joined=new Uint8Array(bytes);let offset=0;for(const chunk of chunks){joined.set(chunk,offset);offset+=chunk.byteLength;}
  return {html:new TextDecoder().decode(joined),url:url.href};
 }
 throw Error('Too many source redirects');
}
export async function collectReception(server,row,entity,{fetcher=fetch,now=new Date().toISOString()}={}){
 const sources=receptionSources(entity),attempts=[];let written=0;
 const identity={title:entity?.labels?.en?.value||row.title,year:row.release_year};
 for(const source of sources){
  let page,metrics;
  try{page=await readSource(source,fetcher);metrics=parseReception(page.html,source,identity);}
  catch(error){attempts.push({...source,status:'unavailable',reason:String(error.message).slice(0,160)});continue;}
  if(!metrics.length){attempts.push({...source,status:'unverified',reason:'No matching aggregate with supported evidence'});continue;}
  const rows=metrics.map(metric=>({...metric,title_id:row.id,platform:source.platform,source_url:page.url,source_method:'Direct page; Wikidata-linked identity; validated aggregate/scorecard',checked_on:now.slice(0,10),source_notes:'Retrieved source snapshot. Upstream freshness beyond retrieval is not guaranteed.'}));
  const {error}=await server.from('fp_review_scores').upsert(rows,{onConflict:'title_id,platform,metric'});if(error)throw Error('Reception write failed');
  const {data,error:readError}=await server.from('fp_review_scores').select('metric,display_value,source_url,checked_on').eq('title_id',row.id).eq('platform',source.platform);
  if(readError||!rows.every(r=>data?.some(v=>v.metric===r.metric&&v.display_value===r.display_value&&v.source_url===r.source_url&&v.checked_on===r.checked_on)))throw Error('Reception read-back failed');
  written+=rows.length;attempts.push({...source,status:'verified',metrics:rows.length});
 }
 return {checked_at:now,verified_metrics:written,sources:attempts,status:written?'partial':'unavailable',social_status:'Not researched; requires independent scheduled source review'};
}
