/* Foreign Picks v1.6 — voluntary two-person cinema sessions and consented Cortex comparison.
   All data authorization comes from Supabase RLS; never place a service key in this module. */
export async function mountTogether(client, user) {
  const $=id=>document.getElementById(id);
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  const valid=n=>typeof n==='number'&&Number.isFinite(n);
  const asNumber=n=>n===null||n===undefined?null:Number(n);
  const validRating=r=>valid(asNumber(r))&&asNumber(r)>=0&&asNumber(r)<=10;
  const req=(result,name)=>{if(result?.error)throw Error(`${name}: ${result.error.message}`);return result?.data??[]};
  const model=()=>window.FPApp?.getModel?.()||null;
  const catalog=()=>window.FPApp?.getState?.()?.data||[];
  const titles=()=>new Map(catalog().map(t=>[t.id,t]));
  const state={collectionId:null,members:[],role:null,items:[],sessions:[],feedback:[],cortices:[],busy:false};
  const memberName=id=>state.members.find(m=>m.user_id===id)?.display_name||(id===user.id?'You':'Member');
  const selectedPeople=()=>{
    const own=state.members.find(m=>m.user_id===user.id);
    const other=state.members.find(m=>m.user_id!==user.id);
    return [own,other].filter(Boolean);
  };
  const status=(msg,error=false)=>{$('togetherMessage').textContent=msg;$('togetherMessage').classList.toggle('errorText',error)};
  const canManage=()=>['owner','editor'].includes(state.role);
  const ownShare=()=>state.cortices.find(c=>c.user_id===user.id);
  const visibleShare=id=>state.cortices.find(c=>c.user_id===id&&c.is_shared);
  const pweights=id=>{
    if(id===user.id)return model()?.weights||{psych:.4,twist:.35,dark:.25};
    return visibleShare(id)?.weights||null;
  };
  const pairs=()=>{
    const people=selectedPeople();if(people.length<2)return[];
    return state.sessions.flatMap(s=>{
      const a=state.feedback.find(f=>f.session_id===s.id&&f.user_id===people[0].user_id&&f.share_with_group&&f.watched_confirmed&&validRating(f.personal_rating));
      const b=state.feedback.find(f=>f.session_id===s.id&&f.user_id===people[1].user_id&&f.share_with_group&&f.watched_confirmed&&validRating(f.personal_rating));
      return a&&b?[{session:s,a:Number(a.personal_rating),b:Number(b.personal_rating)}]:[];
    });
  };
  const scoreFor=(t,weights)=>{
    if(!weights||![t.psych,t.twist,t.dark].every(valid))return null;
    return clamp(10*(t.psych*Number(weights.psych)+t.twist*Number(weights.twist)+t.dark*Number(weights.dark)),0,100);
  };
  const jointScore=(t,w1,w2)=>{
    const a=scoreFor(t,w1),b=scoreFor(t,w2);
    if(a===null||b===null)return null;
    return {a,b,score:clamp((a+b)/2-.20*Math.abs(a-b),0,100)};
  };
  function learnedBoost(t,training,w1,w2){
    if(training.length<5)return 0;
    const samples=training.map(p=>{
      const movie=titles().get(p.session.title_id),pred=movie&&jointScore(movie,w1,w2);
      return movie&&pred?[movie,.65*Math.min(p.a,p.b)*10+.35*(p.a+p.b)*5-pred.score]:null;
    }).filter(Boolean);
    if(samples.length<5)return 0;
    const shrink=samples.length/(samples.length+15);
    let boost=0;
    for(const k of ['psych','twist','dark']){
      const avg=samples.reduce((s,p)=>s+p[0][k],0)/samples.length;
      const avgY=samples.reduce((s,p)=>s+p[1],0)/samples.length;
      const cov=samples.reduce((s,p)=>s+(p[0][k]-avg)*(p[1]-avgY),0)/samples.length;
      const variance=samples.reduce((s,p)=>s+(p[0][k]-avg)**2,0)/samples.length;
      boost+=clamp(cov/(variance+10),-3,3)*(t[k]-avg)*shrink/3;
    }
    return clamp(boost,-5,5);
  }
  async function run(task,message){
    if(state.busy||!state.collectionId)return;
    state.busy=true;status('Saving to your shared library…');
    try{await task();await load({collectionId:state.collectionId,members:state.members,role:state.role,items:state.items});status(message||'Saved.');}
    catch(e){status(e.message,true);}finally{state.busy=false;}
  }
  async function load({collectionId,members=[],role=null,items=[]}){
    state.collectionId=collectionId||null;state.members=members;state.role=role;state.items=items;
    if(!collectionId){state.sessions=[];state.feedback=[];state.cortices=[];render();return;}
    const [a,b,c]=await Promise.all([
      client.from('fp_shared_watch_sessions').select('*').eq('collection_id',collectionId).order('watched_on',{ascending:false}).limit(80),
      client.from('fp_shared_cortex_optins').select('*').eq('collection_id',collectionId),
      client.from('fp_shared_watch_feedback').select('*,fp_shared_watch_sessions!inner(collection_id)').eq('fp_shared_watch_sessions.collection_id',collectionId)
    ]);
    state.sessions=req(a,'Joint sessions');state.cortices=req(b,'Shared Cortex preferences');state.feedback=req(c,'Shared viewing feedback');
    render();
  }
  function fillTitles(){
    const el=$('togetherTitle');const old=el.value;el.replaceChildren();
    for(const movie of catalog()){
      const option=document.createElement('option');option.value=movie.id;option.textContent=`${movie.title} (${movie.year||'?'})`;el.append(option);
    }
    if(catalog().some(t=>t.id===old))el.value=old;
    $('togetherCreateForm').classList.toggle('collabHide',!canManage());
  }
  function renderSessions(){
    const out=$('togetherSessions');out.replaceChildren();
    if(!state.sessions.length){out.innerHTML='<p class="collabMuted">No watch-together sessions yet. Record a film once, then each of you can confirm and rate it independently.</p>';return;}
    for(const s of state.sessions){
      const movie=titles().get(s.title_id);
      const card=document.createElement('article');card.className='collabItem';card.style.display='block';
      const wrap=document.createElement('div');wrap.className='togetherSessionHead';
      const title=document.createElement('div');
      title.innerHTML=`<strong>${esc(movie?.title||s.title_id)}</strong><div class="collabMeta">${esc(s.watched_on)} · started by ${esc(memberName(s.created_by))}${s.note?' · '+esc(s.note):''}</div>`;
      const open=document.createElement('button');open.className='collabBtn secondary';open.type='button';open.textContent='My verdict';
      open.onclick=()=>openFeedback(s);
      wrap.append(title,open);card.append(wrap);
      const roster=document.createElement('div');roster.className='togetherParticipants';
      for(const person of state.members){
        const f=state.feedback.find(x=>x.session_id===s.id&&x.user_id===person.user_id);
        const mine=person.user_id===user.id;
        const visible=mine||(f?.share_with_group===true);
        const cell=document.createElement('div');cell.className='togetherPerson';
        const rating=visible&&f?.watched_confirmed?(validRating(f.personal_rating)?`${Number(f.personal_rating).toFixed(1)}/10`:'Confirmed · unrated'):(mine?'Awaiting your confirmation':'Private / not yet shared');
        cell.innerHTML=`<span class="collabMeta">${esc(person.display_name)}${mine?' (you)':''}</span><strong>${esc(rating)}</strong>`;
        roster.append(cell);
      }
      card.append(roster);
      if(canManage()){
        const remove=document.createElement('button');remove.type='button';remove.className='collabBtn danger';remove.textContent='Remove session';
        remove.onclick=()=>{if(confirm(`Remove this shared session for ${movie?.title||'this film'} and its shared-session feedback? Your personal film ratings remain intact.`))run(async()=>req(await client.from('fp_shared_watch_sessions').delete().eq('id',s.id),'Delete session'),'Shared session removed.');};
        card.append(remove);
      }
      out.append(card);
    }
  }
  function openFeedback(session){
    const f=state.feedback.find(x=>x.session_id===session.id&&x.user_id===user.id);
    $('togetherSessionId').value=session.id;
    $('togetherFeedbackTitle').textContent=titles().get(session.title_id)?.title||session.title_id;
    $('togetherRating').value=f?.personal_rating??'';
    $('togetherThoughts').value=f?.thoughts||'';
    $('togetherShareRating').checked=Boolean(f?.share_with_group);
    $('togetherWatched').checked=f?.watched_confirmed??true;
    $('togetherFeedbackDialog').showModal();
  }
  function radarSvg(a,b,labels){
    const cx=145,cy=140,r=98,axes=[-Math.PI/2,Math.PI/6,5*Math.PI/6];
    const point=(i,v)=>[cx+Math.cos(axes[i])*r*clamp(v/.55,0,1),cy+Math.sin(axes[i])*r*clamp(v/.55,0,1)];
    const polygon=values=>values.map((v,i)=>point(i,Number(v)).map(x=>x.toFixed(1)).join(',')).join(' ');
    const rings=[.15,.30,.45,.55].map(v=>`<polygon points="${polygon([v,v,v])}" fill="none" stroke="#405057" stroke-width="1"/>`).join('');
    const lines=axes.map((_,i)=>{const p=point(i,.55);return `<line x1="${cx}" y1="${cy}" x2="${p[0]}" y2="${p[1]}" stroke="#45545b"/>`}).join('');
    const captions=[{x:cx,y:20,t:'Disturbance'},{x:252,y:213,t:'Mind-bending'},{x:37,y:213,t:'Darkness'}].map(c=>`<text x="${c.x}" y="${c.y}" text-anchor="middle" fill="#cbd4d1" font-size="10">${c.t}</text>`).join('');
    const draw=(w,color)=>w?`<polygon points="${polygon([w.psych,w.twist,w.dark])}" fill="${color}" fill-opacity=".15" stroke="${color}" stroke-width="2.6"/>`:'';
    return `<svg viewBox="0 0 290 236" class="togetherRadar" role="img" aria-label="Three-axis Bias Cortex profile comparison of disturbance, mind-bending, and darkness; ${esc(labels.join(' versus '))}">${rings}${lines}${draw(a,'#e4ae86')}${draw(b,'#87c1d3')}${captions}</svg>`;
  }
  function renderCortex(){
    const el=$('togetherCortex');el.replaceChildren();const own=ownShare();const btn=$('togetherShareCortex');
    btn.textContent=own?.is_shared?'Stop sharing my Cortex':'Share my Cortex for comparison';
    $('togetherCortexNote').textContent=own?.is_shared?'Your current weighting snapshot is visible to collection members. Select “Refresh snapshot” after changing your private preferences.':'Your private Bias Cortex remains hidden from everyone else until you explicitly share a snapshot.';
    $('togetherRefreshCortex').classList.toggle('collabHide',!own?.is_shared);
    const people=selectedPeople();const a=people[0],b=people[1];
    if(!a){el.innerHTML='<p class="collabMuted">Create or join a shared collection to compare taste profiles.</p>';return;}
    const w1=visibleShare(a.user_id)?.weights||null;
    const w2=b?visibleShare(b.user_id)?.weights||null:null;
    const names=[a.display_name,b?.display_name||'Friend'];
    const svg=radarSvg(w1,w2,names);const legend=`<div class="togetherLegend"><span><i style="background:#e4ae86"></i>${esc(names[0])}${w1?'':' · not sharing'}</span><span><i style="background:#87c1d3"></i>${esc(names[1])}${w2?'':' · not sharing'}</span></div>`;
    const rows=['psych','twist','dark'].map((key,i)=>{
      const label=['Disturbance','Mind-bending','Darkness'][i];
      const left=w1?`${(100*w1[key]).toFixed(1)}%`:'Private',right=w2?`${(100*w2[key]).toFixed(1)}%`:'Private';
      return `<div class="togetherAxis"><span>${esc(label)}</span><strong>${esc(left)}</strong><span class="collabMuted">vs</span><strong>${esc(right)}</strong></div>`;
    }).join('');
    const readiness=w1&&w2?`<p class="collabMuted">Both members opted in. These are relative preference weights, not film ratings. ${esc(a.display_name)}: ${visibleShare(a.user_id)?.rated_sample_size||0} scored titles; ${esc(b.display_name)}: ${visibleShare(b.user_id)?.rated_sample_size||0} scored titles.</p>`:'<p class="collabWarn">The radar becomes a complete two-person comparison after both people select “Share my Cortex.” No hidden weights are inferred.</p>';
    el.innerHTML=`<div class="togetherVisual">${svg}<div class="togetherAxisPanel">${legend}${rows}${readiness}</div></div>`;
  }
  function renderRatings(){
    const el=$('togetherRatings');el.replaceChildren();const rows=pairs();const people=selectedPeople();
    if(people.length<2){el.innerHTML='<p class="collabMuted">Invite a second member to unlock rating comparisons.</p>';return;}
    const gap=rows.length?rows.reduce((s,r)=>s+Math.abs(r.a-r.b),0)/rows.length:null;
    const overlap=gap===null?null:Math.round(clamp(100-10*gap,0,100));
    $('togetherCompatibility').textContent=overlap===null?'Awaiting two visible ratings':`${overlap}/100 taste agreement · ${rows.length} co-rated session${rows.length===1?'':'s'}${rows.length<5?' · early evidence':''}`;
    if(!rows.length){el.innerHTML='<p class="collabMuted">Both viewers must confirm the same session, rate it and choose to share their session rating to build your taste-agreement chart.</p>';return;}
    for(const row of rows.slice(0,12)){
      const card=document.createElement('div');card.className='togetherRatingRow';
      card.innerHTML=`<strong>${esc(titles().get(row.session.title_id)?.title||row.session.title_id)}</strong><div class="togetherRatingPair"><div class="collabMeta">${esc(people[0].display_name)} · ${row.a}/10</div><div class="togetherMeter"><i style="width:${row.a*10}%;background:#e4ae86"></i></div><div class="collabMeta">${esc(people[1].display_name)} · ${row.b}/10</div><div class="togetherMeter"><i style="width:${row.b*10}%;background:#87c1d3"></i></div></div>`;
      el.append(card);
    }
  }
  function renderRecommendations(){
    const out=$('collabGroupPicks');if(!out)return;
    const people=selectedPeople();const w1=people[0]?visibleShare(people[0].user_id)?.weights:null;const w2=people[1]?visibleShare(people[1].user_id)?.weights:null;
    const sample=pairs();const excluded=new Set([...state.items.map(i=>i.title_id),...state.sessions.map(s=>s.title_id)]);
    const available=catalog().filter(t=>!excluded.has(t.id)&&[t.psych,t.twist,t.dark].every(valid));
    let ranked;
    if(w1&&w2){
      ranked=available.map(t=>{const p=jointScore(t,w1,w2);return {...t,groupFit:p.score,balancedDelta:Math.abs(p.a-p.b),boost:learnedBoost(t,sample,w1,w2)};})
        .sort((a,b)=>(b.groupFit+b.boost)-(a.groupFit+a.boost)).slice(0,5);
    }else ranked=available.sort((a,b)=>Number(b.score||0)-Number(a.score||0)).slice(0,5);
    out.replaceChildren();
    const notice=document.createElement('p');notice.className='collabMuted';
    notice.textContent=w1&&w2?`Fairness-first dual-Cortex ranking: average predicted fit minus a disagreement penalty. ${sample.length>=5?`Modest feedback-based calibration from ${sample.length} co-rated sessions.`:`Provisional: ${sample.length}/5 jointly rated sessions for feedback calibration.`} Only voluntarily shared Cortex snapshots and session scores are used.`:'Editorial suggestions only. Both people must opt in to Cortex comparison before recommendations can become jointly personalized.';
    out.append(notice);
    if(!ranked.length){const e=document.createElement('p');e.className='collabMuted';e.textContent='No other scored candidates are available.';out.append(e);}
    for(const t of ranked){const item=document.createElement('div');item.className='collabItem';
      item.innerHTML=`<div><strong>${esc(t.title)}</strong><div class="collabMeta">${esc(t.year)} · ${w1&&w2?`balanced fit ${Math.round(t.groupFit+t.boost)}/100 · personal score gap ${Math.round(t.balancedDelta)} points`:`editorial fit ${esc(t.score??'unscored')}/100`}</div></div>`;
      out.append(item);
    }
  }
  function render(){if(!state.collectionId)return;fillTitles();renderSessions();renderCortex();renderRatings();renderRecommendations();}
  function snapshot(){
    const m=model();if(!m)throw Error('Your personal Cortex has not initialized.');
    return {collection_id:state.collectionId,user_id:user.id,is_shared:true,weights:m.weights,rated_sample_size:m.dimRated||0,stage:m.stage||'Foundation / collecting',updated_at:new Date().toISOString()};
  }
  $('togetherCreateForm').onsubmit=e=>{e.preventDefault();if(!canManage())return;
    const title_id=$('togetherTitle').value, watched_on=$('togetherDate').value,note=$('togetherNote').value.trim();
    if(!title_id||!watched_on)return;
    run(async()=>{req(await client.from('fp_shared_watch_sessions').insert({collection_id:state.collectionId,title_id,created_by:user.id,watched_on,note}).select('id').single(),'Create joint watch');$('togetherNote').value='';},'Session created. Each person can now select “My verdict.”');
  };
  $('togetherFeedbackClose').onclick=()=>$('togetherFeedbackDialog').close();
  $('togetherFeedbackForm').onsubmit=e=>{e.preventDefault();const session=state.sessions.find(s=>s.id===$('togetherSessionId').value);if(!session)return;
    const confirmed=$('togetherWatched').checked,raw=$('togetherRating').value,rate=raw===''?null:Number(raw),thoughts=$('togetherThoughts').value.trim(),shared=$('togetherShareRating').checked;
    if(rate!==null&&(!valid(rate)||rate<0||rate>10)){status('Rating must be between 0 and 10.',true);return;}
    const previous=catalog().find(t=>t.id===session.title_id);
    if(confirmed&&previous?.status==='Watched'&&previous.userRating!=null&&rate!==null&&Math.abs(Number(previous.userRating)-rate)>0.001){
      if(!confirm(`This will also update your existing private rating for ${previous.title} from ${previous.userRating} to ${rate}/10. Continue?`))return;
    }
    run(async()=>{
      req(await client.from('fp_shared_watch_feedback').upsert({session_id:session.id,user_id:user.id,watched_confirmed:confirmed,personal_rating:confirmed?rate:null,thoughts:thoughts.slice(0,2500),share_with_group:shared,updated_at:new Date().toISOString()},{onConflict:'session_id,user_id'}),'Save session verdict');
      if(confirmed){window.FPApp?.recordJointWatch?.(session.title_id,rate,thoughts,session.watched_on);}
      if(ownShare()?.is_shared){req(await client.from('fp_shared_cortex_optins').upsert(snapshot(),{onConflict:'collection_id,user_id'}),'Refresh Cortex snapshot');}
      $('togetherFeedbackDialog').close();
    },confirmed?'Your session verdict is saved; private viewing history sync is queued.':'Your session verdict is saved as unconfirmed.');
  };
  $('togetherShareCortex').onclick=()=>run(async()=>{
    if(ownShare()?.is_shared){req(await client.from('fp_shared_cortex_optins').update({is_shared:false,updated_at:new Date().toISOString()}).eq('collection_id',state.collectionId).eq('user_id',user.id),'Stop sharing Cortex');}
    else req(await client.from('fp_shared_cortex_optins').upsert(snapshot(),{onConflict:'collection_id,user_id'}),'Share Cortex snapshot');
  },ownShare()?.is_shared?'Cortex visibility updated.':'Cortex snapshot shared with members.');
  $('togetherRefreshCortex').onclick=()=>run(async()=>req(await client.from('fp_shared_cortex_optins').upsert(snapshot(),{onConflict:'collection_id,user_id'}),'Update Cortex snapshot'),'Current Cortex snapshot refreshed.');
  $('togetherDate').value=new Date().toLocaleDateString('en-CA');
  return {load,render,getState:()=>state};
}