/* Foreign Picks v1.7 — progressive, bounded metadata enrichment. */
let active=false;
const attempts=new Map();
export const metadataComplete = row => row?.metadata_status==='sourced' && !!row.synopsis && ['creator','cast','runtime','genres','country','language'].every(k=>typeof row.metadata?.[k]==='string'&&row.metadata[k].trim());
export async function mountAutoMetadata(client,{rows=[],isCurrent=()=>true}={}){
 if(active||!isCurrent())return;
 active=true;
 const app=()=>window.FPApp;
 const status=document.getElementById('metadataStatus');
 const say=value=>{if(status&&isCurrent())status.textContent=value};
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 try{
   const existing=new Map(rows.map(r=>[r.title_id,r]));
   const pending=(app()?.getState?.()?.data||[]).filter(r=>{
     if((attempts.get(r.id)||0)>Date.now())return false;
     const hit=existing.get(r.id);if(!hit)return true;
     const receptionDate=Date.parse(hit.metadata?.reception?.checked_at||'');
     if(/import/i.test(r.origin||'')&&(!Number.isFinite(receptionDate)||Date.now()-receptionDate>4*86400000))return true;
     if(metadataComplete(hit))return false;
     const age=(Date.now()-new Date(hit.checked_at).getTime())/86400000;
     return !Number.isFinite(age)||age>4;
   }).sort((a,b)=>Number(/import/i.test(b.origin||''))-Number(/import/i.test(a.origin||'')));
   if(!pending.length){say('Metadata cache · '+rows.filter(r=>r.metadata_status==='sourced'&&r.synopsis).length+' sourced summaries · unresolved sources remain pending');return;}
   let processed=0,sourced=0,unresolved=0,failed=0;
   for(let i=0;i<pending.length&&isCurrent();i+=2){
     const ids=pending.slice(i,i+2).map(r=>r.id);
     for(const id of ids)attempts.set(id,Date.now()+300000);
     let result;
     for(let n=0;n<3&&isCurrent();n++){
       try{
         result=await client.functions.invoke('fp-research-enrich',{body:{ids}});
         if(!result.error&&!result.data?.error)break;
         const code=result.error?.context?.status;
         if(code&&code!==429&&code<500)break;
       }catch(e){result={error:e};}
       if(n<2)await wait(300*2**n);
     }
     if(!isCurrent())return;
     if(result?.error||result?.data?.error||!Array.isArray(result?.data?.results)){failed+=ids.length;}
     else{
       const received=new Map(result.data.results.map(item=>[item.id,item]));
       for(const id of ids){
         const item=received.get(id);
         if(!item?.record||item.status==='error'){failed++;continue;}
         app()?.applyEnrichment?.(id,item.record);
         if(item.record.metadata_status==='sourced'&&item.record.synopsis)sourced++;else unresolved++;
       }
       app()?.refreshEnrichment?.();
     }
     processed+=ids.length;say('Metadata '+processed+'/'+pending.length+' checked · '+sourced+' sourced · '+unresolved+' unresolved · '+failed+' errors');
     if(i+2<pending.length)await wait(200);
   }
   say('Metadata pass · '+sourced+' sourced · '+unresolved+' unresolved · '+failed+' errors'+(failed?' · retry on subsequent catalog checks':''));
 }finally{active=false;}
}
