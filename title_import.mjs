/* Foreign Picks v1.6.3 — outside-catalog film & series lookup.
   Keyless Wikidata + Wikipedia discovery, including year-disambiguation and Q-id fallback.
   Only human-approved, sourced metadata is added. Never fabricate ratings or taste scores. */
export function mountTitleImport(client) {
  const $ = id => document.getElementById(id);
  const dialog = $('titleImportDialog');
  const search = $('titleImportSearch');
  const results = $('titleImportResults');
  const form = $('titleImportForm');
  const status = $('titleImportStatus');
  const submit = $('titleImportSubmit');
  const sourceLink = $('titleImportSource');
  const searchBtn = $('titleImportSearchBtn');
  const inputIds = ['Title','Year','Type','Country','Language','Original','Director','Cast','Runtime','Genres','Description'];
  if (!client || !dialog || !search || !results || !form || !status || !submit || !sourceLink || !$('openTitleImport')) {
    throw Error('Add Title cannot initialize: missing browser controls or authentication connection.');
  }
  const wdAPI = 'https://www.wikidata.org/w/api.php';
  const wikiAPI = 'https://en.wikipedia.org/w/api.php';
  let requestId=0, searchDelay, selection=null, busy=false;
  const notify = (message,failed=false) => {status.textContent=message;status.classList.toggle('errorText',failed);};
  const value = name => $('titleImport'+name).value.trim();
  const sanitize = text => String(text||'').trim();
  const parseQuery = input => {
    const s=sanitize(input);
    const urlMatch=s.match(/(?:wikidata\.org\/wiki\/|^)(Q[1-9][0-9]{0,14})(?:\b|$)/i);
    if (urlMatch) return {qid:urlMatch[1].toUpperCase(),term:'',year:null};
    const yearMatch=s.match(/(?:\(|\b)((?:18|19|20)\d{2})(?:\)|\b)/);
    const year=yearMatch?Number(yearMatch[1]):null;
    const term=yearMatch?s.replace(yearMatch[0],' ').replace(/\b(?:film|movie|tv|series|television)\b/gi,' ').replace(/[()]/g,' ').replace(/\s+/g,' ').trim():s;
    return {qid:null,term:term||s,year};
  };
  const getJSON = async (url, signal) => {
    // Try the public CORS endpoint first. Restricted mobile in-app browsers may block it;
    // an authenticated Supabase Edge Function then proxies only allowlisted, read-only Wikimedia lookups.
    try {
      const response=await fetch(url,{mode:'cors',credentials:'omit',signal,headers:{Accept:'application/json'}});
      if(!response.ok)throw Error('External title database returned HTTP '+response.status);
      const data=await response.json();
      if(data?.error)throw Error(data.error.info||'External lookup failed');
      return data;
    } catch(directError) {
      if(!client.functions?.invoke)throw directError;
      const {data,error}=await client.functions.invoke('fp-title-metadata',{body:{url}});
      if(error)throw Error('Wikimedia lookup unavailable: '+String(data?.error||error.message||directError?.message||'network blocked'));
      if(data?.error)throw Error(data.error);
      if(!data||typeof data!=='object')throw Error('No data returned by external search');
      return data;
    }
  };
  function lookupURL(ids){
    return wdAPI+'?'+new URLSearchParams({action:'wbgetentities',ids:Array.isArray(ids)?ids.join('|'):ids,props:'labels|descriptions|claims',languages:'en',format:'json',origin:'*'});
  }
  function exactWikipediaURL(title){
    return wdAPI+'?'+new URLSearchParams({action:'wbgetentities',sites:'enwiki',titles:title,props:'labels|descriptions|claims',languages:'en',format:'json',origin:'*'});
  }
  function wikiSearchURL(query){
    return wikiAPI+'?'+new URLSearchParams({action:'query',generator:'search',gsrsearch:query,gsrlimit:'10',prop:'pageprops',ppprop:'wikibase_item',format:'json',origin:'*'});
  }
  function wdSearchURL(query){
    return wdAPI+'?'+new URLSearchParams({action:'wbsearchentities',search:query,language:'en',type:'item',limit:'50',format:'json',origin:'*'});
  }
  const mediaDescription=d=>/film|movie|television|tv series|mini.?series|drama series|anime series|documentary|motion picture|feature/i.test(d||'');
  const claims=(entity,property)=>(entity?.claims?.[property]||[]).filter(x=>x.rank!=='deprecated').map(x=>x.mainsnak?.datavalue?.value).filter(Boolean);
  const itemIds=(entity,property,n=5)=>claims(entity,property).map(x=>x.id).filter(x=>/^Q\d+$/.test(x)).slice(0,n);
  const dateYear=v=>{const m=String(v?.time||'').match(/^\+?(\d{4})-/);return m?Number(m[1]):null;};
  function yearFrom(entity,description){
    return claims(entity,'P577').map(dateYear).find(y=>y>=1880&&y<=2100)
       || claims(entity,'P580').map(dateYear).find(y=>y>=1880&&y<=2100)
       || Number((String(description||'').match(/\b(18|19|20)\d{2}\b/)||[])[0])||null;
  }
  function entityAsResult(id,e){return {id,label:e?.labels?.en?.value||id,description:e?.descriptions?.en?.value||'',entity:e||null};}
  function rank(candidate,query){
    const d=candidate.description||'',label=candidate.label||'',looks=mediaDescription(d);
    const impliedYear=Number((d.match(/\b(18|19|20)\d{2}\b/)||[])[0])||yearFrom(candidate.entity,d);
    let score=(looks?30:-20)+(label.toLowerCase()===query.term.toLowerCase()?25:0);
    if(query.year)score+=impliedYear===query.year?150:impliedYear?-35:0;
    if(candidate.fromExactWikipedia)score+=200;
    if(/\b(film|movie)\b/i.test(d))score+=10;
    return score;
  }
  function present(candidates,query){
    const unique=new Map();
    for(const c of candidates){
      if(!/^Q\d+$/.test(c.id||''))continue;
      if(!mediaDescription(c.description) && !c.fromExactWikipedia && !itemIds(c.entity,'P31',8).some(id=>['Q11424','Q5398426','Q1259759','Q506240'].includes(id)))continue;
      if(!unique.has(c.id)||rank(c,query)>rank(unique.get(c.id),query))unique.set(c.id,c);
    }
    return [...unique.values()].sort((a,b)=>rank(b,query)-rank(a,query)).slice(0,24);
  }
  function addResult(item){
    const button=document.createElement('button');button.type='button';button.className='titleImportResult';
    const title=document.createElement('strong');title.textContent=item.label||item.id;
    const detail=document.createElement('small');detail.textContent=(item.description||'Film / TV entry — inspect before adding')+' · Wikidata '+item.id;
    button.append(title,detail);
    button.addEventListener('click',()=>void inspect(item));
    results.append(button);
  }
  async function findTitles(){
    const ticket=++requestId;
    const query=parseQuery(search.value);
    clearTimeout(searchDelay);selection=null;form.hidden=true;results.replaceChildren();
    if(!query.qid&&query.term.length<2){notify('Enter at least two letters, a title with year, or a Wikidata link.');return;}
    notify('Searching worldwide film and TV records…');
    const found=[];const failures=[];
    const jobs=[];
    if(query.qid){
      jobs.push(getJSON(lookupURL(query.qid)).then(d=>{
        const e=d.entities?.[query.qid];if(e&&!e.missing)found.push(entityAsResult(query.qid,e));
      }));
    }else{
      // Two complementary searches: broad label search and year-specific Wikipedia resolution.
      // A short common title like "Hope" otherwise buries the 2026 film after generic entities.
      jobs.push(getJSON(wdSearchURL(query.term)).then(d=>{
        for(const hit of d.search||[])found.push({id:hit.id,label:hit.label||'',description:hit.description||''});
      }));
      if(query.year){
        const choices=[`${query.term} (${query.year} film)`,`${query.term} (${query.year} TV series)`,`${query.term} (${query.year} television series)`];
        for(const title of choices){jobs.push(getJSON(exactWikipediaURL(title)).then(d=>{
          for(const [id,e] of Object.entries(d.entities||{}))if(e&&!e.missing)found.push({...entityAsResult(id,e),fromExactWikipedia:true});
        }));}
      }
      const wikipediaQuery=query.term+' '+(query.year||'')+' film';
      jobs.push(getJSON(wikiSearchURL(wikipediaQuery)).then(d=>{
        const wikidataIds=[...new Set(Object.values(d.query?.pages||{}).map(x=>x.pageprops?.wikibase_item).filter(x=>/^Q\d+$/.test(x||'')))].slice(0,12);
        if(!wikidataIds.length)return;
        return getJSON(lookupURL(wikidataIds)).then(info=>{for(const [id,e] of Object.entries(info.entities||{}))if(e&&!e.missing)found.push(entityAsResult(id,e));});
      }));
    }
    const settled=await Promise.allSettled(jobs);
    for(const x of settled)if(x.status==='rejected')failures.push(x.reason?.message||String(x.reason));
    if(ticket!==requestId||!dialog.open)return;
    const matches=present(found,query);
    for(const x of matches)addResult(x);
    if(matches.length)notify(`Found ${matches.length} possible matches outside your Foreign Picks library. Select the correct production.`);
    else if(failures.length===jobs.length)notify('External search is temporarily unavailable. Try a title with release year, or paste its Wikidata Q-ID / URL.',true);
    else notify('No matching film or series found. Try including its year, original-language name, or Wikidata URL.');
  }
  const translated=(entities,id)=>entities?.[id]?.labels?.en?.value||'';
  function namesOf(e,prop,n,extra){return itemIds(e,prop,n).map(id=>translated(extra,id)).filter(Boolean).join(', ');}
  async function inspect(item){
    const ticket=++requestId;selection=null;form.hidden=true;results.replaceChildren();notify(`Loading ${item.label} metadata…`);
    try{
      const d=item.entity?{entities:{[item.id]:item.entity}}:await getJSON(lookupURL(item.id));
      const e=d.entities?.[item.id];if(!e||e.missing)throw Error('No metadata returned for this production.');
      const classIds=itemIds(e,'P31',12),desc=e.descriptions?.en?.value||item.description||'';
      if(!classIds.some(id=>['Q11424','Q5398426','Q1259759','Q506240'].includes(id))&&!mediaDescription(desc))
        throw Error('This entry does not appear to be a movie or TV series.');
      const ids=[...new Set(['P495','P364','P57','P170','P161','P136'].flatMap(prop=>itemIds(e,prop,prop==='P161'?7:5)))];
      let extra={};
      if(ids.length){
        try{extra=(await getJSON(lookupURL(ids))).entities||{};}catch(_){/* Metadata preview still useful without translated secondary labels. */}
      }
      if(ticket!==requestId||!dialog.open)return;
      const television=classIds.includes('Q5398426')||/\b(television|tv series|anime series)\b/i.test(desc);
      const limited=classIds.includes('Q1259759')||/mini.?series|limited series/i.test(desc);
      const runtime=claims(e,'P2047').map(x=>Number(x?.amount)).find(n=>n>0&&n<=3000);
      const original=claims(e,'P1476').map(x=>x?.text).find(Boolean)||'';
      const metadata={
        Title:e.labels?.en?.value||item.label||'', Year:String(yearFrom(e,desc)||''),Type:limited?'Miniseries':television?'TV Series':'Film',
        Country:namesOf(e,'P495',3,extra),Language:namesOf(e,'P364',3,extra),Original:original,
        Director:namesOf(e,'P57',3,extra)||namesOf(e,'P170',3,extra),Cast:namesOf(e,'P161',6,extra),
        Runtime:runtime?`${runtime} min`:'',Genres:namesOf(e,'P136',6,extra),Description:desc
      };
      for(const key of inputIds)$('titleImport'+key).value=metadata[key]||'';
      selection={id:item.id};sourceLink.href=`https://www.wikidata.org/wiki/${item.id}`;
      sourceLink.textContent=`Wikidata · ${item.id}`;
      form.hidden=false;submit.disabled=false;form.scrollIntoView({behavior:'smooth',block:'nearest'});
      notify('Details found. Check the year, director and any blank fields, then add. Reviews and taste scores are not invented.');
    }catch(err){if(ticket===requestId)notify(`Could not load this title: ${String(err?.message||err)}`,true);}
  }
  function open(){
    results.replaceChildren();search.value='';selection=null;form.hidden=true;
    notify('Search any film or series, including titles not already in Foreign Picks. Example: Hope 2026.');
    if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');
    search.focus();
  }
  $('openTitleImport').addEventListener('click',open);
  $('openTitleImport').disabled=false;
  $('openTitleImport').title='Search outside Foreign Picks and autofill sourced metadata';
  $('titleImportClose').addEventListener('click',()=>{requestId++;dialog.close();});
  search.addEventListener('input',()=>{
    clearTimeout(searchDelay);const term=search.value.trim();requestId++;results.replaceChildren();form.hidden=true;selection=null;
    if(term.length<2){notify('Enter at least two letters, or a Wikidata Q-ID / URL.');return;}
    notify('Ready to search…');searchDelay=setTimeout(findTitles,440);
  });
  if(searchBtn)searchBtn.addEventListener('click',findTitles);
  search.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();void findTitles();}});
  form.addEventListener('submit',async event=>{
    event.preventDefault();if(!selection||busy)return;
    busy=true;submit.disabled=true;notify('Saving this film to your Not Watched Yet list…');
    try{
      const year=value('Year');
      if(year&&!/^\d{4}$/.test(year))throw Error('Release year must be four digits.');
      const payload={p_entity_id:selection.id,p_title:value('Title'),p_year:year?Number(year):null,p_media_type:value('Type'),
        p_country:value('Country'),p_language:value('Language'),p_original_title:value('Original'),p_creator:value('Director'),
        p_cast:value('Cast'),p_runtime:value('Runtime'),p_genres:value('Genres'),p_description:value('Description')};
      const {data,error}=await client.rpc('fp_add_wikidata_title',payload);
      if(error)throw Error(error.message||'Supabase rejected the title.');
      if(!data)throw Error('Save did not return a confirmed title ID.');
      notify('Title added. Checking research metadata…');
      try{const enrichment=await client.functions.invoke('fp-research-enrich',{body:{ids:[typeof data==='string'?data:data.id||data.title_id]}});if(enrichment.error||enrichment.data?.error)console.warn('Import enrichment deferred',enrichment.error||enrichment.data.error);}catch(err){console.warn('Import enrichment deferred',err);}
      notify('Title saved. Refreshing Foreign Picks…');
      dialog.close();window.FPCloud?.reload?.();
    }catch(err){notify('Could not save this title: '+String(err?.message||err),true);}
    finally{busy=false;submit.disabled=false;}
  });
}