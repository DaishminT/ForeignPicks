/* Foreign Picks v1.6.2 — human-confirmed Wikidata title search and import.
   Sourced metadata only. NEVER fabricate reviews, ratings, streaming rights or taste scores.
   All writes go through the authenticated, rate-limited Supabase RPC. */
export function mountTitleImport(client) {
  const $ = id => document.getElementById(id);
  const dialog = $('titleImportDialog');
  const search = $('titleImportSearch');
  const results = $('titleImportResults');
  const form = $('titleImportForm');
  const status = $('titleImportStatus');
  const submit = $('titleImportSubmit');
  const link = $('titleImportSource');
  const inputIds = ['Title','Year','Type','Country','Language','Original','Director','Cast','Runtime','Genres','Description'];
  let searchTicket = 0, timer = 0, selected = null;
  const api = 'https://www.wikidata.org/w/api.php';
  const text = (msg,failed=false) => {status.textContent=msg;status.classList.toggle('errorText',failed);};
  const value = id => $('titleImport'+id).value.trim();
  const entityParam = (id) => {
    const p = new URLSearchParams({action:'wbgetentities',ids:id,props:'labels|descriptions|claims',languages:'en',format:'json',origin:'*'});
    return api+'?'+p;
  };
  async function request(url){
    const r=await fetch(url,{mode:'cors',credentials:'omit',headers:{Accept:'application/json'}});
    if(!r.ok)throw Error('Wikidata search unavailable (HTTP '+r.status+'). Try again later.');
    const json=await r.json();if(json.error)throw Error(json.error.info||'Wikidata lookup unavailable.');return json;
  }
  const claims = (e,property) => (e?.claims?.[property]||[]).filter(c=>c.rank!=='deprecated').map(x=>x.mainsnak?.datavalue?.value).filter(Boolean);
  const itemIds = (e,prop,n=3)=>claims(e,prop).map(v=>v.id).filter(v=>/^Q\d+$/.test(v)).slice(0,n);
  const dateYear = v => {const s=String(v?.time||'');const m=s.match(/^\+?(\d{4})-/);const n=m?Number(m[1]):null;return n>=1880&&n<=2100?n:null;};
  const looksLikeMedia = item=>/\b(film|movie|television|tv series|mini.?series|drama|anime series|documentary|screenplay|feature film)\b/i.test(item.description||'');
  const option = item => {
    const row=document.createElement('button');row.type='button';row.className='titleImportResult';
    const strong=document.createElement('strong');strong.textContent=item.label||item.id;
    const small=document.createElement('small');small.textContent=(item.description||'Film or series — details to verify')+' · '+item.id;
    row.append(strong,small);row.addEventListener('click',()=>void choose(item));return row;
  };
  async function searchTitles(q,ticket){
    try{
      const params=new URLSearchParams({action:'wbsearchentities',search:q,language:'en',type:'item',limit:'18',format:'json',origin:'*'});
      const data=await request(api+'?'+params);if(ticket!==searchTicket)return;
      results.replaceChildren();
      const matches=(data.search||[]).filter(looksLikeMedia).slice(0,9);
      if(!matches.length){text('No film or TV matches found. Try the original title or include the release year.');return;}
      matches.forEach(item=>results.append(option(item)));
      text('Choose the matching film or series to preview its metadata.');
    }catch(err){if(ticket===searchTicket)text(String(err?.message||err),true);}
  }
  const label = (entities,qid) => entities?.[qid]?.labels?.en?.value || qid;
  const getItems = (e,prop,n,entities) => itemIds(e,prop,n).map(id=>label(entities,id)).filter(Boolean).join(', ');
  async function choose(item){
    const ticket=++searchTicket;selected=null;form.hidden=true;results.replaceChildren();
    text('Retrieving sourced metadata for '+item.label+'…');
    try{
      const data=await request(entityParam(item.id));if(ticket!==searchTicket)return;
      const e=data.entities?.[item.id];if(!e||e.missing)throw Error('This title has no metadata available.');
      const ids=new Set([...itemIds(e,'P31',8),...itemIds(e,'P495',2),...itemIds(e,'P364',2),...itemIds(e,'P57',3),...itemIds(e,'P170',3),...itemIds(e,'P161',4),...itemIds(e,'P136',5)]);
      let lookup={};
      if(ids.size){const extra=await request(entityParam([...ids].join('|')));lookup=extra.entities||{};}
      if(ticket!==searchTicket)return;
      const classes=itemIds(e,'P31',8),desc=e.descriptions?.en?.value||item.description||'';
      if(!classes.includes('Q11424')&&!classes.includes('Q5398426')&&!classes.includes('Q1259759')&&!classes.includes('Q506240')&&!looksLikeMedia(item)){
        throw Error('This result is not identified as a film or television series. Search for the correct production.');
      }
      const television=classes.includes('Q5398426')||/\b(television|tv series|anime series)\b/i.test(desc);
      const limited=classes.includes('Q1259759')||/mini.?series|limited series/i.test(desc);
      const year=claims(e,'P577').map(dateYear).find(Boolean)||claims(e,'P580').map(dateYear).find(Boolean)||Number((desc.match(/\b(18|19|20)\d{2}\b/)||[])[0])||'';
      const original=claims(e,'P1476').map(v=>v.text).find(Boolean)||'';
      const runtime=claims(e,'P2047').map(v=>Number(v.amount)).find(n=>Number.isFinite(n)&&n>0&&n<=1000);
      const metadata={
        Title:e.labels?.en?.value||item.label||'',Year:String(year||''),Type:limited?'Miniseries':television?'TV Series':'Film',
        Country:getItems(e,'P495',2,lookup),Language:getItems(e,'P364',2,lookup),Original:original,
        Director:getItems(e,'P57',3,lookup)||getItems(e,'P170',3,lookup),
        Cast:getItems(e,'P161',4,lookup),Runtime:runtime?runtime+' min':'',Genres:getItems(e,'P136',5,lookup),Description:desc
      };
      selected={id:item.id};for(const key of inputIds)$('titleImport'+key).value=metadata[key]||'';
      link.href='https://www.wikidata.org/wiki/'+item.id;link.textContent='Wikidata · '+item.id;
      form.hidden=false;submit.disabled=false;
      text('Metadata loaded. Review or correct the fields before adding. Ratings and fit scores will remain unresearched.');
    }catch(err){if(ticket===searchTicket)text(String(err?.message||err),true);}
  }
  search.addEventListener('input',()=>{
    clearTimeout(timer);const q=search.value.trim();const ticket=++searchTicket;
    selected=null;form.hidden=true;results.replaceChildren();
    if(q.length<3){text('Type at least three characters to search films, TV and miniseries.');return;}
    text('Searching title database…');timer=setTimeout(()=>void searchTitles(q,ticket),480);
  });
  form.addEventListener('submit',async event=>{
    event.preventDefault();if(!selected)return;
    submit.disabled=true;text('Saving to your Foreign Picks collection…');
    try{
      const year=value('Year');if(year&&!/^\d{4}$/.test(year))throw Error('Release year must have four digits.');
      const payload={p_entity_id:selected.id,p_title:value('Title'),p_year:year?Number(year):null,p_media_type:value('Type'),
        p_country:value('Country'),p_language:value('Language'),p_original_title:value('Original'),p_creator:value('Director'),
        p_cast:value('Cast'),p_runtime:value('Runtime'),p_genres:value('Genres'),p_description:value('Description')};
      const {data,error}=await client.rpc('fp_add_wikidata_title',payload);
      if(error)throw Error(error.message);
      if(!data)throw Error('The database did not confirm the import.');
      text('Added to Not Watched Yet. Refreshing your collection…');
      dialog.close();window.FPCloud?.reload?.();
    }catch(err){submit.disabled=false;text('Could not add title: '+String(err?.message||err),true);}
  });
  $('openTitleImport').addEventListener('click',()=>{search.value='';selected=null;form.hidden=true;results.replaceChildren();text('Search a film or series by name, then select the exact result.');dialog.showModal();search.focus();});
  $('titleImportClose').addEventListener('click',()=>dialog.close());
}