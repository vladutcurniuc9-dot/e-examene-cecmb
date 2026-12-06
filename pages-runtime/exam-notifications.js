function collectExamReleases(plan,banks,specials){
 const supported=new Map(specials.map(item=>[item.language+':'+item.id,item]));
 const targets=new Map(),linked={AMG:new Set(),AM:new Set()};
 function add(row,language,publishedOn){
  const semester=row.semester||1;
  const id=[language,row.program,row.year,semester,row.id].join(':');
  targets.set(id,{id,rowId:row.id,group:row.releaseGroup||id,program:row.program,year:row.year,
   semester,language,title:language==='ru'?(row.ru||row.ro):(row.releaseTitle||row.ro),publishedOn:publishedOn||row.publishedOn||'',
   pdf:row.document?.file,otherLanguageTitle:row.otherLanguageTitle});
 }
 for(const row of plan){
  if(!linked[row.program])continue;
  for(const bank of row.banks||[])linked[row.program].add(bank);
  const availableBank=banks[row.program].some(bank=>row.banks?.includes(bank.id)&&bank.q?.length);
  if(row.language!=='ru'&&(availableBank||row.document?.file||supported.has('ro:'+row.id))){
   add(['am2-orl','amg4-orl'].includes(row.id)?{...row,releaseGroup:'ro:orl'}:row,'ro');
  }
  const russian=supported.get('ru:'+row.id);
  if(russian||row.language==='ru'&&availableBank)add({
   ...row,ru:russian?.ru||row.ru,otherLanguageTitle:russian?.otherLanguageTitle
  },'ru',russian?.publishedOn);
 }
 for(const bank of banks.AMG){
  if(!bank.retiredAMG&&(bank.q?.length||bank.id==='anatomie-imagini')&&!linked.AMG.has(bank.id)){
   add({id:'existing-'+bank.id,program:'AMG',year:bank.y,semester:bank.s,ro:bank.t,
    publishedOn:bank.publishedOn},'ro');
  }
 }
 for(const special of specials){
  if(!plan.some(row=>row.id===special.id))add(special,special.language);
 }
 return [...targets.values()];
}

function mergeExamNotices(...states){
 const merged=Object.create(null);
 for(const state of states)for(const [key,value] of Object.entries(state||{})){
  if(/^[a-zA-Z0-9:-]+$/.test(key)&&(value===1||value===2))merged[key]=Math.max(value,merged[key]||0);
 }
 return merged;
}

function examNotificationSpecials(){
 const matches=Object.entries(anatomyRuTheory).filter(([,theory])=>theory?.questions?.length).map(([year,theory])=>({
  id:theory.evaluationId||'existing-anatomie-teorie',program:'AMG',year:Number(year),language:'ru',ru:theory.title,
  ...(theory.evaluationId==='amg3-latin'?{
   publishedOn:'2026-12-06',
   otherLanguageTitle:'Limba latină cu terminologie medicală · grupe cu predare în rusă'
  }:{})
 }));
 if(typeof anatomyRuPlates==='function')matches.push({id:'existing-anatomie-imagini',program:'AMG',year:1,
  language:'ru',ru:'Анатомия — практическая часть'});
 if(typeof calcMenu==='function'&&CALCULATOR_AM_QUESTIONS.length)matches.push({id:'am1-computer',language:'ro'});
 if(typeof pharmaMenu==='function'&&PHARMACOLOGY_TICKETS.length)matches.push({id:'amg2-pharmacology',
  program:'AMG',year:2,language:'ro',ro:'Farmacologie'});
 if(typeof installNutritionStudy==='function')matches.push({id:'amg5-nutrition',language:'ro'});
 return matches;
}

