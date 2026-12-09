/* Foreign Picks v1.7 — authenticated Supabase data adapter.
   ONLY the project's public/publishable key is embedded. Never embed a service role key. */
const PROJECT_URL = 'https://hefvtvzobcersixrootr.supabase.co';
const PUBLISHABLE_KEY = 'sb_publishable_XgZVnEGEoGiluySAtXIUBQ_LhIQd3UJ';
const SDK_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.0/+esm';
const $ = id => document.getElementById(id);
const form = $('loginForm'), msg = $('gateMessage'), googleButton = $('googleLogin'), googleHelp = $('googleHelp');
const notify = (value, error=false) => { $('syncStatus').textContent = value; $('syncStatus').classList.toggle('errorText', error); $('cloudRetry').hidden = !error; };
const showGate = value => { $('loginGate').hidden = !value; $('fpApp').hidden = value; };
let supabase, user, started = false, pending = null, busy = false, saveTimer = null, saved = new Map(), knownEvents = new Set();
let serverTitleIds = new Set();
let cloudAvailable = false;
function upsertState(r) {
  return {user_id:user.id,title_id:r.id,watch_state:r.status==='Watched'?'watched':r.status==='Skipped'?'skipped':'not_watched',
    personal_rating:r.userRating==null?null:Number(r.userRating),watched_on:r.status==='Watched'?(r.watchDate||null):null,
    thoughts:String(r.thoughts||'').slice(0,4000),liked_features:Array.isArray(r.likedFeatures)?r.likedFeatures:[],
    disliked_features:Array.isArray(r.dislikedFeatures)?r.dislikedFeatures:[],
    updated_at:r.userFeedbackUpdated||new Date().toISOString()};
}
const fingerprint = r=>JSON.stringify([r.watch_state,r.personal_rating,r.watched_on,r.thoughts,r.liked_features,r.disliked_features]);
const noFeedback = r=>r.watch_state==='not_watched'&&r.personal_rating===null&&!r.watched_on&&!r.thoughts&&!r.liked_features.length&&!r.disliked_features.length;
const chunk = (array,size=100)=>Array.from({length:Math.ceil(array.length/size)},(_,i)=>array.slice(i*size,(i+1)*size));
const requireData = (r,label) => {if(r.error)throw Error(`${label}: ${r.error.message}`);return r.data||[]};

// Ordered, paginated snapshots detect updates even when counts and created_at do not change.
async function readAll(client,table,key='id'){
 const rows=[];const size=500;
 for(let start=0;;start+=size){
  const page=requireData(await client.from(table).select('*').order(key,{ascending:true}).range(start,start+size-1),table);
  rows.push(...page);if(page.length<size)return rows;
 }
}
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
const researchSignature=snapshot=>JSON.stringify(canonical([snapshot.titles,snapshot.reviews,snapshot.footprints,snapshot.enrichment]));
async function readResearch(){
 const [titles,reviews,footprints,enrichment]=await Promise.all([
  readAll(supabase,'fp_titles'),readAll(supabase,'fp_review_scores'),readAll(supabase,'fp_popularity_signals'),readAll(supabase,'fp_title_enrichment','title_id')
 ]);
 if(!titles.length)throw Error('No accessible research catalog');
 return {titles,reviews,footprints,enrichment};
}
function runSummary(rows){
 const latest=rows[0],synced=rows.find(r=>r.research_status==='synced'&&r.highlights?.readback_verified===true&&r.highlights?.mode==='nightly'&&['inserted','updated','skipped'].every(k=>Number.isInteger(r.highlights?.[k])&&r.highlights[k]>=0)&&typeof r.external_run_id==='string'&&r.external_run_id.trim()&&Number.isFinite(Date.parse(r.run_at)));
 let text=synced?'Last verified nightly sync '+new Date(synced.run_at).toLocaleString()+' · '+synced.highlights.inserted+' new discoveries':'No verified nightly sync recorded';
 if(latest&&latest!==synced)text+=' · Latest '+(latest.highlights?.mode==='manual'?'manual research pass':'recorded run')+': '+(latest.research_status||'unknown');
 return text;
}
async function readRunSummary(){
 const latest=await supabase.from('fp_research_runs').select('external_run_id,run_at,research_status,highlights').order('run_at',{ascending:false}).limit(1);
 const success=await supabase.from('fp_research_runs').select('external_run_id,run_at,research_status,highlights').eq('research_status','synced').contains('highlights',{readback_verified:true,mode:'nightly'}).order('run_at',{ascending:false}).limit(100);
 const first=requireData(latest,'Latest research run'),last=requireData(success,'Verified research run');
 return runSummary([...first,...last.filter(r=>r.external_run_id!==first[0]?.external_run_id)]);
}

