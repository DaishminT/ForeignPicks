import { mountTogether } from './together.mjs';
/* Foreign Picks v1.5 — invitation-based collaboration.
   Only a publishable Supabase client is used. All authorization is enforced by Postgres RLS / checked RPCs.
   The owner's or member's private fp_user_entries and fp_cortex_* data are never queried for other users. */
export async function mountCollaboration(client, authUser) {
  const $ = id => document.getElementById(id);
  const state = { collections: [], invitations: [], members: [], items: [], verdicts: [], suggestions: [], selected: null, role: null, busy: false };
  const user = authUser;
  const catalog = () => window.FPApp?.getState?.()?.data || [];
  const asText = value => String(value == null ? '' : value);
  const html = value => asText(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const message = (t, isError=false) => { $('collabMessage').textContent=t; $('collabMessage').classList.toggle('errorText',isError); };
  const requireOk = (r,context) => { if(r?.error) throw Error(context+': '+r.error.message); return r?.data ?? []; };
  const enabled = () => state.role === 'owner' || state.role === 'editor';
  const me = () => state.members.find(m => m.user_id===user.id);
  const byId = new Map(catalog().map(r=>[r.id,r]));
  const titleOf = id => byId.get(id)?.title || id;
  const metaOf = id => { const t=byId.get(id);return t ? `${t.year||'?'} · ${t.country||'Origin unknown'} · ${t.type||'Film'}`:'Catalog entry'; };
  const labelOf = uid => {const m=state.members.find(x=>x.user_id===uid);return m?m.display_name:('Member '+String(uid||'').slice(0,6));};
  const button = (label,cls='secondary') => `<button type="button" class="collabBtn ${cls}">${html(label)}</button>`;
  async function act(task,success){if(state.busy)return;state.busy=true;message('Saving…');try{await task();message(success||'Saved.');await refresh();}catch(e){message(e.message,true)}finally{state.busy=false}}

  async function loadRoot(){
    const [c,i] = await Promise.all([client.from('fp_shared_collections').select('*').order('created_at',{ascending:false}),client.from('fp_shared_invitations').select('*').order('created_at',{ascending:false})]);
    state.collections=requireOk(c,'Collections');state.invitations=requireOk(i,'Invitations');
    if(!state.collections.some(c=>c.id===state.selected))state.selected=state.collections[0]?.id||null;
  }
  async function loadSelected(){
    if(!state.selected){state.members=[];state.items=[];state.verdicts=[];state.suggestions=[];state.role=null;return;}
    const id=state.selected;
    const [m,it,v,s]=await Promise.all([
      client.from('fp_shared_members').select('*').eq('collection_id',id),
      client.from('fp_shared_items').select('*').eq('collection_id',id).order('added_at',{ascending:false}),
      client.from('fp_shared_verdicts').select('*').eq('collection_id',id).order('shared_at',{ascending:false}),
      client.from('fp_shared_suggestions').select('*').eq('collection_id',id).order('created_at',{ascending:false})
    ]);
    state.members=requireOk(m,'Members');state.items=requireOk(it,'Queue');state.verdicts=requireOk(v,'Shared verdicts');state.suggestions=requireOk(s,'Suggestions');
    state.role=me()?.role||null;
  }
  async function refresh(){await loadRoot();await loadSelected();render();await window.FPTogether?.load({collectionId:state.selected,members:state.members,role:state.role,items:state.items})}
  const displayTime=t=>{try{return new Date(t).toLocaleDateString()}catch{return asText(t)}};

  function renderInvitations(){
    const el=$('collabInvites');el.replaceChildren();
    const invited=state.invitations.filter(x=>x.status==='pending'&&x.invited_email?.toLowerCase()===user.email?.toLowerCase()&&new Date(x.expires_at)>new Date());
    $('collabInvitesBox').classList.toggle('collabHide',invited.length===0);
    for(const i of invited){
      const card=document.createElement('div');card.className='collabItem';
      card.innerHTML=`<div><strong>Invitation to a shared collection</strong><div class="collabMeta">${html(i.role)} · expires ${html(displayTime(i.expires_at))}</div></div>`;
      const btn=document.createElement('button');btn.className='collabBtn';btn.textContent='Accept invitation';btn.onclick=()=>act(async()=>{const r=await client.rpc('fp_accept_invitation',{p_invitation_id:i.id});requireOk(r,'Accept invitation');state.selected=r.data},'Invitation accepted; you can now open the shared library.');card.append(btn);el.append(card);
    }
  }
  function renderCollections(){
    const select=$('collabChooser');select.replaceChildren();
    const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent=state.collections.length?'Choose a collection':'No shared collections yet';select.append(placeholder);
    state.collections.forEach(c=>{const o=document.createElement('option');o.value=c.id;o.textContent=c.name;select.append(o)});
    select.value=state.selected||'';
    $('collabActive').classList.toggle('collabHide',!state.selected);
  }
  function renderMembers(){
    const host=$('collabMembers');host.replaceChildren();
    const canManage=state.role==='owner';
    for(const m of state.members){
      const item=document.createElement('div');item.className='collabItem';
      const info=document.createElement('div');info.innerHTML=`<strong>${html(m.display_name)}</strong> <span class="collabPill">${html(m.role)}</span>${m.user_id===user.id?'<span class="collabMeta"> · You</span>':''}`;item.append(info);
      if(canManage&&m.role!=='owner'){
        const wrap=document.createElement('div');wrap.className='collabRow';
        const role=document.createElement('select');role.className='collabSelect';role.setAttribute('aria-label','Change '+m.display_name+' role');for(const kind of ['viewer','editor']){const o=document.createElement('option');o.value=kind;o.textContent=kind==='viewer'?'Viewer':'Editor';role.append(o)}role.value=m.role;
        role.onchange=()=>act(async()=>requireOk(await client.rpc('fp_change_member_role',{p_collection_id:state.selected,p_user_id:m.user_id,p_role:role.value}),'Change role'),'Role updated.');
        const rm=document.createElement('button');rm.type='button';rm.className='collabBtn danger';rm.textContent='Remove';rm.onclick=()=>{if(confirm('Remove '+m.display_name+' from this shared collection?'))act(async()=>requireOk(await client.rpc('fp_remove_member',{p_collection_id:state.selected,p_user_id:m.user_id}),'Remove collaborator'),'Member removed.');};wrap.append(role,rm);item.append(wrap);
      }
      host.append(item);
    }
    $('collabNickname').value=me()?.display_name||'';
    $('collabOwnerControls').classList.toggle('collabHide',!canManage);
    const pending=$('collabPending');pending.replaceChildren();
    state.invitations.filter(i=>i.collection_id===state.selected&&i.status==='pending').forEach(i=>{
      const item=document.createElement('div');item.className='collabItem';item.innerHTML=`<div><strong>${html(i.invited_email)}</strong><div class="collabMeta">${html(i.role)} · pending until ${html(displayTime(i.expires_at))}</div></div>`;
      const revoke=document.createElement('button');revoke.className='collabBtn danger';revoke.textContent='Revoke';revoke.onclick=()=>act(async()=>requireOk(await client.from('fp_shared_invitations').delete().eq('id',i.id),'Revoke invitation'),'Invitation revoked.');item.append(revoke);pending.append(item);
    });
  }
  function fillCatalogSelect(){
    const input=$('collabFind').value.trim().toLowerCase();const select=$('collabTitleSelect');const original=select.value;select.replaceChildren();
    const ids=new Set(state.items.map(x=>x.title_id));const matches=catalog().filter(r=>!ids.has(r.id)&&(!input||[r.title,r.country,r.year,r.type].join(' ').toLowerCase().includes(input))).slice(0,80);
    for(const r of matches){const o=document.createElement('option');o.value=r.id;o.textContent=`${r.title} (${r.year||'?'})`;select.append(o)}
    if(matches.some(x=>x.id===original))select.value=original;
    $('collabAddForm').classList.toggle('collabHide',!enabled());
  }
  function renderQueue(){
    fillCatalogSelect();const host=$('collabQueue');host.replaceChildren();
    if(!state.items.length){host.innerHTML='<p class="collabMuted">The watch queue is empty. Add one of the researched titles above.</p>';return;}
    for(const row of state.items){
      const r=byId.get(row.title_id);const item=document.createElement('div');item.className='collabItem';const main=document.createElement('div');
      main.innerHTML=`<strong>${html(titleOf(row.title_id))}</strong><div class="collabMeta">${html(metaOf(row.title_id))} · ${html(row.priority==='high'?'High priority':row.queue_status)}</div>`;
      item.append(main);const controls=document.createElement('div');controls.className='collabRow';
      if(enabled()){
        const status=document.createElement('select');status.className='collabSelect';status.setAttribute('aria-label','Queue status for '+titleOf(row.title_id));for(const s of ['queued','watching','archived']){const o=document.createElement('option');o.value=s;o.textContent=s;status.append(o)}status.value=row.queue_status;status.onchange=()=>act(async()=>requireOk(await client.from('fp_shared_items').update({queue_status:status.value,updated_at:new Date().toISOString()}).eq('collection_id',state.selected).eq('title_id',row.title_id),'Update queue'),'Queue status saved.');controls.append(status);
        const priority=document.createElement('button');priority.className='collabBtn secondary';priority.textContent=row.priority==='high'?'★ Priority':'☆ Prioritize';priority.onclick=()=>act(async()=>requireOk(await client.from('fp_shared_items').update({priority:row.priority==='high'?'normal':'high',updated_at:new Date().toISOString()}).eq('collection_id',state.selected).eq('title_id',row.title_id),'Change priority'),'Priority saved.');controls.append(priority);
        const remove=document.createElement('button');remove.className='collabBtn danger';remove.textContent='Remove';remove.onclick=()=>act(async()=>requireOk(await client.from('fp_shared_items').delete().eq('collection_id',state.selected).eq('title_id',row.title_id),'Remove title'),'Title removed from shared queue.');controls.append(remove);
      }
      const already=state.verdicts.some(v=>v.title_id===row.title_id&&v.user_id===user.id);
      const share=document.createElement('button');share.className='collabBtn secondary';share.textContent=already?'Update shared verdict':'Share my verdict';
      const allowed=r&&(r.status==='Watched')&&(r.userRating!=null||String(r.thoughts||'').trim());share.disabled=!allowed;share.title=allowed?'Share a copy of your saved private verdict with this collection':'Mark this title watched and save a personal rating or note first.';
      share.onclick=()=>{if(!confirm('Share your personal rating and written note for '+titleOf(row.title_id)+' with every member of this collection?'))return;act(async()=>requireOk(await client.from('fp_shared_verdicts').upsert({collection_id:state.selected,title_id:row.title_id,user_id:user.id,rating:r.userRating??null,thoughts:String(r.thoughts||'').slice(0,2500),shared_at:new Date().toISOString()},{onConflict:'collection_id,title_id,user_id'}),'Share verdict'),'You explicitly shared this verdict with collection members.');};controls.append(share);
      item.append(controls);host.append(item);
    }
  }
  function renderVerdicts(){
    const host=$('collabVerdicts');host.replaceChildren();
    if(!state.verdicts.length){host.innerHTML='<p class="collabMuted">Nothing shared yet. Your private ratings stay private by default.</p>';return;}
    for(const v of state.verdicts){const item=document.createElement('div');item.className='collabItem';const info=document.createElement('div');info.innerHTML=`<strong>${html(titleOf(v.title_id))}</strong><div class="collabMeta">${html(labelOf(v.user_id))} · ${v.rating==null?'No score':html(v.rating)+'/10'} · shared ${html(displayTime(v.shared_at))}</div><p>${html(v.thoughts||'No written thoughts shared.')}</p>`;item.append(info);
      if(v.user_id===user.id){const rm=document.createElement('button');rm.className='collabBtn danger';rm.textContent='Stop sharing';rm.onclick=()=>act(async()=>requireOk(await client.from('fp_shared_verdicts').delete().eq('collection_id',state.selected).eq('title_id',v.title_id).eq('user_id',user.id),'Unshare'),'Verdict removed from shared collection. Your private copy is untouched.');item.append(rm);}host.append(item);
    }
  }
  function renderGroupPicks(){
    const host=$('collabGroupPicks');host.replaceChildren();const ids=new Set(state.items.map(r=>r.title_id));
    const next=catalog().filter(x=>!ids.has(x.id)&&Number.isFinite(Number(x.score))&&x.score!=null).sort((a,b)=>Number(b.score)-Number(a.score)).slice(0,4);
    if(!next.length){host.innerHTML='<p class="collabMuted">No other verified candidate available.</p>';return;}
    for(const item of next){const r=document.createElement('div');r.className='collabItem';r.innerHTML=`<div><strong>${html(item.title)}</strong><div class="collabMeta">${html(item.year)} · editorial fit ${html(item.score)}/100 · not yet group-personalized</div></div>`;host.append(r)}
  }
  function renderSuggestions(){
    const host=$('collabSuggestions');host.replaceChildren();$('collabSuggestForm').classList.toggle('collabHide',!enabled());
    if(!state.suggestions.length){host.innerHTML='<p class="collabMuted">No external suggestions yet.</p>';return;}
    for(const s of state.suggestions){const item=document.createElement('div');item.className='collabItem';item.innerHTML=`<div><strong>${html(s.title)}${s.release_year?' ('+html(s.release_year)+')':''}</strong><div class="collabMeta">${html(s.media_type)} · suggested by ${html(labelOf(s.suggested_by))}</div><p>${html(s.reason)}</p></div>`;if(s.suggested_by===user.id||state.role==='owner'){const rm=document.createElement('button');rm.className='collabBtn danger';rm.textContent='Remove';rm.onclick=()=>act(async()=>requireOk(await client.from('fp_shared_suggestions').delete().eq('id',s.id),'Remove suggestion'),'Suggestion removed.');item.append(rm)}host.append(item)}
  }
  function render(){renderInvitations();renderCollections();if(!state.selected)return;renderMembers();renderQueue();renderVerdicts();renderGroupPicks();renderSuggestions()}

  $('openCollab').onclick=async()=>{$('collabDialog').showModal();message('Loading shared collections…');try{await refresh();message('Your private ratings are visible only to you unless explicitly shared.')}catch(e){message(e.message,true)}};
  $('collabClose').onclick=()=>$('collabDialog').close();
  $('collabRefresh').onclick=()=>act(async()=>{},'Shared library refreshed.');
  $('collabChooser').onchange=async e=>{state.selected=e.target.value||null;message('Opening collection…');try{await loadSelected();render();await window.FPTogether?.load({collectionId:state.selected,members:state.members,role:state.role,items:state.items});message('Shared collection loaded.')}catch(err){message(err.message,true)}};
  $('copyShareLink').onclick=async()=>{const url=location.origin+location.pathname;try{await navigator.clipboard.writeText(url);message('Website link copied. Your friend still needs an email invitation and sign-in.')}catch{prompt('Copy the site URL, then invite your friend by email:',url)}};
  $('collabCreateForm').onsubmit=e=>{e.preventDefault();const name=$('collabCreateName').value.trim();if(!name)return;act(async()=>{const r=await client.from('fp_shared_collections').insert({name,owner_user_id:user.id}).select('id').single();const data=requireOk(r,'Create collection');state.selected=data.id;},'Collection created; you are its Owner.');};
  $('collabInviteForm').onsubmit=e=>{e.preventDefault();const invited_email=$('collabEmail').value.trim().toLowerCase();const role=$('collabInviteRole').value;act(async()=>{requireOk(await client.from('fp_shared_invitations').insert({collection_id:state.selected,invited_email,role,invited_by:user.id}),'Create invitation');$('collabEmail').value='';},'Invitation saved. Send the website link to your friend; they must sign in with that email.');};
  $('collabNameForm').onsubmit=e=>{e.preventDefault();act(async()=>requireOk(await client.rpc('fp_set_member_name',{p_collection_id:state.selected,p_name:$('collabNickname').value.trim()}),'Set display name'),'Display name updated.');};
  $('collabFind').oninput=()=>fillCatalogSelect();
  $('collabAddForm').onsubmit=e=>{e.preventDefault();const title_id=$('collabTitleSelect').value;if(!title_id)return;act(async()=>requireOk(await client.from('fp_shared_items').insert({collection_id:state.selected,title_id,added_by:user.id}),'Add to queue'),'Title added to shared queue.');};
  $('collabSuggestForm').onsubmit=e=>{e.preventDefault();const title=$('collabSuggestionTitle').value.trim(),v=$('collabSuggestionYear').value.trim();const media_type=$('collabSuggestionType').value,reason=$('collabSuggestionReason').value.trim();if(!title)return;act(async()=>{requireOk(await client.from('fp_shared_suggestions').insert({collection_id:state.selected,suggested_by:user.id,title,release_year:v?Number(v):null,media_type,reason}),'Submit suggestion');$('collabSuggestionTitle').value='';$('collabSuggestionYear').value='';$('collabSuggestionReason').value='';},'Suggestion queued for research; it is not yet a verified catalog title.');};
  window.FPTogether=await mountTogether(client,user);
  window.FPCollab = {refresh,getState:()=>state};
}