function installExamNotifications(legacyIds,revisions={},baseline={}){
 const legacy=new Set(legacyIds);
 const releases=collectExamReleases(EVALUATION_PLAN.items,{AMG:EXAMS,AM:AM_EXAMS},examNotificationSpecials())
  .map(item=>({...item,edited:!!baseline[item.id]&&!!revisions[item.id]&&baseline[item.id]!==revisions[item.id]}))
  .filter(item=>item.edited||!legacy.has(item.id));
 const groups=new Map();
 for(const item of releases){
  if(!groups.has(item.group))groups.set(item.group,{...item,targets:[]});
  groups.get(item.group).targets.push(item);
 }
 const announcements=[...groups.values()].reverse().map(notice=>{
  const edited=notice.targets.some(target=>target.edited);
  const changed=notice.targets.filter(target=>target.edited||!baseline[target.id]).map(target=>revisions[target.id]).filter(Boolean).sort();
  const previousKeys=notice.targets.filter(target=>target.id!==notice.group&&!baseline[target.id]&&revisions[target.id])
   .map(target=>target.id+':'+revisions[target.id]);
  return {...notice,edited,previousKeys,key:notice.group+(changed.length?':'+changed.join(':'):'')};
 }).sort((a,b)=>Number(b.edited)-Number(a.edited)||b.publishedOn.localeCompare(a.publishedOn));
 const localized=(ro,ru)=>studyText(ro,ru);
 const active=()=>!!U?.id&&!!U.year&&!U.guest;
 const currentLanguage=()=>studyRussian()?'ru':'ro';
 const state=()=>P?.examNotices||{};
 const status=item=>Math.max(state()[item.key]||0,...item.previousKeys.map(key=>state()[key]||0));
 const visible=()=>announcements.filter(item=>(item.language===currentLanguage()||item.otherLanguageTitle)&&status(item)!==2);
 const scopeLabel=target=>localized(
  `${target.program} · anul ${target.year} · semestrul ${target.semester}`,
  `${target.program} · ${target.year} курс · ${target.semester} семестр`);
 const accessibleTarget=notice=>active()&&notice.targets.find(target=>
  target.program===(U.program||'AMG')&&target.year===Number(U.year)&&target.language===currentLanguage());
 const copy={
  region:()=>localized('Notificări','Уведомления'),
  published:()=>localized('Materiale noi de pregătire','Новые материалы для подготовки'),
  edited:()=>localized('A fost adăugată o versiune mai nouă a examenului','Добавлена новая версия экзамена'),
  read:()=>localized('Marchează ca citită','Отметить как прочитанное'),
  markAll:()=>localized('Marchează toate ca citite','Отметить все как прочитанные'),
  remove:()=>localized('Șterge','Удалить'),
  open:()=>localized('Deschide evaluarea','Открыть подготовку'),
  empty:()=>localized('Nu ai notificări.','У вас нет уведомлений.'),
 };

 function render(open=false,message=''){
  if(!active())return '';
  const list=visible();
  const unread=list.filter(item=>!status(item)).length;
  const title=copy.region();
  return `<section class="glass exam-notices" id="exam-notifications" aria-label="${title}">
   <details ${open?'open':''}>
    <summary><span class="exam-notice-bell" aria-hidden="true">🔔
     ${unread?`<span class="exam-notice-count">${unread}</span>`:''}</span>
     <strong>${title}</strong>${unread?`<span class="exam-notice-sr">${localized(`${unread} necitite`,`Непрочитанных: ${unread}`)}</span>`:''}</summary>
    <div class="exam-notice-list">
     ${active()&&unread?`<button class="pill gh" data-exam-notice="read-all">${copy.markAll()}</button>`:''}
     ${list.length?list.map(item=>{
      const target=accessibleTarget(item),read=status(item)===1;
      const title=item.language===currentLanguage()?item.title:item.otherLanguageTitle;
      const pdf=item.pdf&&item.group==='ro:orl'?
       `<a class="pill gh" href="${evaluationDocumentHref({file:item.pdf})}" target="_blank" rel="noopener noreferrer">${localized('PDF original cu răspunsuri ↗','PDF с ответами ↗')}</a>`:'';
      return `<article class="exam-notice-item" data-notice-id="${esc(item.key)}">
       <h3>${!read?'<span class="exam-notice-dot" aria-hidden="true"></span>':''}${esc(title)}</h3>
       <p>${item.edited?copy.edited():copy.published()} · ${item.targets.map(scopeLabel).join(' / ')}</p>
       <div class="row">
        ${target?`<button class="pill" data-exam-notice="open">${copy.open()}</button>`:''}
        ${active()&&!read&&!target?`<button class="pill gh" data-exam-notice="read" aria-label="${esc(copy.read()+' · '+title)}">${copy.read()}</button>`:''}
        ${pdf}
        ${active()?`<button class="pill gh" data-exam-notice="remove" aria-label="${esc(copy.remove()+' · '+title)}">${copy.remove()}</button>`:''}
       </div>
      </article>`;
     }).join(''):`<p>${copy.empty()}</p>`}
    </div>
   </details>
   <span class="exam-notice-status" role="status">${esc(message)}</span>
  </section>`;
 }

 function apply(items,value){
  P.examNotices=mergeExamNotices(state(),Object.fromEntries(items.map(item=>[item.key,value])));
  saveP();
 }
 function refresh(message,oldIndex){
  const panel=$('#exam-notifications');
  if(!panel)return;
  panel.outerHTML=render(true,message);
  const current=$('#exam-notifications');
  const actions=current.querySelectorAll('[data-exam-notice="remove"]');
  (actions[Math.min(oldIndex,actions.length-1)]||current.querySelector('summary'))?.focus({preventScroll:true});
 }

 const previousMerge=mergeP;
 mergeP=function(local,remote){
  const result=previousMerge(local,remote);
  result.examNotices=mergeExamNotices(local.examNotices,remote.examNotices);
  for(const [key,value] of Object.entries(remote.spaced||{})){
   if(key.startsWith('nutrition:')&&value?.at>(result.spaced?.[key]?.at||0)){
    (result.spaced||={})[key]=value;
   }
  }
  return result;
 };
 const previousReset=applyPracticeReset;
 applyPracticeReset=function(...args){
  const local=state();
  const result=previousReset(...args);
  const merged=mergeExamNotices(local,state());
  if(Object.keys(merged).some(key=>merged[key]!==state()[key])){
   P.examNotices=merged;
   saveP();
  }
  return result;
 };
 orlReleaseNotice=()=>render();
 const originalNotice=$('#orl-notice-title')?.closest('section');
 if(originalNotice)originalNotice.outerHTML=render();
 else if(!$('#exam-notifications'))$('#account-form')?.closest('.intro-form')?.insertAdjacentHTML('beforebegin',render());
 document.head.insertAdjacentHTML('beforeend',`<style>
 .exam-notices{padding:.8rem 1rem;margin-bottom:.75rem}
 .exam-notices summary{cursor:pointer;min-height:44px;display:flex;align-items:center;gap:.8rem;list-style:none}
 .exam-notices summary::-webkit-details-marker{display:none}
 .exam-notice-bell{position:relative;font-size:1.4rem;line-height:1;padding:.4rem}
 .exam-notice-count{position:absolute;inset:-.08rem -.3rem auto auto;display:grid;place-items:center;min-width:1.14rem;height:1.14rem;background:#d82655;color:#fff;border-radius:999px;padding:0 .23rem;font-size:.72rem;font-weight:800}
 .exam-notice-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
 .exam-notice-list{margin-top:.7rem}
 .exam-notice-item{padding:.75rem 0;border-top:1px solid #8bd8ff48}
 .exam-notice-item h3,.exam-notice-item p{margin:0 0 .45rem}
 .exam-notice-dot{display:inline-block;width:.55em;height:.55em;border-radius:50%;background:#8bddff;margin-right:.42em}
 .exam-notice-item .row{flex-wrap:wrap}
 .exam-notice-status:not(:empty){display:block;margin-top:.4rem}
 </style>`);
 document.body.addEventListener('click',event=>{
  const button=event.target.closest('[data-exam-notice]');
  if(!button||!active())return;
  const list=visible(),action=button.dataset.examNotice;
  if(action==='read-all'){
   apply(list.filter(item=>!status(item)),1);
   return refresh(localized('Notificările au fost marcate ca citite.','Уведомления отмечены как прочитанные.'),0);
  }
  const id=button.closest('[data-notice-id]')?.dataset.noticeId;
  const index=list.findIndex(item=>item.key===id);
  if(index===-1)return;
  const notice=list[index];
  if(action==='remove'){
   apply([notice],2);
   return refresh(localized('Notificare ștearsă.','Уведомление удалено.'),index);
  }
  if(action==='read'){
   apply([notice],1);
   return refresh(localized('Notificare citită.','Уведомление прочитано.'),index);
  }
  const target=accessibleTarget(notice);
  if(action==='open'&&target){
   apply([notice],1);
   evaluationOpen(target.rowId,target.year,target.semester);
  }
 });
}
