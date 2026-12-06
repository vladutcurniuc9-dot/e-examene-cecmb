/* E-Examene CECMB: presentation, learning and account integration. */
'use strict';
const SB_URL='https://mqjhyvldvumbywpgniez.supabase.co';
const SB_KEY='sb_publishable_17smV6uR8ZLgK0V1cUMqpQ_UvVS_gr4';
const MIA_DONATION_URL='https://mia-qr.bnm.md/1/m/BNM/AGR820279f1fcd849c2bb796932265f556d';
const cloud=window.supabase?.createClient(SB_URL,SB_KEY);
let cloudUser=null,profile=null,pushBusy=null,revision=0,viewKey='',authMode='login',audio=null,saveReady=false,recovering=false;
const preferences=()=>P.prefs||{sound:true,volume:35,motion:true,large:false};
const footer=()=>'<footer class="footer">Pagină monitorizată exclusiv de Consiliul Elevilor.<br>Creată cu grijă pentru comunitatea CMB · Dezvoltator: <b>Curniuc Vlad</b></footer>';
function toast(message){let el=$('#toast');if(!el){el=document.createElement('div');el.id='toast';el.setAttribute('role','status');el.setAttribute('aria-live','polite');document.body.append(el)}el.textContent=message;el.className='show';clearTimeout(el._t);el._t=setTimeout(()=>el.className='',3000)}
const writeLocal=()=>{if(!U)return;try{localStorage.setItem('cmb:p:'+U.id,JSON.stringify(P))}catch{setSync('Memorie locală indisponibilă · verifică salvarea online')}};
function applyPreferences(){const p=preferences();document.body.classList.toggle('quiet-motion',!p.motion);document.body.classList.toggle('big-text',!!p.large)}
function canMove(){return preferences().motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.body.classList.contains('keyboard-input')}
const narrowTouchScreen=matchMedia('(max-width: 620px) and (pointer: coarse)');
document.addEventListener('keydown',()=>document.body.classList.add('keyboard-input'),true);
document.addEventListener('pointerdown',()=>document.body.classList.remove('keyboard-input'),true);
function sound(kind='ok'){
  const p=preferences();if(!p.sound||!p.volume)return;
  try{audio||=new(window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});const now=audio.currentTime,notes=kind==='ok'?[523.25,659.25,783.99]:kind==='end'?[523.25,659.25,783.99,1046.5]:[293.66,261.63];
    notes.forEach((f,i)=>{const o=audio.createOscillator(),g=audio.createGain(),t=now+i*.075;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(p.volume/100*.10,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.20);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.22)})
  }catch{/* Sound is optional; text feedback always remains. */}
}
function feedback(ok){sound(ok?'ok':'wrong');const el=$('.fb')||$('.anat-score');if(el&&canMove())el.animate([{opacity:.55,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:220,easing:'cubic-bezier(.23,1,.32,1)'});if(el){el.setAttribute('role','status');el.setAttribute('aria-live','polite')}}
function questionGuide(q,exam=false){const type={single:'Complement simplu',multi:'Complement multiplu',match:'Asociere',order:'Ordonare',text:'Răspuns scris'}[q.t]||'Întrebare';let detail='';
  if(q.t!=='single'&&q.t!=='multi')detail=exam?'Completează răspunsul cerut.':q.t==='match'?`Completează ${q.a.length} asocieri.`:q.t==='order'?`Ordonează cele ${q.a.length} elemente.`:`Completează ${q.a.length} ${q.a.length===1?'răspuns':'răspunsuri'}.`;
  return `<div class="qguide ${q.t==='multi'?'multi':''}"><strong>${q.t==='multi'?'▣':'◉'} ${type}</strong>${detail?`<span>${detail}</span>`:''}</div>`;
}
function donationSection(){return `<section class="support-section" aria-labelledby="support-title"><div class="section-head"><h2 id="support-title">❤️ Susține platforma</h2><span class="support-tag">Donații voluntare</span></div><div class="support-bento"><article class="support-main"><span class="support-symbol" aria-hidden="true">♡</span><p class="eyebrow">Împreună construim mai departe</p><h3>Un gest mic.<br>Mai multe posibilități de învățare.</h3><p>Susține dezvoltarea platformei, întreținerea serverelor și crearea unor experiențe educaționale tot mai bune. Fiecare contribuție contează!</p><a class="donate-button" href="${MIA_DONATION_URL}" target="_blank" rel="noopener noreferrer" aria-label="Donează prin MIA — se deschide într-o filă nouă">Donează prin MIA <span aria-hidden="true">↗</span></a><small>Se deschide pagina MIA într-o filă nouă.</small></article><article class="support-side support-mia"><div class="mia-wordmark" aria-label="MIA Plăți Instant">MIA<span>Plăți Instant</span></div><p>Donația se face prin linkul MIA, în aplicația băncii tale.</p><span class="support-chip">Tu alegi să contribui</span></article><article class="support-side support-share"><span class="share-symbol" aria-hidden="true">↗</span><h3>Păstrează linkul</h3><p>Îl poți copia pentru mai târziu.</p><button class="copy-donation" data-new="copy-mia">Copiază linkul</button><div class="donation-copy-fallback hide" id="mia-copy-fallback"><label for="mia-link">Link MIA</label><input id="mia-link" type="url" value="${MIA_DONATION_URL}" readonly><small>Selectează și copiază manual linkul.</small></div><p id="mia-copy-status" class="copy-status" role="status" aria-live="polite"></p></article></div><p class="support-footnote">Contribuția este opțională. Învățarea rămâne accesibilă tuturor.</p></section>`}
async function copyDonationLink(){const status=$('#mia-copy-status');try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(MIA_DONATION_URL);else{const field=$('#mia-link');$('#mia-copy-fallback').classList.remove('hide');field.focus({preventScroll:true});field.select();if(!document.execCommand('copy'))throw Error('clipboard')}status.textContent='Linkul MIA a fost copiat.'}catch{$('#mia-copy-fallback')?.classList.remove('hide');status.textContent='Copierea automată nu este disponibilă. Poți copia linkul din câmpul de mai sus.'}}
// Re-rendering the current question preserves scroll and keyboard focus.
const baseView=view;
function sizeStudyMarkup(markup){
 if(!markup.includes('./study-media/'))return markup;
 return markup.replace(/<img\b[^>]*>/gi,tag=>{
  if(/\s(?:width|height)\s*=/i.test(tag))return tag;
  const dimensions=/\ssrc=["']\.\/study-media\/[a-f0-9]+-(\d+)x(\d+)\.[a-z]+["']/i.exec(tag);
  return dimensions?tag.replace(/^<img/i,`<img width="${dimensions[1]}" height="${dimensions[2]}"`):tag;
 });
}
view=function(h,c=''){
  const key=S?`q:${S.e.id}:${S.mode}:${S.i}`:AS?`a:${AS.mode}:${AS.i}:${AS.itemI}`:`page:${c}:${h.slice(0,85)}`;
  const same=key===viewKey,top=scrollY,active=document.activeElement;
  const focusData=active&&$('#main').contains(active)?{a:active.dataset.a,d:active.dataset.d,k:active.dataset.k,x:active.dataset.x}:null;
  baseView(sizeStudyMarkup(h),c);viewKey=key;applyPreferences();
  const settingsButton=$('#settingsBtn');if(settingsButton){settingsButton.hidden=!U?.year||profile?.active===false;settingsButton.textContent=U?.language==='ru'?'⚙ Настройки':'⚙ Setări'}
  if(U){const label=$('#top .t');if(label&&label.firstChild?.nodeType===3)label.firstChild.textContent='E-Examene CECMB';}
  if(!$('#page-footer')){const f=document.createElement('div');f.id='page-footer';$('.app').append(f)}$('#page-footer').innerHTML=footer();
  if(same){window.scrollTo(0,top);if(focusData){const candidates=[...$('#main').querySelectorAll('button,input,select')];const next=candidates.find(e=>!e.disabled&&['a','d','k','x'].every(k=>e.dataset[k]===focusData[k]));next?.focus({preventScroll:true})}}
  else{if(top)window.scrollTo(0,0);if(document.body.classList.contains('keyboard-input'))$('#main').focus({preventScroll:true});if(!S&&!AS&&!narrowTouchScreen.matches&&canMove())$('#main').animate([{opacity:.5,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:220,easing:'cubic-bezier(.23,1,.32,1)'})}
};
function checkpoint(persist=true){if(!U)return;if(S){if(S.mode!=='flash')readT();P.resume={type:'quiz',e:S.e.id,uids:S.e.uids||null,state:{...S,e:undefined}}}else if(AS){P.resume={type:'images',state:{...AS,ex:AS.ex.id,list:AS.list.map(x=>x.id)}}}if(persist)writeLocal()}
function touchProgress(){revision++;P._dirty=true;writeLocal();schedulePush()}
saveP=function(){checkpoint(false);touchProgress()};
schedulePush=function(){if(!U)return;if(U.guest){setSync('Previzualizare · salvat local');return}setSync(navigator.onLine?'Salvat local · sincronizare…':'Offline · salvat local');clearTimeout(SYNC_T);SYNC_T=setTimeout(pushP,650)};
let cloudBase=null,practiceResetUser=null,practiceResetCheck=null;
const practiceGeneration=data=>Number(data?._practiceReset)||0;
const practiceL=(ro,ru)=>U?.language==='ru'?ru:ro;
function clearLocalPractice(userId){
  for(const key of ['anatomy-ru-pdf1','nursing-ru','latin-ru','romanian-medical-ru','calculator-am1']){
    const storageKey='cecmb:'+key+':'+userId;
    try{
      const data=JSON.parse(localStorage.getItem(storageKey))||{};
      const bookmarks=Object.fromEntries(Object.entries(data).filter(([,q])=>q?.star||q?.pin).map(([id,q])=>[id,{...(q.star?{star:true}:{}),...(q.pin?{pin:true}:{})}]));
      if(Object.keys(bookmarks).length)localStorage.setItem(storageKey,JSON.stringify(bookmarks));
      else localStorage.removeItem(storageKey);
    }catch{}
  }
}
function applyPracticeReset(data,version,redirect=true){
  const pending=P._dirty,local=P;
  const wasPracticing=!!(S||AS||$('#main [data-calc="menu"], #main [data-ru-anatomy="theory"], #pharma-answer-form, #main [data-orl="reveal"], #main [data-orl="pick"], #main [data-orl="self"]'));
  S=null;AS=null;clearInterval(timer);timer=null;
  if(typeof calcSession!=='undefined')calcSession=null;
  if(typeof anatomyRuSession!=='undefined')anatomyRuSession=null;
  if(typeof pharmaAttempt!=='undefined')pharmaAttempt=null;
  if(typeof orlSession!=='undefined')orlSession=null;
  clearLocalPractice(U.id);
  P=Object.assign(EMPTY(),data,{_v:version,_dirty:false});
  if(pending){
    const bookmarks={prefs:local.prefs,cmbPlans:local.cmbPlans,star:[...new Set([...(local.star||[]),...(data.star||[])])],pin:[...new Set([...(local.pin||[]),...(data.pin||[])])]};
    for(const key of ['prefs','star','pin','cmbPlans']){
      if(bookmarks[key]!==undefined&&JSON.stringify(P[key])!==JSON.stringify(bookmarks[key])){
        P[key]=bookmarks[key];P._dirty=true;
      }
    }
  }
  cloudBase=data;
  revision++;
  writeLocal();
  if(P._dirty)schedulePush();else setSync(practiceL('✓ Progres sincronizat','✓ Прогресс синхронизирован'));
  if(redirect&&wasPracticing&&U.year)home();
}
const baseMerge=mergeP;
mergeP=function(a,b){
  const r=baseMerge(a,b);
  for(const k of ['prefs','resume','spaced','_events','_practiceReset'])r[k]=Object.hasOwn(a,k)?a[k]:b[k];
  r.spaced={...(b.spaced||{}),...(a.spaced||{})};
  for(const [key,remote] of Object.entries(b.spaced||{})){
    if(key.startsWith('orl:')&&remote?.at>(r.spaced[key]?.at||0))r.spaced[key]=remote;
  }
  return r;
};
pushP=function(){if(!cloud||!cloudUser||!U||U.guest||!P._dirty||!saveReady||practiceResetUser===U.id)return Promise.resolve(true);if(pushBusy)return pushBusy;
  const userId=U.id;
  pushBusy=(async()=>{try{for(let attempt=0;attempt<4&&U?.id===userId&&P._dirty;attempt++){
    const rev=revision,snapshot=JSON.parse(JSON.stringify(P));delete snapshot._dirty;delete snapshot._v;
    const {data,error}=await cloud.rpc('cecmb_sync_progress',{expected_version:P._v||0,payload:snapshot});if(error)throw error;if(U?.id!==userId)return false;
    if(practiceGeneration(snapshot)!==practiceGeneration(P))break;
    if(data.ok){P._v=data.version;P._dirty=rev!==revision;cloudBase=snapshot;writeLocal()}
    else{const remote=data.data||{},local=P,base=cloudBase||{};
      if(practiceGeneration(remote)>practiceGeneration(local)){applyPracticeReset(remote,data.version);break}
      P=mergeP(local,remote);
      // Preserve concurrent answer increments from two devices using the last read baseline.
      for(const [map,fields] of [['q',['s','c','h']],['days',['n','c']]])for(const key of new Set([...Object.keys(local[map]||{}),...Object.keys(remote[map]||{})]))for(const f of fields){P[map][key][f]=Math.max(local[map]?.[key]?.[f]||0,remote[map]?.[key]?.[f]||0,(remote[map]?.[key]?.[f]||0)+(local[map]?.[key]?.[f]||0)-(base[map]?.[key]?.[f]||0))}
      P._v=data.version;P._dirty=true;cloudBase=remote;writeLocal()}
  }setSync(P._dirty?'Salvat local · sincronizare în așteptare':'✓ Progres sincronizat');return !P._dirty}catch{setSync('Salvat local · reîncerc când revii online');clearTimeout(SYNC_T);SYNC_T=setTimeout(pushP,15000);return false}finally{pushBusy=null}})();return pushBusy;
};
async function pullCloud(){
  const userId=U.id;
  const {data,error}=await cloud.from('cecmb_progress').select('data,version').eq('user_id',userId).maybeSingle();
  if(error)throw error;
  if(U?.id!==userId)return;
  cloudBase=data?.data||{};
  saveReady=true;
  if(data&&practiceGeneration(data.data)>practiceGeneration(P))return applyPracticeReset(data.data,data.version,false);
  if(data){const local=P;P=local._dirty?mergeP(local,data.data):Object.assign(EMPTY(),data.data);P._v=data.version}
  writeLocal();if(P._dirty)schedulePush();else setSync('✓ Progres sincronizat');
}
async function checkPracticeReset(){
  if(!cloud||!cloudUser||!U||U.guest||!saveReady||!navigator.onLine||practiceResetUser===U.id||practiceResetCheck===U.id)return;
  const userId=U.id;
  practiceResetCheck=userId;
  try{
    const {data,error}=await cloud.from('cecmb_progress').select('reset:data->_practiceReset').eq('user_id',userId).maybeSingle();
    if(error||U?.id!==userId||(Number(data?.reset)||0)<=practiceGeneration(P))return;
    const snapshot=await cloud.from('cecmb_progress').select('data,version').eq('user_id',userId).maybeSingle();
    if(!snapshot.error&&U?.id===userId&&practiceGeneration(snapshot.data?.data)>practiceGeneration(P))applyPracticeReset(snapshot.data.data,snapshot.data.version);
  }catch{}finally{if(practiceResetCheck===userId)practiceResetCheck=null}
}
async function resetPractice(button){
  if(!U||U.guest||!cloudUser||!saveReady||practiceResetUser===U.id)return;
  const status=$('#practice-reset-status');
  if(!confirm(practiceL('Resetezi statistica de exersare pentru acest cont? Rezultatele, greșelile și progresul de recapitulare vor fi șterse.','Сбросить статистику тренировок для этого аккаунта? Результаты, ошибки и прогресс повторения будут удалены.')))return;
  const userId=U.id,expected=practiceGeneration(P);
  const pending=pushP();
  practiceResetUser=userId;
  button.disabled=true;
  status.textContent=practiceL('Se resetează statistica…','Статистика сбрасывается…');
  try{
    if(!await pending)throw Error('sync');
    if(U?.id!==userId)return;
    clearTimeout(SYNC_T);
    const {data,error}=await cloud.rpc('cecmb_reset_practice',{expected_reset:expected});
    if(error||practiceGeneration(data?.data)<=expected)throw error||Error('reset');
    if(U?.id!==userId)return;
    if(practiceGeneration(data.data)>practiceGeneration(P))applyPracticeReset(data.data,data.version);
    const message=practiceL('Statistica de exersare a fost resetată.','Статистика тренировок сброшена.');
    if(status.isConnected)status.textContent=message;else toast(message);
  }catch{
    if(U?.id===userId&&status.isConnected)status.textContent=practiceL('Resetarea nu a putut fi confirmată. Verifică internetul și încearcă din nou.','Не удалось подтвердить сброс. Проверьте интернет и повторите попытку.');
  }finally{
    if(practiceResetUser===userId)practiceResetUser=null;
    button.disabled=false;
    if(U?.id===userId&&P._dirty)schedulePush();
  }
}
const authText=(ro,ru)=>typeof studyRussian==='function'&&studyRussian()?ru:ro;
function authError(e,action='login'){
  const code=e?.code,message=String(e?.message||'');
  if(code==='invalid_credentials'||/invalid login/i.test(message))return authText('Verifică numele, prenumele și parola. Dacă ai ales un cod de cont, introdu-l și pe el.','Проверьте имя, фамилию и пароль. Если вы выбрали код аккаунта, введите и его.');
  if(code==='account_exists')return authText('Există deja un cont cu aceste date. Dacă e al tău, conectează-te. Pentru un cont separat, alege un cod de 4 cifre.','Аккаунт с этими данными уже есть. Войдите в свой аккаунт или выберите 4-значный код для отдельного аккаунта.');
  if(code==='weak_password')return authText('Alege o parolă mai puternică.','Выберите более надёжный пароль.');
  if(code==='name')return authText('Verifică prenumele, numele și codul de 4 cifre, dacă îl folosești.','Проверьте имя, фамилию и 4-значный код, если вы его используете.');
  if(code==='password_length')return authText('Alege o parolă de cel puțin 8 caractere, fără să fie prea lungă.','Выберите пароль длиной не менее 8 символов и без избыточной длины.');
  if(code==='rate_limit'||e?.status===429||/too many|rate limit/i.test(message))return authText('Prea multe cereri într-un timp scurt. Așteaptă înainte să încerci din nou.','Слишком много запросов. Подождите и повторите попытку.');
  return action==='signup'?authText('Înregistrarea nu s-a încheiat. Verifică internetul și încearcă din nou.','Не удалось завершить регистрацию. Проверьте подключение и повторите попытку.'):authText('Conectarea nu s-a încheiat. Verifică internetul și încearcă din nou.','Не удалось войти. Проверьте подключение и повторите попытку.');
}
function nameAccountFields(){
 const signup=authMode==='signup';
 return `<div class="form-grid"><div><label for="first-name">${authText('Prenume','Имя')}</label><input id="first-name" autocomplete="given-name" maxlength="60" required></div><div><label for="last-name">${authText('Nume','Фамилия')}</label><input id="last-name" autocomplete="family-name" maxlength="60" required></div></div>
 <label for="account-password">${authText('Parolă','Пароль')}</label><input id="account-password" type="password" autocomplete="${signup?'new-password':'current-password'}" minlength="${signup?8:1}" required>
 <details id="account-code-field"><summary>${authText('Cod de cont pentru nume identice','Код аккаунта для совпадающих имён')}</summary><label for="account-code">${authText(signup?'Alege 4 cifre dacă numele este deja folosit. Păstrează acest cod pentru conectare.':'Introdu codul de 4 cifre dacă ai ales unul la înregistrare.','Введите 4 цифры, если нужен код для различения аккаунтов.')}</label><input id="account-code" type="text" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off"></details>`;
}
async function namedAccountRequest(operation,names,password){
 const response=await fetch(SB_URL+'/functions/v1/cecmb-name-accounts',{
   method:'POST',headers:{apikey:SB_KEY,'Content-Type':'application/json'},cache:'no-store',
   signal:AbortSignal.timeout(18000),body:JSON.stringify({operation,...names,password})
 });
 const result=await response.json();
 if(!response.ok)throw Object.assign(Error('Account request'),{code:result.code,status:response.status});
 return result;
}
const CMB_SOCIAL_PAGES=[
 {name:'Facebook',icon:'f',className:'facebook',handle:'Consiliul Elevilor CMB',url:'https://www.facebook.com/profile.php?id=61584483819501',source:'https://tr.ee/ssByGeKqQn'},
 {name:'TikTok',icon:'♪',className:'tiktok',handle:'@consiliul.elevilor.cmb',url:'https://www.tiktok.com/@consiliul.elevilor.cmb',source:'https://tr.ee/qDreYQplw6'},
 {name:'Instagram',icon:'◎',className:'instagram',handle:'@consiliulelevilor.cmb',url:'https://www.instagram.com/consiliulelevilor.cmb/',source:'https://tr.ee/ozxQ1Opv61'}
];
function followCommunitySection(){
 const ru=typeof studyRussian==='function'&&studyRussian();
 return `<section class="follow-community" aria-labelledby="follow-community-title"><div class="follow-heading"><span class="eyebrow">${ru?'НАША ОБЩАЯ ИСТОРИЯ':'COMUNITATEA NOASTRĂ'}</span><h2 id="follow-community-title">${ru?'Подпишись на Совет учащихся':'Urmărește Consiliul Elevilor'}</h2><p>${ru?'Новости, события и жизнь нашего колледжа — будь с нами и вне платформы.':'Anunțuri, evenimente și viața colegiului — fii alături de noi și dincolo de platformă.'}</p></div><nav class="follow-links" aria-label="${ru?'Страницы Совета учащихся':'Paginile Consiliului Elevilor'}">${CMB_SOCIAL_PAGES.map(page=>`<a class="follow-link follow-${page.className}" href="${page.url}" data-source="${page.source}" target="_blank" rel="noopener noreferrer" aria-label="${ru?'Подписаться в':'Urmărește pe'} ${page.name} — ${ru?'откроется в новой вкладке':'se deschide într-o filă nouă'}"><span class="follow-icon" aria-hidden="true">${page.icon}</span><strong>${page.name} <span aria-hidden="true">↗</span></strong><small>${page.handle}</small></a>`).join('')}</nav><p class="follow-note">${ru?'Подписка по желанию. Ты можешь сразу войти и начать учиться.':'Urmărirea paginilor este opțională. Te poți conecta și începe învățarea imediat.'}</p></section>`;
}
entry=function(err=''){
  view(`<div class="intro"><img class="intro-logo" src="${LOGO}" alt="Emblema Colegiului de Medicină Bălți"><p class="eyebrow">Consiliul Elevilor · CMB</p><h1 class="intro-title">E-Examene CECMB</h1><p class="intro-slogan">Noi am promis, noi am făcut<br>și împreună vom reuși.</p><p class="intro-sub">Colegiul de Medicină Bălți — cea mai frumoasă comunitate.</p><button class="pill gh" type="button" data-new="demo">Explorează fără cont</button><p class="muted">În previzualizare, progresul rămâne doar în acest browser.</p>${typeof orlReleaseNotice==='function'?orlReleaseNotice():''}${followCommunitySection()}<div class="intro-form"><div class="auth-tabs" role="tablist" aria-label="Acces cont"><button data-new="auth-login" role="tab" aria-selected="${authMode==='login'}">Conectare</button><button data-new="auth-signup" role="tab" aria-selected="${authMode==='signup'}">Cont nou</button></div><h2 class="intro-hi">${authMode==='signup'?'Începe povestea ta de învățare':'Bine ai revenit!'}</h2><form id="account-form">${nameAccountFields()}<button class="pill" type="submit">${authMode==='signup'?'Creează contul':'Conectează-te'} →</button><p class="err" id="authErr" role="status">${esc(err)}</p></form><p class="muted">${authText('Contul se creează direct. Păstrează parola pentru a te putea conecta din nou.','Аккаунт создаётся сразу. Сохраните пароль для следующего входа.')}</p></div></div>`,'Bun venit');
  $('#account-form').onsubmit=submitAccount;
};
async function submitAccount(event){
 event.preventDefault();
 const form=event.target,status=form.querySelector('#authErr'),button=form.querySelector('button[type=submit]'),mode=authMode;
 if(button.disabled)return;
 if(!cloud){status.textContent=authError(null,mode);return}
 button.disabled=true;status.textContent='';
 try{
   const names=accountNameParts(form.querySelector('#first-name').value,form.querySelector('#last-name').value,form.querySelector('#account-code').value.trim());
   const password=form.querySelector('#account-password').value;
   if(!names)throw {code:'name'};
   if(new TextEncoder().encode(password).length>72)throw {code:'password_length'};
   if(mode==='signup')await namedAccountRequest('register',names,password);
   const email=await accountLoginAddress(names);
   let result=await cloud.auth.signInWithPassword({email,password});
   if(mode==='login'&&!names.code&&(result.error?.code==='invalid_credentials'||/invalid login/i.test(result.error?.message||''))){
     const session=await namedAccountRequest('legacy-login',names,password);
     result=await cloud.auth.setSession(session);
   }
   if(result.error||!result.data?.session)throw result.error||Error('Missing session');
   await enterAccount(result.data.user);
 }catch(error){
   status.textContent=authError(error,mode);
   if(error?.code==='account_exists')form.querySelector('#account-code-field').open=true;
 }finally{button.disabled=false}
}
async function enterAccount(user){cloudUser=user;saveReady=false;U={id:user.id,email:user.email,loginCode:user.app_metadata?.cecmb_login_code||'',name:user.user_metadata?.full_name||'Elev',year:null};loadP();
  try{const {data,error}=await cloud.from('cecmb_profiles').select('*').eq('id',user.id).maybeSingle();if(error)throw error;profile=data;if(data){U.name=[data.first_name,data.last_name].join(' ').trim()||U.name;U.year=data.study_year;U.program=data.study_program||'AMG';U.language=data.study_language||'ro';if(!data.active)return inactivePage()}
    await pullCloud();yearPicker(false);
  }catch{view('<div class="glass"><h1>Nu am putut încărca profilul</h1><p>Progresul local este în siguranță. Verifică conexiunea, apoi încearcă din nou.</p><button class="pill" data-new="retry-login">Reîncearcă</button><button class="pill gh" data-new="logout">Deconectare</button></div>','Conectare')}
}
function yearPicker(demo=false){const selected=U?.year||1;view(`<div class="glass"><p class="eyebrow">Spațiul tău de învățare</p><h1>În ce an studiezi?</h1><p class="hero-note">Îți arătăm disciplinele și provocările potrivite anului tău. Poți schimba anul din Setări.</p><form id="year-form"><label for="study-year">Anul de studii</label><select id="study-year" class="full-select">${[1,2,3,4,5].map(y=>`<option value="${y}" ${selected===y?'selected':''}>Anul ${y}</option>`).join('')}</select><button class="pill" type="submit">Hai să învățăm →</button><p id="year-error" class="err" role="status"></p></form></div>`,'Anul meu');$('#year-form').onsubmit=async e=>{e.preventDefault();const y=+$('#study-year').value,b=e.target.querySelector('button');b.disabled=true;try{
    if(!demo){const meta=cloudUser.user_metadata||{},names=U.name.split(' ');const p={id:U.id,first_name:profile?.first_name||meta.first_name||names[0],last_name:profile?.last_name||meta.last_name||names.slice(1).join(' '),study_year:y,active:true};const {error}=await cloud.from('cecmb_profiles').upsert(p);if(error)throw error;profile=p}
    if(U.year!==y){delete P.resume;P.daily=null}U.year=y;if(demo)localStorage.setItem('cecmb:guest',JSON.stringify(U));saveReady=true;saveP();home();
  }catch{$('#year-error').textContent='Nu am putut salva anul. Verifică conexiunea.';b.disabled=false}}}
function inactivePage(){view('<div class="glass"><p class="eyebrow">Cont în pauză</p><h1>Contul tău este dezactivat</h1><p>Progresul a fost păstrat. Reactivează contul ca să continui.</p><button class="pill" data-new="reactivate">Reactivează contul</button><button class="pill gh" data-new="logout">Ieși din cont</button></div>','Cont dezactivat')}
async function logoutAccount(){checkpoint();if(U&&!U.guest){const ok=await pushP();if(!ok&&!confirm('Progresul este salvat local, dar încă nu s-a sincronizat online. Continui deconectarea?'))return;await cloud.auth.signOut({scope:'local'})}clearTimeout(SYNC_T);clearInterval(timer);S=null;AS=null;U=null;cloudUser=null;profile=null;saveReady=false;localStorage.removeItem('cecmb:guest');P=EMPTY();entry()}
function dueQuestions(ex){const now=Date.now();return ex.q.map((_,i)=>i).filter(i=>!P.spaced?.[uidOf(ex,i)]||P.spaced[uidOf(ex,i)].due<=now).sort((a,b)=>(P.spaced?.[uidOf(ex,a)]?.due??Infinity)-(P.spaced?.[uidOf(ex,b)]?.due??Infinity))}
function resumeInfo(){
 const r=P.resume,s=r?.state;if(!s||!U)return null;
 const ex=exOf(r.type==='images'?s.ex:r.e);let title=ex?.t;
 if(r.type==='quiz'&&r.uids){if(!Array.isArray(r.uids)||!r.uids.length)return null;for(const uid of r.uids){if(typeof uid!=='string')return null;const k=uid.lastIndexOf('.'),source=exOf(uid.slice(0,k)),index=Number(uid.slice(k+1));if(!source||source.y!==U.year||!Number.isInteger(index)||!source.q?.[index])return null}title=title||'Sesiune de recapitulare'}
 else if(!ex||ex.y!==U.year)return null;
 if(!['quiz','images'].includes(r.type)||!Array.isArray(s.list)||!s.list.length||!Number.isInteger(s.i)||s.i<0||s.i>=s.list.length)return null;
 if(r.type==='quiz'){const count=r.uids?.length||ex.q?.length;if(!s.list.every(i=>Number.isInteger(i)&&i>=0&&i<count))return null}
 else if(!s.list.every(id=>ANATOMY_IMAGES.some(img=>img.id===id)))return null;
 return {title,position:s.i+1,total:s.list.length,unit:r.type==='images'?'Planșa':'Întrebarea',mode:modeName[s.mode]||'Pregătire'};
}
modeName.spaced='🌱 Repetare inteligentă';modeName.short='🪴 Pași mici';
const originalDailyButton=dailyBtn;dailyBtn=function(ids){return examsFor().some(e=>e.y===U.year&&!e.kind&&e.q.length)?originalDailyButton(ids):'<div class="path-note">Materialele pentru anul tău sunt în pregătire. Revino mai târziu.</div>'};
home=function(){if(!U?.year)return yearPicker(!!U?.guest);const exams=examsFor().filter(e=>e.y===U.year),b=best(),g=gam(),daily=dailySet(),resume=resumeInfo(),due=exams.filter(e=>!e.kind).reduce((n,e)=>n+dueQuestions(e).length,0);
  view(`<div class="glass"><p class="eyebrow">Învață în ritmul tău</p><h1 class="hero-title">Salut, <span>${esc(U.name.split(' ')[0])}</span> 👋</h1><p class="hero-note">${P.att.length?'Un pas mic astăzi. Mai multă încredere la examen.':'Începe cu câteva întrebări. Fiecare răspuns te ajută să înveți.'}</p><div class="stat"><div><b>${P.att.length}</b><small>Sesiuni încheiate</small></div><div><b>${b}%</b><small>Cel mai bun rezultat</small></div><div><b>${P.star.length}</b><small>Întrebări stelate</small></div></div></div>${resume?`<button class="study-card resume" data-new="resume"><span class="orb">↻</span><span><strong>Continuă de unde ai rămas</strong><small>${esc(resume.title)} · ${esc(resume.mode)}<br>${resume.unit} ${resume.position} din ${resume.total}</small></span><span class="arrow">→</span></button>`:''}${lvlHTML(g)}${dailyBtn(daily)}<button class="study-card" data-new="spaced-home"><span class="orb">🌱</span><span><strong>Repetare inteligentă</strong><small>${due?'Până la 10 întrebări de reluat sau de descoperit':exams.some(e=>!e.kind&&e.q.length)?'La zi! Următoarea recapitulare te așteaptă în curând':'Materialele anului tău sunt în pregătire'}</small></span><span class="arrow">→</span></button><button class="sbar" data-x="search"><span>⌕</span>Caută în disciplinele anului ${U.year}…</button><div class="section-head"><h2>Examenele tale</h2><span class="year-tag">Anul ${U.year}</span></div>${exams.some(e=>e.id==='anatomie-teorie')?'<div class="path-note"><b>La început de drum?</b> Alege Anatomie → Pași mici pentru sesiuni de 10 întrebări. Planșele practice sunt grupate separat.</div>':''}<div class="grid">${[1,2].map(s=>`<button class="tile" data-y="${U.year}" data-sem="${s}">Semestrul ${s}<small>${exams.filter(e=>e.s===s).length} ${exams.filter(e=>e.s===s).length===1?'examen disponibil':'examene disponibile'}</small></button>`).join('')}</div><div class="row"><button class="pill gh" data-go="stats">▥ Statistici</button><button class="pill gh" data-go="settings">⚙ Setări</button><button class="pill gh" data-new="logout">Ieși din cont</button></div>${donationSection()}`,'Anul '+U.year);
};
const originalMenu=examMenu;
examMenu=function(ex,note=''){if(!ex||ex.y!==U.year)return home();originalMenu(ex,note);if(!ex.kind){const grid=$('#main .grid');grid.insertAdjacentHTML('beforeend',`<button class="tile" data-new="spaced" data-eid="${ex.id}">🌱 Repetare inteligentă<small>10 întrebări · reveniri la 1, 3, 7 și 14 zile</small></button>${ex.y===1?`<button class="tile" data-new="short" data-eid="${ex.id}">🪴 Pași mici<small>Doar 10 întrebări · fără cronometru</small></button>`:''}`)}};
const originalStart=start;
start=function(ex,mode){if(ex.y!==U.year)return home();S=null;AS=null;originalStart(ex,mode);checkpoint();touchProgress()};
function startSmall(ex,mode){const list=mode==='spaced'?dueQuestions(ex).slice(0,10):shuffle(ident(ex.q.length)).slice(0,10);if(!list.length)return examMenu(ex,'Ai încheiat recapitularea de azi. Revino mâine sau alege un mod existent.');AS=null;S={e:ex,mode,exam:false,list,i:0,ans:{},chk:{},ok:{},hint:{},perm:list.map(i=>shuffle(ident(ex.q[i].o.length))),end:0};render();checkpoint();touchProgress()}
function spacedHome(){const available=examsFor().filter(e=>e.y===U.year&&!e.kind&&e.q.length),ex=available.find(e=>dueQuestions(e).length);if(ex)return startSmall(ex,'spaced');toast(available.length?'Ești la zi cu recapitularea. Revino mai târziu.':'Materialele pentru anul tău sunt în pregătire.')}
const originalRec=rec;
rec=function(id,ok,hint){originalRec(id,ok,hint);P.spaced||={};const old=P.spaced[id]||{level:0};const level=ok&&!hint?Math.min(4,old.level+1):0;const days=[0,1,3,7,14][level];P.spaced[id]={level,due:Date.now()+(days?days*864e5:10*60e3),at:Date.now()}};
const originalRender=render;
render=function(){if(!S)return;const top=scrollY,key=`q:${S.e.id}:${S.mode}:${S.i}`,same=viewKey===key;originalRender();if(!S)return;const q=S.e.q[S.list[S.i]],question=$('.qtext');question?.insertAdjacentHTML('beforebegin',questionGuide(q,S.exam));const oldHint=question?.nextElementSibling;if(oldHint?.classList.contains('msg'))oldHint.remove();
  document.querySelectorAll('.opt[data-a="pick"]').forEach(e=>{const d=+e.dataset.d,selected=q.t==='single'?S.ans[S.i]===d:(S.ans[S.i]||[]).includes(d);e.setAttribute('aria-pressed',String(selected));if(q.t==='single'||q.t==='multi'){e.dataset.choice=q.t;e.insertAdjacentHTML('beforeend','<span class="choice-mark" aria-hidden="true"></span>')}});if(S.mode!=='flash'&&S.i>0)$('#main').insertAdjacentHTML('beforeend','<button class="pill gh" data-new="previous">← Întrebarea precedentă</button>');if(same)window.scrollTo(0,top);checkpoint();touchProgress()
  document.querySelectorAll('.mrow select').forEach((e,k)=>e.setAttribute('aria-label',q.l[k]));document.querySelectorAll('.tin').forEach((e,k)=>e.setAttribute('aria-label','Răspunsul '+(k+1)));
};
const originalCheck=check;
check=function(){if(!S||S.chk[S.i])return;originalCheck();if(S?.chk[S.i])feedback(S.ok[S.i])};
const originalPick=pick,originalMatchPick=matchPick;
function activeQuestion(){return S&&viewKey===`q:${S.e.id}:${S.mode}:${S.i}`&&!S.chk[S.i]?S.e.q[S.list[S.i]]:null;}
pick=function(index){
 const question=activeQuestion(),buttons=$('#main').querySelectorAll('.opt[data-a="pick"]');
 if(!question||!buttons.length||question.t==='single'&&!S.exam)return originalPick(index);
 const i=S.i;
 if(question.t==='single')S.ans[i]=index;
 else{
  const selected=S.ans[i]||[];
  S.ans[i]=selected.includes(index)?selected.filter(choice=>choice!==index):[...selected,index];
  if(question.t==='order'&&!S.exam&&S.ans[i].length===question.a.length)return check();
 }
 for(const button of buttons){
  const choice=Number(button.dataset.d);
  const position=question.t==='single'?(S.ans[i]===choice?0:-1):S.ans[i].indexOf(choice);
  button.classList.toggle('sel',position>=0);
  button.setAttribute('aria-pressed',String(position>=0));
  if(question.t==='order')button.querySelector('b').textContent=position>=0?position+1:L(choice);
 }
 const verify=$('#main [data-a="check"]');
 if(verify)verify.disabled=question.t==='order'?S.ans[i].length!==question.a.length:!S.ans[i].length;
 saveP();
};
matchPick=function(index,value){
 const question=activeQuestion(),verify=$('#main [data-a="check"]');
 if(!question||question.t!=='match')return originalMatchPick(index,value);
 S.ans[S.i]||=question.l.map(()=>null);
 S.ans[S.i][index]=value===''?null:Number(value);
 if(verify)verify.disabled=S.ans[S.i].some(choice=>choice==null);
 saveP();
};
const originalReveal=reveal;
reveal=function(){if(!S||S.chk[S.i])return;originalReveal();sound('wrong')};
const originalFinish=finish;
finish=function(){if(!S)return;P.resume=null;originalFinish();P.resume=null;touchProgress();sound('end')};
const originalF=showF;
showF=function(){originalF();if(S){const q=S.e.q[S.list[S.i]];$('.qhead')?.insertAdjacentHTML('afterend',questionGuide(q,false));const card=$('.cc');if(card){card.setAttribute('role','button');card.tabIndex=0;card.setAttribute('aria-label',S.flip?'Ascunde răspunsul':'Arată răspunsul')}checkpoint();touchProgress()}else{P.resume=null;touchProgress()}};
const originalRate=rate;rate=function(ok){originalRate(ok);sound(ok?'ok':'wrong')};
const originalAnatCheck=anatomyPracticeCheck;
anatomyPracticeCheck=function(){if(!AS||AS.checked[AS.list[AS.i].id])return;originalAnatCheck();feedback(Object.values(AS.checked[AS.list[AS.i].id]).every(Boolean));checkpoint();touchProgress()};
const originalPractice=renderAnatomyPractice;renderAnatomyPractice=function(){originalPractice();if(AS){$('#crumb').textContent='Anatomie · '+(AS.mode==='flash'?'Repetare completă':modeName[AS.mode]||'Exersare');document.querySelectorAll('[data-anat-input]').forEach(e=>e.setAttribute('aria-label','Denumirea structurii '+e.dataset.anatInput))}checkpoint();touchProgress()};
const originalAnatExam=renderAnatomyExam;renderAnatomyExam=function(){originalAnatExam();checkpoint();touchProgress()};
const originalAnatFinish=finishAnatomyExam;finishAnatomyExam=function(){originalAnatFinish();P.resume=null;touchProgress();sound('end')};
const originalAnatEnd=finishAnatomyPractice;finishAnatomyPractice=function(){originalAnatEnd();P.resume=null;touchProgress();sound('end')};
function resumeSession(){const r=P.resume;if(!r)return home();try{if(!resumeInfo())throw Error();if(r.type==='images'){const a=r.state;AS={...a,ex:exOf(a.ex),list:a.list.map(id=>ANATOMY_IMAGES.find(i=>i.id===id)).filter(Boolean)};if(AS.ex.y!==U.year||!AS.list.length)throw Error();S=null;return AS.mode==='exam'?renderAnatomyExam():renderAnatomyPractice()}
    let ex=exOf(r.e);if(r.uids){const qs=r.uids.map(id=>{const k=id.lastIndexOf('.'),source=exOf(id.slice(0,k));if(!source||source.y!==U.year)throw Error();return source.q[+id.slice(k+1)]});ex={id:r.e,q:qs,uids:r.uids,y:U.year}}
    if(!ex||ex.y!==U.year)throw Error();S={...r.state,e:ex};AS=null;clearInterval(timer);timer=S.exam?setInterval(tick,1000):null;if(S.exam&&S.end<=Date.now())return finish();return S.mode==='flash'?showF():render();
  }catch{S=null;AS=null;clearInterval(timer);delete P.resume;touchProgress();toast('Sesiunea nu mai este disponibilă. Progresul răspunsurilor este păstrat.');home()}}
settings=function(){const p=preferences();view(`<h1>Setări</h1><p class="hero-note">Spațiul tău, în ritmul tău.</p><div class="glass"><p class="eyebrow">Contul meu</p><div class="hi">${esc(U.name)}</div>${U.loginCode?`<p class="muted">Cod de conectare ${esc(U.loginCode)}</p>`:''}<label for="settings-year">Anul de studii</label><select id="settings-year" class="full-select">${[1,2,3,4,5].map(y=>`<option value="${y}" ${U.year===y?'selected':''}>Anul ${y}</option>`).join('')}</select><button class="pill gh" data-new="change-year">Salvează anul</button>${U.guest?'<p class="muted">Previzualizare: datele rămân în acest browser. Creează un cont pentru sincronizare online.</p>':'<p class="muted" id="settings-sync">Progresul se păstrează la deconectare. Salvările offline se sincronizează când revii online.</p><button class="textbtn" data-new="sync">Sincronizează acum</button>'}</div><h2>Sunet și accesibilitate</h2><div class="glass"><div class="settings-row"><label for="pref-sound">Sunete de răspuns<small>Feedback discret pentru corect și greșit</small></label><input id="pref-sound" type="checkbox" ${p.sound?'checked':''}></div><div class="settings-row"><label for="pref-volume">Volum <span id="volume-value">${p.volume}%</span></label><input id="pref-volume" type="range" min="0" max="100" value="${p.volume}"></div><button class="textbtn" data-new="sound-test">♫ Ascultă un exemplu</button><div class="settings-row"><label for="pref-motion">Animații<small>Respectă și setarea de mișcare redusă a dispozitivului</small></label><input id="pref-motion" type="checkbox" ${p.motion?'checked':''}></div><div class="settings-row"><label for="pref-large">Text mai mare<small>Mai ușor de citit întrebările și variantele</small></label><input id="pref-large" type="checkbox" ${p.large?'checked':''}></div></div><h2>Datele tale</h2><div class="glass"><button class="pill gh" data-new="export">Descarcă progresul</button>${U.guest?'':`<button class="pill gh" data-new="deactivate">Dezactivează contul</button><p class="muted">O pauză reversibilă: progresul rămâne salvat. Poți reactiva contul la următoarea conectare.</p>`}</div>${U.guest?'':`<div class="glass danger-zone"><h2>Ștergere permanentă</h2><p class="muted">Contul și progresul online vor fi șterse. Exportă progresul înainte, dacă vrei o copie.</p><label for="delete-password">Parola contului</label><input id="delete-password" type="password" autocomplete="current-password"><label for="delete-confirm">Scrie ȘTERGE</label><input id="delete-confirm" autocomplete="off"><button class="pill r" data-new="delete">Șterge definitiv contul</button><p class="err" id="delete-error" role="status"></p></div>`}<button class="pill gh" data-go="home">← Acasă</button>`,'Setări')};
async function deleteOwnAccount(button){const err=$('#delete-error');if($('#delete-confirm').value.trim()!=='ȘTERGE'||!$('#delete-password').value){err.textContent='Introdu parola și scrie ȘTERGE pentru a confirma.';return}button.disabled=true;try{const {error}=await cloud.auth.signInWithPassword({email:U.email,password:$('#delete-password').value});if(error)throw error;const {data,error:delError}=await cloud.functions.invoke('cecmb-delete-account',{body:{confirm:'STERGE'}});if(delError||!data?.ok)throw delError||Error();const id=U.id;clearTimeout(SYNC_T);localStorage.removeItem('cmb:p:'+id);await cloud.auth.signOut({scope:'local'});U=null;S=null;AS=null;cloudUser=null;P=EMPTY();entry('Contul a fost șters.')}catch{err.textContent='Ștergerea nu s-a încheiat. Verifică parola și conexiunea.';button.disabled=false}}
document.body.addEventListener('change',e=>{if(!e.target.id.startsWith('pref-'))return;const p={...preferences()};p.sound=$('#pref-sound').checked;p.volume=+$('#pref-volume').value;p.motion=$('#pref-motion').checked;p.large=$('#pref-large').checked;P.prefs=p;$('#volume-value').textContent=p.volume+'%';applyPreferences();saveP()});
document.body.addEventListener('input',e=>{if(e.target.id==='pref-volume')$('#volume-value').textContent=e.target.value+'%';if(U&&(e.target.matches('.tin,[data-anat-input],[data-anat-exam-input]'))){checkpoint();touchProgress()}});
document.body.addEventListener('keydown',e=>{if(e.target.matches('.cc')&&['Enter',' '].includes(e.key)){e.preventDefault();S.flip=!S.flip;showF()}});
// Capture navigation to save the full current session before the legacy handler runs.
document.body.addEventListener('click',e=>{const b=e.target.closest('button,[data-go]');if(!b)return;if(b.dataset.go==='home'){checkpoint();S=null;AS=null;clearInterval(timer)}if(b.dataset.anatAction==='exit'){checkpoint();AS=null}if(b.dataset.ex){const ex=exOf(b.dataset.ex);if(ex&&ex.y!==U?.year){e.stopImmediatePropagation();home()}}},true);
document.body.addEventListener('click',async e=>{const b=e.target.closest('[data-new]');if(!b)return;const action=b.dataset.new;
  try{switch(action){
    case 'copy-mia':return copyDonationLink();
    case 'auth-login':authMode='login';return entry();case 'auth-signup':authMode='signup';return entry();
    case 'demo':U={id:'cecmb-demo',name:'Viitor coleg',email:'Previzualizare fără cont',guest:true,year:null};loadP();return yearPicker(true);
    case 'retry-login':return enterAccount(cloudUser);case 'logout':return logoutAccount();
    case 'resume':return resumeSession();case 'spaced-home':return spacedHome();case 'spaced':case 'short':return startSmall(exOf(b.dataset.eid),action);
    case 'previous':if(S&&S.i>0){readT();S.i--;render()}return;
    case 'sound-test':return sound('ok');case 'sync':await pushP();return toast(P._dirty?'Progresul este local; sincronizarea va fi reîncercată.':'Progres sincronizat.');
    case 'reset-practice':return await resetPractice(b);
    case 'change-year':{const y=+$('#settings-year').value;if(!U.guest){const {error}=await cloud.from('cecmb_profiles').update({study_year:y}).eq('id',U.id);if(error)throw error}if(y!==U.year){U.year=y;S=null;AS=null;P.resume=null;P.daily=null;clearInterval(timer);saveP()}if(U.guest)localStorage.setItem('cecmb:guest',JSON.stringify(U));toast('Anul de studii a fost salvat.');return home()}
    case 'deactivate':{if(!confirm('Dezactivezi contul? Progresul rămâne salvat și îl poți reactiva la conectare.'))return;if(!await pushP())return toast('Așteaptă sincronizarea înainte de dezactivare.');const {error}=await cloud.from('cecmb_profiles').update({active:false}).eq('id',U.id);if(error)throw error;return logoutAccount()}
    case 'reactivate':{const {error}=await cloud.from('cecmb_profiles').update({active:true}).eq('id',U.id);if(error)throw error;return enterAccount(cloudUser)}
    case 'delete':return deleteOwnAccount(b);
    case 'export':{checkpoint();const blob=new Blob([JSON.stringify({platform:'E-Examene CECMB',date:new Date().toISOString(),progress:P},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='progres-cecmb.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return}
  }}catch{toast('Acțiunea nu s-a încheiat. Verifică conexiunea și încearcă din nou.')}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&U){checkpoint();touchProgress();pushP()}else if(!document.hidden)checkPracticeReset()});
window.addEventListener('online',()=>{checkPracticeReset();pushP()});
window.addEventListener('storage',event=>{
  if(!U||U.guest||event.key!=='cmb:p:'+U.id||!event.newValue)return;
  try{const {_v,_dirty,...data}=JSON.parse(event.newValue);if(practiceGeneration(data)>practiceGeneration(P))applyPracticeReset(data,_v)}catch{}
});
window.addEventListener('pagehide',checkpoint);
document.body.insertAdjacentHTML('afterbegin','<a class="skip-link" href="#main">Sari la conținut</a>');
$('#main').tabIndex=-1;
if($('#top .t'))$('#top .t').childNodes.forEach(n=>{if(n.nodeType===3)n.textContent='E-Examene CECMB'});
if($('#homeBtn'))$('#homeBtn').setAttribute('aria-label','Pagina principală');
async function initEnhanced(){if(!cloud)return entry();cloud.auth.onAuthStateChange((event)=>{if(event==='PASSWORD_RECOVERY'){recovering=true;setTimeout(passwordRecovery,0)}if(event==='SIGNED_OUT'&&cloudUser){cloudUser=null;U=null;S=null;AS=null;clearInterval(timer);P=EMPTY();entry()}});const {data,error}=await cloud.auth.getSession();if(recovering)return passwordRecovery();if(!error&&data.session)return enterAccount(data.session.user);let guest;try{guest=JSON.parse(localStorage.getItem('cecmb:guest'))}catch{}if(guest?.guest){U=guest;loadP();home();setSync('Previzualizare · salvat local');return}entry()}
function passwordRecovery(){view('<div class="glass"><h1>Alege o parolă nouă</h1><form id="reset-form"><label for="new-password">Parolă nouă (minimum 8 caractere)</label><input type="password" id="new-password" minlength="8" autocomplete="new-password" required><button class="pill" type="submit">Salvează parola</button><p class="err" id="reset-error" role="status"></p></form></div>','Resetare parolă');$('#reset-form').onsubmit=async e=>{e.preventDefault();const {error}=await cloud.auth.updateUser({password:$('#new-password').value});if(error)return $('#reset-error').textContent=authError(error);const {data}=await cloud.auth.getUser();recovering=false;if(data.user)enterAccount(data.user)}}
initEnhanced().catch(()=>entry('Conectarea nu a putut fi verificată. Încearcă din nou.'));
