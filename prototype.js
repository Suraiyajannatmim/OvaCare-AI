"use strict";
const qs=(s,r=document)=>r.querySelector(s), all=(s,r=document)=>[...r.querySelectorAll(s)];
// Daily check-in: predefined supportive replies. Nothing is stored or sent.
const moodReplies={
  low:['Sorry today feels heavy. Be gentle with yourself — if low moods keep coming back, talking to someone you trust or a doctor can help. ','Talk it through','chat.html'],
  uneasy:['Thanks for checking in. A few slow breaths or a short walk can help settle the day. ','Wellness ideas','wellness.html'],
  okay:['Steady is good. A glass of water and a short break can help keep it that way.'],
  good:['Glad to hear it. Keep doing what’s working for you.'],
  great:['Wonderful — enjoy the energy today.']
};
all('input[name="mood"]').forEach(r=>r.addEventListener('change',()=>{const out=qs('#mood-reply');if(!out)return;const [text,label,href]=moodReplies[r.value]||[''];out.textContent=text;if(label){const a=document.createElement('a');a.href=href;a.textContent=label+' →';out.append(a)}}));


// Cycle tracker: switches between predefined sample months and shows the
// predefined details of a selected day. No dates are calculated or stored.
(()=>{const months=all('.cal-month');if(!months.length)return;
let idx=months.findIndex(m=>!m.hidden);const title=qs('#cal-title'),prev=qs('#cal-prev'),next=qs('#cal-next');
const showMonth=i=>{idx=i;months.forEach((m,j)=>m.hidden=j!==i);title.textContent=months[i].dataset.month;prev.disabled=i===0;next.disabled=i===months.length-1};
prev.addEventListener('click',()=>showMonth(Math.max(0,idx-1)));next.addEventListener('click',()=>showMonth(Math.min(months.length-1,idx+1)));
const status=qs('#day-status');
const showDay=b=>{all('.cal-day').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));qs('#day-title').textContent=b.dataset.label;qs('#day-cycle').textContent=b.dataset.cycle;qs('#day-note').textContent=b.dataset.note;status.replaceChildren();if(b.dataset.status){const c=document.createElement('span');c.className='chip '+b.dataset.tone;c.textContent=b.dataset.status;status.append(c)}};
all('.cal-day').forEach(b=>b.addEventListener('click',()=>showDay(b)));
const today=qs('.cal-day.is-today');if(today)showDay(today);
// Log today: on-screen selections only
const summary=qs('#log-summary');const pick=(sel,multi)=>all(sel).forEach(b=>b.addEventListener('click',()=>{if(multi)b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));else all(sel).forEach(x=>x.setAttribute('aria-pressed',String(x===b&&x.getAttribute('aria-pressed')!=='true')));update()}));
const chosen=sel=>all(sel+'[aria-pressed="true"]').map(b=>b.textContent.trim());
function update(){const f=chosen('[data-flow]'),s=chosen('[data-symptom]'),m=all('[data-cmood][aria-pressed="true"]').map(b=>b.dataset.cmood);const parts=[];if(f.length)parts.push(f[0]==='None'?'No flow':f[0]==='Spotting'?'Spotting':f[0]+' flow');if(s.length)parts.push(s.join(', '));if(m.length)parts.push('Mood: '+m[0]);summary.textContent=parts.length?'Today: '+parts.join(' · '):'Nothing selected yet.'}
pick('[data-flow]',false);pick('[data-symptom]',true);pick('[data-cmood]',false)})();

