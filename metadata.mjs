/* Foreign Picks v1.6.4 — server-sourced, progressive enrichment for all titles. */
export async function mountAutoMetadata(client){
 const app=()=>window.FPApp;
 const records=()=>app()?.getState?.()?.data||[];
 const status=document.getElementById('metadataStatus');
 const say=(value)=>{if(status)status.textContent=value};
 let rows=[];
 try{
   const res=await client.from('fp_title_enrichment').select('*');
   if(res.error)throw res.error;
   rows=res.data||[];
   for(const r of rows)app()?.applyEnrichment?.(r.title_id,r);
   app()?.refreshEnrichment?.();
 }catch(e){say('Metadata cache unavailable: '+e.message);return}
 const existing=new Map(rows.map(r=>[r.title_id,r]));
 const pending=records().filter(r=>{const hit=existing.get(r.id);if(!hit)return true;const age=(Date.now()-new Date(hit.checked_at).getTime())/86400000;return !Number.isFinite(age)||age>(hit.metadata_status==='sourced'?30:4)});
 pending.sort((a,b)=>Number((b.origin||'').includes('import'))-Number((a.origin||'').includes('import'))||Number(b.origin==='Original Foreign Picks')-Number(a.origin==='Original Foreign Picks'));
 if(!pending.length){say('Research metadata up to date · '+rows.length+' catalog entries checked');return}
 let count=0,ok=0,err=0;
 for(let i=0;i<pending.length;i+=2){
   const ids=pending.slice(i,i+2).map(r=>r.id);
   try{
     const res=await client.functions.invoke('fp-research-enrich',{body:{ids}});
     if(res.error||res.data?.error)throw Error(res.data?.error||res.error.message);
     for(const item of res.data?.results||[])if(item.record){app()?.applyEnrichment?.(item.id,item.record);if(item.record.metadata_status==='sourced')ok++;}
   }catch(e){err++;console.warn('Metadata lookup batch',e)}
   app()?.refreshEnrichment?.();
    count+=ids.length;
   say('Research enrichment '+count+'/'+pending.length+' checked · '+ok+' new sourced summaries'+(err?' · partial failures':''));
   await new Promise(resolve=>setTimeout(resolve,180));
 }
 say('Research enrichment complete · '+count+' checked'+(err?' · some sources unavailable':''));
}