function assembleResearch(snapshot,entries=[]){
 const {titles,reviews,footprints}=snapshot;
  const reviewsByTitle=new Map(), footprintByTitle=new Map(), userByTitle=new Map(entries.map(x=>[x.title_id,x]));
  for(const a of reviews){let v=reviewsByTitle.get(a.title_id)||[];v.push({name:/^Rotten Tomatoes$/i.test(a.platform)?'Rotten Tomatoes '+a.metric:a.platform,value:a.display_value,url:a.source_url||'',via:a.source_method||'',note:[a.review_count,a.source_notes].filter(Boolean).join(' · '),verified_at:a.checked_on||''});reviewsByTitle.set(a.title_id,v)}
  for(const e of footprints.slice().sort((a,b)=>String(b.created_at||'').localeCompare(String(a.created_at||'')))){const v=footprintByTitle.get(e.title_id)||{};if(!v[e.signal_type])v[e.signal_type]=e;footprintByTitle.set(e.title_id,v)}
  const data=titles.slice().sort((a,b)=>(b.editorial_fit??-1)-(a.editorial_fit??-1)||a.id.localeCompare(b.id)).map(t=>{
    const r=Object.assign({},t.catalog_data||{}, {id:t.id,title:t.title,year:t.release_year,country:t.country||'',language:t.language||'',type:t.media_type||'Film',
      psych:t.psych_score==null?null:Number(t.psych_score),twist:t.mindbend_score==null?null:Number(t.mindbend_score),dark:t.darkness_score==null?null:Number(t.darkness_score),
      score:t.editorial_fit==null?null:Number(t.editorial_fit),origin:t.provenance,verified:t.verified_on||t.catalog_data?.verified||''});
    r.status=t.legacy_status==='To Watch'?'To Watch':(r.status||t.legacy_status||'New');
    r.userRating=null;r.watchDate=null;r.thoughts='';r.likedFeatures=[];r.dislikedFeatures=[];r.userFeedbackUpdated=null;
    const u=userByTitle.get(t.id);
    if(u){r.status=u.watch_state==='watched'?'Watched':u.watch_state==='skipped'?'Skipped':'To Watch';r.userRating=u.personal_rating==null?null:Number(u.personal_rating);r.watchDate=u.watched_on||null;r.thoughts=u.thoughts||'';r.likedFeatures=u.liked_features||[];r.dislikedFeatures=u.disliked_features||[];r.userFeedbackUpdated=u.updated_at||null;}
    r.ratingsRich=reviewsByTitle.get(t.id)||[];
    const v=footprintByTitle.get(t.id)||{};
    if(v.reach)r.reachEvidence={status:v.reach.evidence_status,summary:v.reach.summary,url:v.reach.source_url,note:v.reach.methodology,period:v.reach.evidence_on||'',confidence:v.reach.confidence};
    if(v.social){r.social={...r.social,platforms:[v.social.platform],window:v.social.evidence_on, sources:v.social.source_url?[{url:v.social.source_url,label:v.social.summary||v.social.platform}]:[]};}
    return r;
  });

 return data;
}
async function readCatalog() {
  // A fresh server read is the source of truth for public research and for this user's own editable feedback.
  const [snapshot,entriesResult,cortexResult,evolutionResult] = await Promise.all([
    readResearch(),
    supabase.from('fp_user_entries').select('*').eq('user_id',user.id),
    supabase.from('fp_cortex_state').select('*').eq('user_id',user.id).maybeSingle(),
    supabase.from('fp_cortex_evolution').select('*').eq('user_id',user.id).order('created_at',{ascending:false}).limit(250)
  ]);
  const {titles}=snapshot;
  const entries = requireData(entriesResult,'Personal watchlist');
  if(cortexResult.error)throw Error('Bias Cortex: '+cortexResult.error.message);
  const events = requireData(evolutionResult,'Evolution log');
  if(!titles.length)throw Error('There are no accessible titles. Sign-in or RLS configuration may need attention.');
  serverTitleIds = new Set(titles.map(t=>t.id));
  const data=assembleResearch(snapshot,entries);
  saved=new Map(entries.map(r=>[r.title_id,fingerprint(r)]));
  const evolution=events.map(e=>{const base=e.feedback_snapshot;if(base&&typeof base==='object'&&base.time)return {...base,id:e.id};return {id:e.id,time:e.created_at,action:e.event_type,title:'Cortex',titleId:e.title_id,before:e.before_weights||{},after:e.after_weights||{},ratedSample:0,scoredSample:0,why:e.explanation||'',weightChanged:e.event_type==='weight_change'};}).reverse();
  knownEvents=new Set(events.map(x=>x.id));
  const baseline=JSON.parse($('seed').textContent);
  return {...baseline,version:'1.7',data,settings:{learningMode:cortexResult.data?.learning_mode||'adaptive'},evolutionLog:evolution,automated:false,cloudSync:true,researchSnapshot:snapshot};
}
const saveStatus = text => {notify(text,false); if($('storageNotice'))$('storageNotice').textContent=text;};
async function flush() {
  if(busy||!pending||!user)return;
  busy=true;clearTimeout(saveTimer);
  const current=pending;pending=null;
  try {
    const updates=[];
    for(const r of current.data||[]){if(!serverTitleIds.has(r.id))continue;const row=upsertState(r),fp=fingerprint(row);
      if(saved.get(r.id)!==fp && !(saved.get(r.id)===undefined&&noFeedback(row)))updates.push(row);}
    const newEvents=(current.evolutionLog||[]).filter(e=>e.id&&!knownEvents.has(e.id));
    if(updates.length){for(const batch of chunk(updates)){requireData(await supabase.from('fp_user_entries').upsert(batch,{onConflict:'user_id,title_id'}),'Save verdicts');for(const r of batch)saved.set(r.title_id,fingerprint(r))}}
    // The authoritative model is recomputed from persisted watched feedback.
    const state=window.FPApp?.getState?.()||current;
    const rated=(state.data||[]).filter(r=>r.status==='Watched'&&typeof r.userRating==='number'&&Number.isFinite(r.userRating));
    const scored=rated.filter(r=>[r.psych,r.twist,r.dark].every(x=>typeof x==='number'&&Number.isFinite(x)));
    const learn=state.settings?.learningMode==='baseline'?'baseline':'adaptive';
    const weights=window.FPApp?.getModel?.()?.weights || {psych:1/3,twist:1/3,dark:1/3};
    const policyState={user_id:user.id,learning_mode:learn,weights,rated_sample_size:rated.length,stage:scored.length<5?'foundation':scored.length<10?'tentative':scored.length<20?'gradual':'mature',updated_at:new Date().toISOString()};
    requireData(await supabase.from('fp_cortex_state').upsert(policyState,{onConflict:'user_id'}),'Save learning mode');
    if(newEvents.length){const rows=newEvents.map(e=>({id:e.id,user_id:user.id,title_id:serverTitleIds.has(e.titleId)?e.titleId:null,
      event_type:e.action?.includes('Restore')?'reset':e.action?.includes('Resume')?'resume':'feedback',
      before_weights:e.before||null,after_weights:e.after||null,feedback_snapshot:e,explanation:e.why||'',created_at:e.time||new Date().toISOString()}));
      requireData(await supabase.from('fp_cortex_evolution').upsert(rows,{onConflict:'id',ignoreDuplicates:true}),'Save evolution');
      rows.forEach(e=>knownEvents.add(e.id));
    }
    saveStatus('Synced to Supabase · '+new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}));
  }catch(err){
    // Keep local backup and retry on demand; never falsely say that a failed cloud save succeeded.
    pending=pending||current;notify('Cloud save failed: '+err.message,true);
    if($('storageNotice'))$('storageNotice').textContent='Cloud save failed; data also stored locally. Use Retry sync.';
  }finally{busy=false;if(pending&&$('cloudRetry').hidden)setTimeout(flush,300)}
}
function queueSave(state){
  if(!user)return;
  pending=JSON.parse(JSON.stringify(state));
  notify('Saving changes to Supabase…');
  clearTimeout(saveTimer);saveTimer=setTimeout(flush,450);
}
async function launch(session){
  if(started)return;
  started=true;user=session.user;showGate(false);notify('Loading your library…');
  try {
    const data=await readCatalog();
    const snapshot=data.researchSnapshot;delete data.researchSnapshot;
    let catalogSignature=researchSignature(snapshot);
    window.FPCloudBoot={catalog:data};
    window.FPCloud={queueSave,reload:async()=>{await flush();if(busy||pending){notify('Finish saving before refreshing.',true);return false;}location.reload();return true;},flush};
    // Make the Add Title dialog available before the larger dashboard modules load.
    try { const { mountTitleImport }=await import('./title_import.mjs?v=1704'); mountTitleImport(supabase); }
    catch(importError) { console.warn('Title search unavailable:',importError); const b=$('openTitleImport'); if(b){b.disabled=true;b.title=importError.message;} notify('Title search could not initialize: '+importError.message,true); }
    await import('./app.js?v=1706');
    for(const row of snapshot.enrichment)window.FPApp.applyEnrichment(row.title_id,row);
    window.FPApp.refreshEnrichment();
    const sessionUser=user.id;let enrichResearch=()=>{};
    try {const {mountAutoMetadata}=await import('./metadata.mjs?v=1704');enrichResearch=rows=>{void mountAutoMetadata(supabase,{rows,isCurrent:()=>user?.id===sessionUser}).catch(e=>console.warn('Metadata enrichment:',e));};enrichResearch(snapshot.enrichment);}catch(metaError){console.warn('Metadata enrichment unavailable:',metaError);}
    try { const { mountCollaboration }=await import('./collab.mjs?v=1705'); await mountCollaboration(supabase,user); }
    catch(collabError) { console.warn('Shared library could not initialize:',collabError); const b=$('openCollab'); if(b) {b.disabled=true;b.title='Collaboration currently unavailable: '+collabError.message;} }
    $('cloudLogout').onclick=async()=>{await flush();if(busy||pending){notify('Resolve pending changes before signing out.',true);return;}const {error}=await supabase.auth.signOut();if(error)notify('Sign-out failed: '+error.message,true);else location.reload()};
    $('cloudRefresh').onclick=async()=>{await flush();if(busy||pending){notify('Resolve pending cloud changes before refreshing.',true);return}location.reload()};
    $('cloudRetry').onclick=()=>flush();
    saveStatus('Connected to Supabase · '+data.data.length+' titles');
    // Bring the catalog up to date on focus; avoid interrupting an open verdict modal.
    let checking=false,failures=0,nextCheck=0;
    const stamp=document.createElement('span');stamp.id='catalogLastChecked';stamp.setAttribute('role','status');$('syncStatus').after(stamp);
    const safe=()=>user?.id===sessionUser&&!document.hidden&&!busy&&!pending&&!document.querySelector('dialog[open]')&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName);
    async function checkResearch(){
      if(checking||!safe()||Date.now()<nextCheck)return;
      checking=true;
      try{
        const fresh=await readResearch();
        if(!safe())return;
        const signature=researchSignature(fresh);
        if(signature!==catalogSignature){
          window.FPApp.replaceResearch(assembleResearch(fresh),fresh.enrichment);
          serverTitleIds=new Set(fresh.titles.map(t=>t.id));catalogSignature=signature;
        }
        enrichResearch(fresh.enrichment);
        stamp.textContent=' · Catalog checked '+new Date().toLocaleTimeString()+' · '+fresh.titles.length+' titles';
        try{const summary=await readRunSummary();if(user?.id===sessionUser)stamp.textContent+=' · '+summary;}catch(e){stamp.textContent+=' · Research-run status unavailable';console.warn(e);}
        failures=0;nextCheck=0;
      }catch(e){failures++;nextCheck=Date.now()+Math.min(300000,60000*2**Math.min(failures-1,3));stamp.textContent=' · Catalog check failed; retry scheduled';console.warn(e);}
      finally{checking=false;if(refreshPending&&safe())requestRefresh();}
    }
    // A verified ledger commit signals that all nightly research rows are ready.
    let refreshPending=false;
    function requestRefresh(){
      refreshPending=true;
      if(!safe()||checking)return;
      refreshPending=false;
      void checkResearch();
    }
    const channel=supabase.channel?.('nightly-research-commits')
      .on('postgres_changes',{event:'*',schema:'public',table:'fp_research_runs'},requestRefresh)
      .subscribe();
    document.addEventListener('close',()=>{if(refreshPending)setTimeout(requestRefresh,0);},true);
    document.addEventListener('focusout',()=>{if(refreshPending)setTimeout(requestRefresh,0);});
    window.addEventListener('focus',requestRefresh);
    window.addEventListener('pagehide',event=>{if(channel&&!event.persisted)supabase.removeChannel(channel);});
    void checkResearch();
    const pollTimer=setInterval(()=>{if(user?.id!==sessionUser){clearInterval(pollTimer);return;}void checkResearch();},60000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden&&user?.id===sessionUser)void checkResearch();});
  }catch(e){
    started=false;showGate(true);msg.textContent='Cloud read failed: '+e.message;msg.classList.add('errorText');
  }
}
async function initialize(){
  // Google OAuth does not send an email magic link and is not subject to the built-in SMTP rate limit.
  // A one-time Google Cloud + Supabase provider configuration is required; never put a Google client secret in this client.
  googleButton.addEventListener('click',async()=>{
    googleButton.disabled=true;
    msg.textContent='Connecting to Google…';msg.classList.remove('errorText');
    try{
      if(!supabase)throw new Error('Secure connection has not initialized.');
      if(location.protocol!=='https:'&&location.hostname!=='localhost')throw new Error('Open Foreign Picks on its secure HTTPS website to sign in with Google.');
      const redirectTo=location.origin+location.pathname;
      const {error}=await supabase.auth.signInWithOAuth({
        provider:'google',
        options:{redirectTo,queryParams:{prompt:'select_account'}}
      });
      if(error)throw error;
      msg.textContent='Redirecting to Google…';
    }catch(e){
      msg.textContent='Google sign-in could not start: '+String(e?.message||e)+'. If the provider is not enabled, complete the one-time Google Cloud and Supabase setup.';
      msg.classList.add('errorText');
    }finally{googleButton.disabled=false;}
  });
  form.addEventListener('submit',async e=>{
    e.preventDefault();const email=$('emailInput').value.trim();$('loginSubmit').disabled=true;msg.textContent='Requesting a one-time link…';msg.classList.remove('errorText');
    try{
      if (!supabase) throw new Error('Secure connection has not initialized. Open the deployed HTTPS website; a downloaded HTML preview cannot send email.');
      if (location.protocol==='file:') throw new Error('Email sign-in requires a deployed HTTPS website.');
      const redirect=location.origin+location.pathname;
      const {error}=await supabase.auth.signInWithOtp({email,options:{emailRedirectTo:redirect}});
      if(error)throw error;
      msg.textContent='Request accepted. If no email arrives, check Spam and verify that the address is on your Supabase organization team or configure custom SMTP. Default Supabase email cannot send to other addresses.';
    }catch(e){
      const detail=String(e?.message||e);
      msg.textContent=/email address not authorized/i.test(detail)
        ? 'Supabase blocked this address: built-in email delivery is limited to authorized organization team addresses. Configure custom SMTP to send to you and your friend.'
        : /rate limit|too many requests/i.test(detail)
          ? 'Supabase email rate limit reached. Check Supabase Auth rate limits before retrying.'
          : detail+' — Ensure the live HTTPS URL is included in Supabase Auth → URL Configuration.';
      msg.classList.add('errorText');
    }
    finally{$('loginSubmit').disabled=false}
  });
  if(location.protocol==='file:'){msg.textContent='Email login is unavailable from a downloaded file. Publish to GitHub Pages and configure the Supabase Auth redirect URL first.';msg.classList.add('errorText');$('loginSubmit').disabled=true;return;}
  try{
    const {createClient}=await import(SDK_URL);
    supabase=createClient(PROJECT_URL,PUBLISHABLE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
    cloudAvailable=true;
    // Public Auth settings reveal whether the Google provider is configured, not any credentials.
    void (async()=>{try{
      const response=await fetch(PROJECT_URL+'/auth/v1/settings',{headers:{apikey:PUBLISHABLE_KEY}});
      if(response.ok){
        const settings=await response.json();
        if(settings?.external?.google===false){
          googleButton.disabled=true;
          googleHelp.hidden=false;
          googleHelp.textContent='Google sign-in is awaiting setup in Supabase → Authentication → Providers → Google. Email links still work after the hourly limit resets.';
        }
      }
    }catch(_){/* Settings lookup is advisory; leave the Google button usable. */}})();
    supabase.auth.onAuthStateChange((event,session)=>{
      if(event==='SIGNED_IN'&&session&&!started)setTimeout(()=>launch(session),0);
      if(event==='SIGNED_OUT'){user=null;showGate(true);msg.textContent='Signed out.';}
    });
    const {data:{session},error}=await supabase.auth.getSession();if(error)throw error;
    if(session){await launch(session)}else{showGate(true);msg.textContent='Choose Google or enter your email to sign in. Use the same email as your existing Foreign Picks account to keep your history.';}
  }catch(e){msg.textContent='Secure connection unavailable: '+e.message;msg.classList.add('errorText')}
}
initialize();