// Medical reports: switches between predefined sample reports, steps and languages.
// Nothing is uploaded, read, extracted or stored.
(()=>{const home=qs('#reports-home'),viewer=qs('#report-viewer');if(!home||!viewer)return;
const note=qs('#upload-note');all('[data-upload]').forEach(b=>b.addEventListener('click',()=>{note.textContent='Uploading reports isn’t available yet. Open a sample report to see how OvaCare explains results.'}));
const views=all('.report-view');
// The explanations stay locked until every value is confirmed as matching the original report.
const verified=view=>view.dataset.verified==='true';
const setTab=(view,name)=>{if(name==='understand'&&!verified(view)){const st=qs('.verify-status',view);if(st){st.classList.remove('nudge');void st.offsetWidth;st.classList.add('nudge')}name='verify'}
  all('[data-tab]',view).forEach(t=>{const on=t.dataset.tab===name;t.setAttribute('aria-selected',String(on));t.tabIndex=on?0:-1});all('[data-panel]',view).forEach(p=>p.hidden=p.dataset.panel!==name)};
const open=id=>{views.forEach(v=>v.hidden=v.dataset.report!==id);const v=views.find(x=>x.dataset.report===id);setTab(v,'verify');home.hidden=true;viewer.hidden=false;viewer.scrollIntoView({block:'start'});v.querySelector('h2').focus({preventScroll:true})};
all('[data-open]').forEach(b=>b.addEventListener('click',()=>open(b.dataset.open)));
const fromHash=()=>{const m=location.hash.match(/^#report-([a-z0-9]+)$/);if(m&&views.some(v=>v.dataset.report===m[1]))open(m[1])};fromHash();window.addEventListener('hashchange',fromHash);
qs('#viewer-back').addEventListener('click',()=>{viewer.hidden=true;home.hidden=false;note.textContent='';home.scrollIntoView({block:'start'})});
const STATE={ok:['chip-ok','✓','Matches','মিলেছে'],diff:['chip-alert','✕','Doesn’t match','মেলেনি'],'':['chip-muted','?','Not checked','যাচাই হয়নি']};
const statusText=(n,ok,diff,f)=>{const u=n-ok-diff,one=f?'finding':'value',many=f?'findings':'values',bnN=f?'পর্যবেক্ষণ':'মান';
  if(diff)return['is-diff',`${diff} ${diff===1?one+' doesn’t':many+' don’t'} match the original report. Check ${diff===1?'it':'them'} again — the explanations stay locked until everything matches.`,`${diff}টি ${bnN} মূল রিপোর্টের সঙ্গে মেলেনি। আবার মিলিয়ে দেখুন — সব না মেলা পর্যন্ত ব্যাখ্যা দেখা যাবে না।`];
  if(u)return['is-pending',`${u} of ${n} ${many} not checked yet. Confirm each one matches the original report to see the explanations.`,`${u}টি ${bnN} এখনো যাচাই হয়নি। ব্যাখ্যা দেখতে প্রতিটি মূল রিপোর্টের সঙ্গে মিলিয়ে নিশ্চিত করুন।`];
  return['is-ok',`All ${n} ${many} match the original report. You can now see what they mean.`,`সব ${n}টি ${bnN} মূল রিপোর্টের সঙ্গে মিলেছে। এখন ফলাফলের অর্থ দেখতে পারেন।`]};
views.forEach(v=>{
  const tabs=all('[data-tab]',v),uTab=qs('[data-tab="understand"]',v),go=qs('[data-goto]',v),status=qs('.verify-status',v);
  tabs.forEach(t=>{t.addEventListener('click',()=>setTab(v,t.dataset.tab));t.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){const n=tabs[(tabs.indexOf(t)+1)%tabs.length];setTab(v,n.dataset.tab);(tabs.find(x=>x.getAttribute('aria-selected')==='true')||t).focus()}})});
  go.addEventListener('click',()=>{setTab(v,'understand');if(verified(v))qs('.rv-tabs',v).scrollIntoView({block:'start',behavior:'smooth'})});
  const items=all('.v-item',v),bar=qs('.vp-bar span',v),txt=qs('.vp-text b',v),paper=qs('.paper',v);
  const highlight=row=>{all('[data-row]',paper).forEach(r=>r.classList.toggle('hl',r.dataset.row===row))};
  const update=()=>{const n=items.length,ok=items.filter(x=>x.dataset.state==='ok').length,diff=items.filter(x=>x.dataset.state==='diff').length;
    items.forEach(it=>{const st=STATE[it.dataset.state||''],chip=qs('.v-state',it);chip.className='v-state chip '+st[0];qs('.v-sym',chip).textContent=st[1];qs('[data-l="en"]',chip).textContent=st[2];qs('[data-l="bn"]',chip).textContent=st[3];
      const row=qs('[data-row="'+it.dataset.row+'"]',paper);if(row){row.classList.toggle('v-ok',it.dataset.state==='ok');row.classList.toggle('v-diff',it.dataset.state==='diff')}});
    txt.textContent=ok;bar.style.width=(ok/n*100)+'%';bar.classList.toggle('has-diff',diff>0);
    const [cls,en,bn]=statusText(n,ok,diff,v.dataset.noun==='findings');status.className='verify-status '+cls;qs('[data-l="en"]',status).textContent=en;qs('[data-l="bn"]',status).textContent=bn;
    const done=ok===n;v.dataset.verified=String(done);go.disabled=!done;uTab.setAttribute('aria-disabled',String(!done));uTab.classList.toggle('is-locked',!done);
    if(!done&&uTab.getAttribute('aria-selected')==='true')setTab(v,'verify')};
  items.forEach(it=>{qs('.v-focus',it).addEventListener('click',()=>highlight(it.dataset.row));
    all('[data-v]',it).forEach(b=>b.addEventListener('click',()=>{const on=b.getAttribute('aria-pressed')!=='true';all('[data-v]',it).forEach(x=>x.setAttribute('aria-pressed',String(x===b&&on)));it.dataset.state=on?b.dataset.v:'';qs('.v-note',it).hidden=!(on&&b.dataset.v==='diff');highlight(it.dataset.row);update()}))});
  update();
});
all('[data-rlang]').forEach(b=>b.addEventListener('click',()=>{const bn=b.dataset.rlang==='bn';viewer.classList.toggle('lang-bn',bn);all('[data-rlang]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))}));
})();

// Shared presentation helpers (no data is stored or sent)
// Multi-select chips
all('[data-toggle]').forEach(b=>b.addEventListener('click',()=>b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'))));
// Single-select groups
all('[data-single]').forEach(g=>all('button',g).forEach(b=>b.addEventListener('click',()=>{all('button',g).forEach(x=>x.setAttribute('aria-pressed',String(x===b)));g.dispatchEvent(new CustomEvent('pick',{detail:b}))})));
// Switches (the AI Guide manages its own consent switches)
all('.switch[role="switch"]:not([data-ctx])').forEach(s=>s.addEventListener('click',()=>{s.setAttribute('aria-checked',String(s.getAttribute('aria-checked')!=='true'));s.dispatchEvent(new CustomEvent('flip'))}));
// Tabs: <div data-tabset> buttons[data-tab-for=panelId] + panels
all('[data-tabset]').forEach(set=>{const tabs=all('[data-tab-for]',set);const show=t=>{tabs.forEach(x=>{const on=x===t;x.setAttribute('aria-selected',String(on));x.tabIndex=on?0:-1;const p=document.getElementById(x.dataset.tabFor);if(p)p.hidden=!on})};
  tabs.forEach((t,i)=>{t.addEventListener('click',()=>show(t));t.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){const n=tabs[(i+(e.key==='ArrowRight'?1:tabs.length-1))%tabs.length];show(n);n.focus()}})});
  const h=location.hash.slice(1),t=tabs.find(x=>x.dataset.tabFor===h);if(t)show(t)});

// Report timeline filters (predefined entries only)
(()=>{const f=qs('#tl-filters');if(!f)return;const items=all('.tl-item'),empty=qs('#tl-empty');
all('[data-filter]',f).forEach(b=>b.addEventListener('click',()=>{all('[data-filter]',f).forEach(x=>x.setAttribute('aria-pressed',String(x===b)));let n=0;items.forEach(it=>{const show=b.dataset.filter==='all'||it.dataset.cat===b.dataset.filter;it.hidden=!show;if(show)n++});empty.hidden=n>0}))})();

// Health assessment: step navigation and an echo of the user's own selections.
// No scoring, risk calculation or storage.
(()=>{const steps=all('.a-step');if(!steps.length)return;let i=0;const last=steps.length-1;
const prev=qs('#a-prev'),next=qs('#a-next'),restart=qs('#a-restart'),bar=qs('.a-bar'),dots=all('.a-dots li');
const render=()=>{steps.forEach((s,j)=>s.hidden=j!==i);const isSum=i===last;qs('#a-count').textContent=isSum?'Summary':'Step '+(i+1)+' of '+last;qs('#a-name').textContent=isSum?'':steps[i].dataset.label;
  qs('span',bar).style.width=(isSum?100:((i+1)/last*100))+'%';bar.setAttribute('aria-valuenow',String(Math.min(i+1,last)));dots.forEach((d,j)=>d.classList.toggle('on',j<=i));
  prev.disabled=i===0;next.hidden=isSum;restart.hidden=!isSum;next.innerHTML=(i===last-1?'See summary ':'Next ')+next.innerHTML.replace(/^[^<]*/,'');
  if(isSum){const out=qs('#a-answers');out.replaceChildren();steps.slice(0,last).forEach(s=>{const picked=all('[aria-pressed="true"]',s).map(b=>(qs('strong',b)||b).textContent.trim());const row=document.createElement('div');row.className='a-ans';const h=document.createElement('strong');h.textContent=s.dataset.label;row.append(h);const p=document.createElement('span');p.textContent=picked.length?picked.join(' · '):'Nothing selected';if(!picked.length)p.className='muted';row.append(p);out.append(row)})}
  const h=qs('h2',steps[i]);if(h)h.focus({preventScroll:true});qs('.assess').scrollIntoView({block:'start',behavior:'smooth'})};
next.addEventListener('click',()=>{if(i<last){i++;render()}});prev.addEventListener('click',()=>{if(i>0){i--;render()}});
restart.addEventListener('click',()=>{all('.assess [aria-pressed="true"]').forEach(b=>b.setAttribute('aria-pressed','false'));i=0;render()});})();

// PCOS checklist: groups the user's own selections by topic. No scoring.
(()=>{const btn=qs('#pcos-review');if(!btn)return;const res=qs('#pcos-result');
btn.addEventListener('click',()=>{const sel=all('.pcos-chips [aria-pressed="true"]');all('[data-out]',res).forEach(g=>{const ul=qs('ul',g);ul.replaceChildren();const items=sel.filter(b=>b.dataset.group===g.dataset.out);items.forEach(b=>{const li=document.createElement('li');li.textContent=b.textContent;ul.append(li)});g.hidden=!items.length});qs('.pcos-none',res).hidden=sel.length>0;res.hidden=false;res.scrollIntoView({block:'nearest',behavior:'smooth'})});
qs('#pcos-clear').addEventListener('click',()=>{all('.pcos-chips [aria-pressed]').forEach(b=>b.setAttribute('aria-pressed','false'));res.hidden=true});})();

// Find a doctor: filter the example listings (no location services or booking)
(()=>{const box=qs('#listings');if(!box)return;const cards=all('.listing',box);let spec='all',mode='all';
const apply=()=>{let n=0;cards.forEach(c=>{const ok=(spec==='all'||c.dataset.spec===spec)&&(mode==='all'||c.dataset.mode===mode);c.hidden=!ok;if(ok)n++});qs('#f-count').textContent=n;qs('#f-empty').hidden=n>0};
qs('#f-spec').addEventListener('pick',e=>{spec=e.detail.dataset.v;apply()});qs('#f-mode').addEventListener('pick',e=>{mode=e.detail.dataset.v;apply()});
qs('#f-loc').addEventListener('change',e=>all('.loc-name').forEach(x=>x.textContent=e.target.value));})();

// Daily wellness: on-screen water counter (not stored)
(()=>{const plus=qs('#w-plus');if(!plus)return;let n=5;const C=2*Math.PI*40,arc=qs('#ring-water .w-arc'),msgs=['Start with a glass of water','A good start','Keep going','Halfway there','Nice — keep a bottle nearby','Nice — keep a bottle nearby','Almost there','Almost there','Goal reached — well done'];
const render=()=>{qs('#w-water-n').textContent=n;all('#w-glasses .glass').forEach((g,i)=>g.classList.toggle('full',i<n));arc.style.strokeDashoffset=String(C*(1-Math.min(n,8)/8));qs('#w-water-msg').textContent=msgs[Math.min(n,8)];qs('#w-minus').disabled=n===0;plus.disabled=n>=8};
plus.addEventListener('click',()=>{if(n<8){n++;render()}});qs('#w-minus').addEventListener('click',()=>{if(n>0){n--;render()}});render();})();

// Follow-up: filter, mark as done and add a preview reminder (on screen only)
(()=>{const list=qs('#fu-list');if(!list)return;let filter='all';
const recount=()=>{['overdue','today','upcoming','done'].forEach(k=>qs('#c-'+k).textContent=all('.fu-item',list).filter(i=>i.dataset.status===k).length)};
const apply=()=>{let n=0;all('.fu-item',list).forEach(i=>{const ok=filter==='all'||i.dataset.status===filter;i.hidden=!ok;if(ok)n++});qs('#fu-empty').hidden=n>0};
const labels={overdue:['chip-alert','Overdue'],today:['chip-warn','Due today'],upcoming:['chip-info','Upcoming'],done:['chip-ok','Completed']};
const setStatus=(item,st)=>{item.dataset.status=st;const c=qs('.fu-chip',item);c.className='chip fu-chip '+labels[st][0];c.textContent=labels[st][1];const b=qs('.fu-done',item);b.setAttribute('aria-pressed',String(st==='done'));qs('span',b).textContent=st==='done'?'Completed':'Mark as done';recount();apply()};
list.addEventListener('click',e=>{const b=e.target.closest('.fu-done');if(!b)return;const it=b.closest('.fu-item');setStatus(it,it.dataset.status==='done'?(it.dataset.orig==='done'?'upcoming':it.dataset.orig):'done')});
all('#fu-filters [data-filter]').forEach(b=>b.addEventListener('click',()=>{all('#fu-filters [data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));filter=b.dataset.filter;apply()}));
const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
qs('#nr-form').addEventListener('submit',()=>{const type=qs('#nr-type').value,date=qs('#nr-date').value||'2026-12-10',[y,m,d]=date.split('-');
  const li=document.createElement('li');li.className='fu-item is-new';li.dataset.status='upcoming';li.dataset.orig='upcoming';
  li.innerHTML='<span class="date-badge"><small></small><strong></strong></span><div class="fu-body"><div class="fu-top"><strong></strong></div><small></small><div class="fu-actions"><button type="button" class="secondary fu-done" aria-pressed="false"><span>Mark as done</span></button></div></div><span class="chip chip-info fu-chip">Upcoming</span>';
  qs('.date-badge small',li).textContent=months[+m-1];qs('.date-badge strong',li).textContent=d;qs('.fu-top strong',li).textContent=type;
  qs('.fu-body > small',li).textContent=qs('#nr-time').value+' · reminder '+qs('#nr-when').value.toLowerCase()+(y!=='2026'?' · '+y:'')+' · preview, not saved';
  list.prepend(li);recount();if(filter!=='all'&&filter!=='upcoming'){qs('#fu-filters [data-filter="all"]').click()}else apply();li.scrollIntoView({block:'nearest',behavior:'smooth'})});})();

// Profile: example settings applied on screen only
(()=>{const ts=qs('#text-size');if(!ts)return;
ts.addEventListener('pick',e=>{document.documentElement.classList.remove('text-lg','text-xl');if(e.detail.dataset.size)document.documentElement.classList.add(e.detail.dataset.size)});
qs('#reduce-motion').addEventListener('flip',e=>document.documentElement.classList.toggle('reduce-motion',e.target.getAttribute('aria-checked')==='true'));
const note=qs('#profile-note');const msg='Not available in this version — no personal data is stored, so there is nothing to download or delete.';
all('[data-note]').forEach(b=>b.addEventListener('click',()=>{note.textContent=msg;note.classList.add('flash');note.scrollIntoView({block:'nearest',behavior:'smooth'})}));
qs('#signin-btn').addEventListener('click',()=>{note.textContent='Sign-in isn’t available yet. You can explore every feature with the example profile.';note.classList.add('flash')});})();
