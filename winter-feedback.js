(() => {
 const label=()=>studyText('Cum a fost proba?','Как прошёл экзамен?');
 const signedIn=()=>!!cloud&&!!U?.id&&!U.guest;
 const button=(action,caption,style='gh')=>`<button type="button" class="pill ${style}" data-exam-feedback="${action}">${caption}</button>`;
 const homeButton=()=>button('home',studyText('← Acasă','← На главную'));
 const messages=()=>({
  sign_in:studyText('Conectează-te din nou.','Войдите снова.'),
  access:studyText('Accesul este rezervat administratorului.','Доступ есть только у администратора.'),
  invalid:studyText('Verifică informațiile introduse. Pentru un sfat, completează și disciplina.','Проверьте поля. Для совета укажите предмет.'),
  daily_limit:studyText('Poți trimite până la cinci mesaje în 24 de ore.','Можно отправить не более пяти сообщений за 24 часа.'),
  unavailable:studyText('Verifică conexiunea și încearcă din nou.','Проверьте подключение и попробуйте ещё раз.')
 });
 async function request(action,payload={}){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
  try{
   const {data,error}=await cloud.rpc('cecmb_exam_feedback',{action,payload}).abortSignal(controller.signal);
   if(error||data?.error)throw new Error(messages()[data?.error]||messages().unavailable);
   return data;
  }finally{clearTimeout(timeout);}
 }
 function insertHome(){
  const main=$('#main');
  if(!U?.year||!main||main.querySelector('#exam-feedback-card,#statistics-confirm'))return;
  const anchor=main.querySelector('#exam-materials-card,#exam-notifications');
  const flakes=Array.from({length:9},(_,i)=>`<i style="--x:${[3,8,13,18,82,87,92,96,99][i]}%;--s:${i%3+2}px;--delay:-${i*2.7}s;--duration:${17+i*2}s"></i>`).join('');
  const card=`<section id="exam-feedback-card" class="glass" aria-labelledby="exam-feedback-title">
   <div class="cmb-winter-flakes" aria-hidden="true">${flakes}</div>
   <h2 id="exam-feedback-title">💬 ${label()}</h2>
   <p>${studyText('Lasă un sfat pentru următoarea promoție sau spune ce ar trebui îmbunătățit pe platformă.','Оставьте совет следующему курсу или расскажите, что стоит улучшить на платформе.')}</p>
   <div class="row">${button('write',signedIn()?studyText('Trimite un mesaj','Отправить сообщение'):studyText('Conectează-te pentru a trimite','Войдите, чтобы отправить'), '')}
   ${signedIn()?button('tips',studyText('Citește sfaturile','Читать советы')):''}</div></section>`;
  if(anchor)anchor.insertAdjacentHTML('afterend',card);
  else main.insertAdjacentHTML('afterbegin',card);
 }
 const oldHome=home;
 home=function(...args){const result=oldHome(...args);insertHome();return result;};
 if(U?.year&&$('#main')?.querySelector('#exam-materials-card'))insertHome();

 function addResultButton(subject){
  if(!signedIn()||!subject||$('#main [data-exam-feedback="result"]'))return;
  $('#main')?.insertAdjacentHTML('beforeend',`<button type="button" class="pill gh" data-exam-feedback="result" data-subject="${esc(subject)}">💬 ${label()}</button>`);
 }
 const oldFinish=finish;
 finish=function(...args){
  const subject=S?.exam?S.e.t:'';
  const result=oldFinish(...args);addResultButton(subject);return result;
 };
 if(typeof anatomyRuResult==='function'){
  const oldResult=anatomyRuResult;
  anatomyRuResult=function(...args){
   const result=oldResult(...args);
   if(anatomyRuSession?.mode==='exam')addResultButton(anatomyRuSession.theory.title);
   return result;
  };
 }
 if(typeof calcFinish==='function'){
  const oldResult=calcFinish;
  calcFinish=function(...args){
   const result=oldResult(...args);
   if(calcSession?.exam)addResultButton(calcTitle);
   return result;
  };
 }
 if(typeof pharmaResults==='function'){
  const oldResult=pharmaResults;
  pharmaResults=function(...args){
   const result=oldResult(...args);addResultButton(pharmaTitle);return result;
  };
 }

 function writeForm(subject=''){
  if(!signedIn()){if(U?.guest)void logoutAccount();return;}
  const account=U.id;
  view(`<h1>${label()}</h1><form id="exam-feedback-form" class="glass" aria-describedby="exam-feedback-privacy">
   <p id="exam-feedback-privacy">${studyText('Sfaturile aprobate apar fără nume pentru colegi. Administratorul poate vedea cine a trimis mesajul. Feedbackul despre platformă rămâne privat.','Одобренные советы показываются другим учащимся без имени. Администратор видит автора сообщения. Отзыв о платформе остаётся закрытым.')}</p>
   <label for="exam-feedback-subject">${studyText('Disciplina (necesară pentru un sfat)','Предмет (обязателен для совета)')}</label>
   <input id="exam-feedback-subject" name="subject" maxlength="120" value="${esc(subject)}">
   <label for="exam-feedback-advice">${studyText('Sfat pentru următoarea promoție','Совет следующему курсу')}</label>
   <textarea id="exam-feedback-advice" name="advice" maxlength="1000" rows="4" placeholder="${studyText('Ce te-a ajutat și ce ai face diferit?','Что помогло и что вы сделали бы иначе?')}"></textarea>
   <label for="exam-feedback-private">${studyText('Ce nu a mers bine? Ce ar trebui să îmbunătățim?','Что не получилось? Как улучшить платформу?')}</label>
   <textarea id="exam-feedback-private" name="feedback" maxlength="1500" rows="4"></textarea>
   <p class="muted">${studyText('Completează cel puțin unul dintre cele două câmpuri de mesaj. Evită numele și datele personale în sfatul propus.','Заполните хотя бы одно поле сообщения. Не указывайте имена и личные данные в совете.')}</p>
   <button class="pill" type="submit">${studyText('Trimite mesajul','Отправить сообщение')}</button>
   <p role="status"></p></form>${homeButton()}`,label());
  const form=$('#exam-feedback-form'),status=form.querySelector('[role="status"]');
  const submit=form.querySelector('button[type="submit"]'),fields=form.querySelectorAll('input,textarea');
  let id=crypto.randomUUID();
  form.addEventListener('input',()=>{id=crypto.randomUUID();});
  form.onsubmit=async event=>{
   event.preventDefault();
   if(U?.id!==account||submit.disabled)return;
   const payload=Object.fromEntries(new FormData(form));
   if(!payload.advice.trim()&&!payload.feedback.trim()||payload.advice.trim()&&!payload.subject.trim()){
    status.textContent=messages().invalid;return;
   }
   submit.disabled=true;
   fields.forEach(field=>{field.readOnly=true;});
   status.textContent=studyText('Se trimite…','Отправка…');
   try{
    if(!(await request('submit',{...payload,id}))?.saved)throw new Error(messages().unavailable);
    if(form.isConnected&&U?.id===account){
     form.reset();id=crypto.randomUUID();
     status.textContent=studyText('Mesaj trimis. Mulțumim!','Сообщение отправлено. Спасибо!');
    }
   }catch(error){if(form.isConnected&&U?.id===account)status.textContent=error.message;}
   finally{submit.disabled=false;fields.forEach(field=>{field.readOnly=false;});}
  };
 }

 const oldSettings=settings;
 settings=function(...args){
  const result=oldSettings(...args);
  const anchor=$('#main .danger-zone'),account=U?.id;
  if(!signedIn()||!anchor)return result;
  request('access').then(value=>{
   if(value?.allowed&&anchor.isConnected&&U?.id===account)
    anchor.insertAdjacentHTML('beforebegin',button('inbox','📥 '+studyText('Mesaje și sfaturi primite','Отзывы и советы')));
  }).catch(()=>{});
  return result;
 };
 const scope=entry=>`${esc(entry.program)} · ${studyText('Anul','Курс')} ${entry.study_year}`;
 function inboxEntry(entry){
  const author=entry.author||studyText('Cont indisponibil','Аккаунт недоступен');
  return `<article class="glass"><h2>${esc(entry.subject||studyText('Feedback despre platformă','Отзыв о платформе'))}</h2>
   <p>${esc(author)} · ${scope(entry)} · ${entry.language==='ru'?'RU':'RO'}</p>
   ${entry.feedback?`<h3>${studyText('Feedback privat','Закрытый отзыв')}</h3><p class="exam-feedback-message">${esc(entry.feedback)}</p>`:''}
   ${entry.advice?`<h3>${studyText('Sfat trimis','Предложенный совет')}</h3><p class="exam-feedback-message">${esc(entry.advice)}</p>
   <form data-exam-feedback-moderation="${esc(entry.id)}">
    <label>${studyText('Disciplina afișată','Публичное название предмета')} <input name="subject" maxlength="120" required value="${esc(entry.public_subject??entry.subject)}"></label>
    <label>${studyText('Sfatul afișat fără nume','Совет, который увидят без имени')} <textarea name="advice" rows="4" maxlength="1000" required>${esc(entry.public_advice??entry.advice)}</textarea></label>
    <div class="row"><button class="pill" name="publish" type="submit">${entry.public_advice?studyText('Actualizează sfatul','Обновить совет'):studyText('Aprobă și publică','Одобрить и опубликовать')}</button>
    ${entry.public_advice?`<button class="pill gh" name="unpublish" type="submit" formnovalidate>${studyText('Retrage sfatul','Снять с публикации')}</button>`:''}</div>
    <p role="status"></p>
   </form>`:''}</article>`;
 }
 async function listPage(type,page=0,message=''){
  if(!signedIn())return;
  const inbox=type==='inbox',account=U.id;
  const title=inbox?studyText('Mesaje și sfaturi primite','Отзывы и советы'):studyText('Sfaturi pentru următoarea promoție','Советы следующему курсу');
  view(`<h1>${title}</h1><p id="exam-feedback-list-status" role="status">${studyText('Se încarcă…','Загрузка…')}</p>
   <div id="exam-feedback-list" aria-busy="true"></div>${inbox?button('settings',studyText('← Setări','← Настройки')):homeButton()}`,title);
  const list=$('#exam-feedback-list'),status=$('#exam-feedback-list-status');
  const active=()=>list.isConnected&&U?.id===account;
  try{
   const data=await request(type,{page});
   if(!active())return;
   const entries=data.entries.slice(0,20);
   list.innerHTML=entries.length?entries.map(entry=>inbox?inboxEntry(entry):
    `<article class="glass"><h2>${esc(entry.subject)}</h2><p>${scope(entry)}</p><p class="exam-feedback-message">${esc(entry.public_advice)}</p></article>`).join(''):
    `<p class="glass">${inbox?studyText('Încă nu ai primit mesaje.','Сообщений пока нет.'):studyText('Încă nu sunt sfaturi aprobate.','Одобренных советов пока нет.')}</p>`;
   const navigation=document.createElement('div');navigation.className='row';
   for(const [shown,number,text] of [[page>0,page-1,studyText('← Înapoi','← Назад')],[data.more,page+1,studyText('Următoarea pagină →','Следующая страница →')]]){
    if(!shown)continue;
    const next=document.createElement('button');next.type='button';next.className='pill gh';next.textContent=text;
    next.onclick=()=>void listPage(type,number);navigation.append(next);
   }
   if(navigation.childElementCount)list.append(navigation);
   status.textContent=message;
   if(inbox)list.onsubmit=async event=>{
    const form=event.target.closest('[data-exam-feedback-moderation]');
    if(!form)return;
    event.preventDefault();
    const submit=event.submitter;
    if(!submit||submit.disabled||!active())return;
    const payload={...Object.fromEntries(new FormData(form)),id:form.dataset.examFeedbackModeration};
    const buttons=form.querySelectorAll('button');
    buttons.forEach(el=>{el.disabled=true;});
    try{
     if(!(await request(submit.name,payload))?.saved)throw new Error(messages().unavailable);
     if(active())void listPage('inbox',page,submit.name==='publish'?studyText('Sfat publicat.','Совет опубликован.'):studyText('Sfat retras.','Совет снят с публикации.'));
    }catch(error){if(active())form.querySelector('[role="status"]').textContent=error.message;}
    finally{buttons.forEach(el=>{el.disabled=false;});}
   };
  }catch(error){if(active())status.textContent=error.message;}
  finally{list.setAttribute('aria-busy','false');}
 }
 document.body.addEventListener('click',event=>{
  const control=event.target.closest('[data-exam-feedback]');
  if(!control)return;
  switch(control.dataset.examFeedback){
   case 'home':return home();
   case 'settings':return settings();
   case 'write':return writeForm();
   case 'result':return writeForm(control.dataset.subject);
   case 'tips':return void listPage('tips');
   case 'inbox':return void listPage('inbox');
  }
 });
 document.head.insertAdjacentHTML('beforeend',`<style>
  body:has(#exam-feedback-card){background:radial-gradient(ellipse at 87% 5%,#60a5fa30,transparent 46%),radial-gradient(ellipse at 10% 0%,#2265b7,transparent 55%),linear-gradient(145deg,#133f93,#07183e 80%)}
  #exam-feedback-card{border-color:#95dbff79;margin-block:.9rem}
  #exam-feedback-form label,[data-exam-feedback-moderation] label{display:block;margin:.7rem 0 .25rem;font-weight:700}
  #exam-feedback-form textarea,[data-exam-feedback-moderation] textarea{width:100%;padding:.7rem;border-radius:12px;border:1px solid #75b7ff;background:#0b2453;color:#fff;font:inherit;resize:vertical}
  .exam-feedback-message{white-space:pre-wrap;overflow-wrap:anywhere}
  .cmb-winter-flakes{position:fixed;inset:0;z-index:0;overflow:hidden;pointer-events:none;opacity:.33}
  .cmb-winter-flakes i{position:absolute;top:-8px;left:var(--x);width:var(--s);height:var(--s);border-radius:50%;background:#e4f5ff;animation:cmb-snow-fall var(--duration) linear var(--delay) infinite}
  @keyframes cmb-snow-fall{to{transform:translate3d(24px,102vh,0)}}
  @media(max-width:600px){.cmb-winter-flakes{opacity:.22}.cmb-winter-flakes i:nth-child(even){display:none}}
  @media(prefers-reduced-motion:reduce){.cmb-winter-flakes{display:none}}
 </style>`);
})();
