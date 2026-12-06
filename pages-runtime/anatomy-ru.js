/* Shared Russian-language practice for AMG. Anatomy plates are exclusive to year 1. */
const anatomyRuTitles={
 theory:'Анатомия и физиология человека — теоретическая часть',
 plates:'Анатомия — практическая часть',
};
const anatomyRuModes=[
 ['ordered','📘 По порядку'],['random','🔀 В случайном порядке'],
 ['short','🪴 10 вопросов'],['wrong','🎯 Работа над ошибками'],
 ['star','⭐ Избранное'],['flash','🃏 Карточки'],['exam','📝 Пробный экзамен'],
];
const anatomyRuAccess=()=>U?.year===1&&(U.program||'AMG')==='AMG'&&U.language==='ru';
const romanianMedicalBank=EXAMS.find(ex=>ex.id==='romana');
const anatomyRuTheory={
 1:{title:anatomyRuTitles.theory,questions:ANATOMY_RU_QUESTIONS,progressKey:'anatomy-ru-pdf1'},
 2:{evaluationId:'amg2-nursing',title:'Генеральный нурсинг',questions:NURSING_RU_QUESTIONS,progressKey:'nursing-ru',scope:'Смешанная форма · компьютерная часть + устная практическая часть. Здесь можно подготовиться к компьютерной части.'},
 3:typeof LATIN_RU_QUESTIONS!=='undefined'&&{evaluationId:'amg3-latin',title:'Латинский язык с медицинской терминологией',questions:LATIN_RU_QUESTIONS,progressKey:'latin-ru',scope:'Электронная форма · выбор ответа, сопоставление и заполнение рецептурных формул. Для заданий 21–220 использован ключ из учебного документа. Рецепты приведены как языковые упражнения.'},
 4:romanianMedicalBank&&{evaluationId:'amg4-romanian',title:'Румынский язык с медицинской терминологией',questions:romanianMedicalBank.q,progressKey:'romanian-medical-ru',scope:'Электронная форма · задания на румынском языке.',questionLanguage:'ro'}
};
const anatomyRuCurrent=()=>U&&((U.program||'AMG')==='AMG'&&U.language==='ru')?anatomyRuTheory[U.year]:null;
const anatomyRuBack='<button class="pill gh" data-ru-anatomy="back">← К списку работ</button>';
const anatomyRuMenuBack='<button class="pill gh" data-ru-anatomy="theory">← К режимам подготовки</button>';
let anatomyRuSession=null;
let anatomyRuFigureLoad=null;
let anatomyRuFigureRequest=0;

function anatomyRuProgress(){
 try{return JSON.parse(localStorage.getItem('cecmb:'+anatomyRuCurrent().progressKey+':'+U.id))||{};}catch{return {};}
}
function anatomyRuUpdate(n,change){
 const progress=anatomyRuProgress();
 progress[n]={...progress[n],...change};
 try{localStorage.setItem('cecmb:'+anatomyRuCurrent().progressKey+':'+U.id,JSON.stringify(progress));}catch{}
}
function anatomyRuMenu(message=''){
 const theory=anatomyRuCurrent();
 if(!theory)return;
 anatomyRuSession=null;
 const progress=anatomyRuProgress();
 view(`<h1>${theory.title}</h1>
 <p class="hero-note">${theory.questions.length} вопросов · ${U.year} курс · 1 семестр</p>
 ${theory.scope?`<p class="path-note">${theory.scope}</p>`:''}
 <p class="path-note">В пробном экзамене правильные ответы видны после сдачи. Прогресс и избранное сохраняются в этом браузере.</p>
 ${message?`<p role="status">${esc(message)}</p>`:''}
 <div class="grid">${anatomyRuModes.map(([id,title])=>{
  const note=id==='exam'?Math.min(110,theory.questions.length)+' вопросов · проверка в конце':
   id==='star'?theory.questions.filter(q=>progress[q.n]?.star).length+' в избранном':
   id==='wrong'?theory.questions.filter(q=>progress[q.n]?.result==='wrong').length+' для повторения':'';
  return `<button class="tile" data-ru-anatomy="start" data-mode="${id}">${title}${note?`<small>${note}</small>`:''}</button>`;
 }).join('')}</div>
 <div class="glass"><label for="anatomy-ru-search">🔎 Поиск по номеру или тексту вопроса</label><input id="anatomy-ru-search" type="search" autocomplete="off"><div id="anatomy-ru-results"></div></div>${anatomyRuBack}`,theory.title);
}

function anatomyRuStart(mode,n){
 const theory=anatomyRuCurrent();
 if(!theory)return;
 const questions=theory.questions;
 const progress=anatomyRuProgress();
 let list;
 if(mode==='single')list=questions.filter(q=>q.n===n);
 else if(mode==='star')list=questions.filter(q=>progress[q.n]?.star);
 else if(mode==='wrong')list=questions.filter(q=>progress[q.n]?.result==='wrong');
 else if(mode==='random'||mode==='flash')list=shuffle(questions.slice());
 else if(mode==='short'||mode==='exam')list=shuffle(questions.slice()).slice(0,mode==='exam'?110:10);
 else list=questions;
 if(!list.length)return anatomyRuMenu('В этом режиме пока нет вопросов.');
 const orders={};
 for(const q of list){
  if(q.t==='text')continue;
  const sequence=U.year===2&&q.t==='order'||theory.progressKey==='latin-ru'&&q.t==='match';
  if(!sequence&&(mode==='ordered'||mode==='single'))continue;
  const indexes=ident(q.o.length),order=shuffle(indexes.slice());
  if(sequence&&(order.every((x,i)=>x===indexes[i])||order.every((x,i)=>x===q.a[i])))order.push(order.shift());
  orders[q.n]=order;
 }
 anatomyRuSession={theory,mode,list,index:0,review:mode!=='exam',shown:false,answers:{},results:{},orders};
 anatomyRuQuestion();
}

const anatomyRuTextComplete=(q,answers)=>q.a.every((_,i)=>!!answers?.[i]?.trim());

function anatomyRuQuestion(keepPosition=false){
 const session=anatomyRuSession;
 if(!session||session.theory!==anatomyRuCurrent())return;
 const top=keepPosition?window.scrollY:0;
 const originalOpen=keepPosition&&$('#ru-question-original')?.open;
 const q=session.list[session.index];
 const star=!!anatomyRuProgress()[q.n]?.star;
 const last=session.index===session.list.length-1;
 const order=session.orders[q.n]||ident(q.o.length);
 const selected=session.answers[q.n];
 const locked=session.shown||session.mode==='exam'&&session.review;
 const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
 const disabled=locked?'disabled':'';
 const complete=q.t==='text'?anatomyRuTextComplete(q,selected):q.t==='single'?Number.isInteger(selected):q.t==='match'?q.l.every((_,i)=>Number.isInteger(selected?.[i])):q.t==='order'?selected?.length===q.o.length:!!selected?.length;
 const kind={single:'Один правильный ответ',multi:'Несколько правильных ответов',match:'Установите соответствие',order:'Установите порядок',text:'Заполните пропуски'}[q.t];
 const choice=q.t==='single'||q.t==='multi';
 const language=session.theory.questionLanguage?` lang="${session.theory.questionLanguage}"`:'';
 const optionMedia=(i,k)=>q.optionImages?`<img src="${q.optionImages[i]}" alt="Изображение ${letters[k]}" width="160" style="max-width:100%;height:auto;display:block" decoding="async">`:esc(q.o[i]);
 const options=q.t==='text'?q.a.map((_,i)=>`<label class="mrow"><span>Пропуск [${i+1}]</span><input data-ru-text="${i}" lang="la" value="${esc(selected?.[i]||'')}" maxlength="180" autocomplete="off" autocapitalize="none" spellcheck="false" ${locked?'readonly':''}></label>`).join('')
 :q.t==='match'?q.l.map((value,k)=>`<label class="mrow"><span${language}>${esc(value)}</span><select data-ru-match="${k}" ${disabled}><option value="">— выберите —</option>${order.map((i,j)=>`<option value="${i}"${language} ${selected?.[k]===i?'selected':''}>${letters[j]}) ${esc(q.o[i])}</option>`).join('')}</select></label>`).join('')
 :order.map((i,k)=>{
  const position=Array.isArray(selected)?selected.indexOf(i):-1;
  const active=selected===i||position>=0;
  const state=choice?cls(q,ident(q.o.length),selected,i,locked):active?'sel':'';
  return `<button class="opt ${state}" ${choice?`data-choice="${q.t}"`:''} aria-pressed="${active}" data-ru-anatomy="pick" data-index="${i}" ${disabled}><b>${q.t==='order'&&active?position+1:letters[k]}</b><span${language}>${optionMedia(i,k)}</span>${choice?'<span class="choice-mark" aria-hidden="true"></span>':''}</button>`;
 }).join('');
 const correct=judge(q,ident(q.o.length),selected);
 const answer=q.t==='text'?q.a.map((values,i)=>`[${i+1}] ${values[0]}`).join('\n'):q.t==='single'?q.o[q.a]:q.t==='match'?q.l.map((l,i)=>l+' → '+q.o[q.a[i]]).join('\n'):q.a.map(i=>q.optionImages?'Изображение '+letters[order.indexOf(i)]:q.o[i]).join(q.t==='order'?' → ':'\n');
 const result=locked?`<div class="fb ${correct?'ok':'bad'}" role="status" style="white-space:pre-line">${correct?'Верно ✓':`Правильный ответ: ${esc(answer)}`}</div>`:'';
 let actions='';
 if(locked||!session.review)actions=`<button class="pill" data-ru-anatomy="advance">${last?(session.review?'Завершить':'Сдать экзамен'):'Следующий вопрос'}</button>`;
 else actions=`${session.mode!=='flash'&&q.t!=='single'&&q.t!=='order'?'<button class="pill g" data-ru-anatomy="check" '+(complete?'':'disabled')+'>Проверить</button>':''}<button class="pill gh" data-ru-anatomy="show">💡 Показать правильный ответ</button>`;
 const caseBlock=q.caseImage?`<figure class="nursing-figure"><img style="height:auto" src="${q.caseImage}" alt="${esc(q.case)}" decoding="async"></figure>`:'';
 const source=q.original?`<details class="glass" id="ru-question-original" ${originalOpen?'open':''}><summary>Оригинал задания</summary>${q.original.map(src=>`<figure class="nursing-figure"><img style="height:auto" src="${src}" alt="" loading="lazy" decoding="async"></figure>`).join('')}</details>`:'';
 view(`<div class="bar"><i style="width:${session.index/session.list.length*100}%"></i></div><div class="qhead"><span class="badge">№ ${q.n} · ${session.index+1}/${session.list.length}</span><button class="star ${star?'on':''}" aria-pressed="${star}" aria-label="В избранное" data-ru-anatomy="star">★</button></div>
 <div class="qguide ${q.t==='multi'?'multi':''}"><strong>${q.t==='multi'?'▣':'◉'} ${kind}</strong></div><p class="qtext"${language}>${esc(q.s)}</p>${q.img?`<img class="qimg" src="${esc(q.img)}" alt="Материал к вопросу № ${q.n}">`:''}${caseBlock}${options}${result}${actions}${source}${anatomyRuMenuBack}`,session.theory.title);
 if(keepPosition)window.scrollTo(0,top);
}
function anatomyRuCheck(reveal=false){
 const s=anatomyRuSession,q=s.list[s.index];
 if(s.shown||!s.review||s.mode==='exam')return;
 const selected=s.answers[q.n];
 const correct=judge(q,ident(q.o.length),selected);
 if(!reveal||selected!=null){
  s.results[q.n]=correct?'correct':'wrong';
  anatomyRuUpdate(q.n,{result:s.results[q.n]});
 }
 s.shown=true;anatomyRuQuestion(true);
 if(!reveal)feedback(correct);
}
function anatomyRuAdvance(){
 const s=anatomyRuSession;
 if(s.index+1<s.list.length){s.index++;s.shown=false;return anatomyRuQuestion();}
 if(!s.review){
  for(const q of s.list){
   const correct=judge(q,ident(q.o.length),s.answers[q.n]);
   s.results[q.n]=correct?'correct':'wrong';
   anatomyRuUpdate(q.n,{result:s.results[q.n]});
  }
  return anatomyRuResult(true);
 }
 return anatomyRuResult();
}
function anatomyRuResult(canReview=false){
 const s=anatomyRuSession;
 const total=s.list.length,correct=s.list.filter(q=>s.results[q.n]==='correct').length;
 const percent=Math.round(correct/total*100);
 view(`<section class="glass"><h1>Результат теста</h1><p class="hi">${percent}%</p><p class="hi">Оценка: ${grade(percent)} из 10</p><p>Правильных ответов: ${correct} из ${total}</p></section>
 ${canReview?'<button class="pill" data-ru-anatomy="review">Посмотреть ответы</button>':''}${anatomyRuMenuBack}`,s.theory.title);
}

function anatomyRuLoadFigures(){
 if(window.anatomyRuFigures)return Promise.resolve(window.anatomyRuFigures);
 if(!anatomyRuFigureLoad)anatomyRuFigureLoad=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  const prefix=location.protocol==='file:'&&!location.pathname.includes('/public/')?'./public/':'./';
  script.src=prefix+'anatomie-ru-planse.js';
  script.onload=()=>{if(window.anatomyRuFigures?.length===35)resolve(window.anatomyRuFigures);else reject(Error('Invalid figure list'));};
  script.onerror=()=>reject(Error('Figure load failed'));
  document.head.append(script);
 }).catch(error=>{anatomyRuFigureLoad=null;throw error;});
 return anatomyRuFigureLoad;
}
async function anatomyRuPlates(index=0){
 if(!anatomyRuAccess())return;
 const ticket=++anatomyRuFigureRequest;
 view(`<h1>${anatomyRuTitles.plates}</h1><p id="anatomy-ru-plate-status" role="status">Загрузка изображений…</p>${anatomyRuBack}`,anatomyRuTitles.plates);
 try{
  const figures=await anatomyRuLoadFigures();
  if(ticket!==anatomyRuFigureRequest||!anatomyRuAccess()||!$('#anatomy-ru-plate-status'))return;
  view(`<h1>${anatomyRuTitles.plates}</h1>
   <p class="path-note">Назовите структуры по номерам на рисунке. В документе нет отдельного ключа к изображениям.</p>
   <label for="anatomy-ru-plate-select">Выберите изображение</label>
   <select id="anatomy-ru-plate-select" class="full-select">${figures.map((_,i)=>`<option value="${i}" ${i===index?'selected':''}>Рисунок ${i+1} из ${figures.length}</option>`).join('')}</select>
   <figure class="nursing-figure"><img style="height:auto;max-height:75vh" src="${figures[index]}" alt="Анатомический рисунок ${index+1}"></figure>
   <div class="row"><button class="pill gh" data-ru-anatomy="plate" data-index="${index-1}" ${!index?'disabled':''}>← Предыдущий</button><button class="pill" data-ru-anatomy="plate" data-index="${index+1}" ${index===figures.length-1?'disabled':''}>Следующий →</button></div>${anatomyRuBack}`,anatomyRuTitles.plates);
 }catch{
  const status=$('#anatomy-ru-plate-status');
  if(status&&anatomyRuAccess()&&ticket===anatomyRuFigureRequest){
   status.textContent='Не удалось загрузить изображения.';
   status.insertAdjacentHTML('afterend','<button class="pill" data-ru-anatomy="plates">Повторить загрузку</button>');
  }
 }
}

document.body.addEventListener('input',event=>{
 const theory=anatomyRuCurrent();
 if(!theory)return;
 const slot=event.target.dataset.ruText,session=anatomyRuSession;
 if(slot!==undefined&&session?.theory===theory&&!session.shown&&!(session.mode==='exam'&&session.review)){
  const q=session.list[session.index];
  if(q.t!=='text')return;
  const answers=session.answers[q.n]||=(q.a.map(()=>''));
  answers[Number(slot)]=event.target.value;
  const check=$('#main [data-ru-anatomy="check"]');
  if(check)check.disabled=!anatomyRuTextComplete(q,answers);
  return;
 }
 if(event.target.id!=='anatomy-ru-search')return;
 const query=event.target.value.trim().toLocaleLowerCase('ru');
 const matches=query?theory.questions.filter(q=>/^\d+$/.test(query)?q.n===Number(query):`${q.s} ${q.case||''}`.toLocaleLowerCase('ru').includes(query)):[];
 $('#anatomy-ru-results').innerHTML=query?(matches.slice(0,40).map(q=>`<button class="tile" data-ru-anatomy="item" data-number="${q.n}">№ ${q.n}<small>${esc(q.s)}</small></button>`).join('')||'<p>Ничего не найдено.</p>'):'';
});
document.body.addEventListener('change',event=>{
 if(!anatomyRuCurrent())return;
 if(event.target.id==='anatomy-ru-plate-select')return anatomyRuPlates(Number(event.target.value));
 const k=event.target.dataset.ruMatch,s=anatomyRuSession;
 if(k===undefined||!s||s.theory!==anatomyRuCurrent()||s.shown||s.mode==='exam'&&s.review)return;
 const q=s.list[s.index];
 (s.answers[q.n]||=q.l.map(()=>null))[Number(k)]=event.target.value===''?null:Number(event.target.value);
 anatomyRuQuestion(true);
});
document.body.addEventListener('click',event=>{
 const b=event.target.closest('[data-ru-anatomy]');
 if(!b||!anatomyRuCurrent())return;
 const {ruAnatomy:action}=b.dataset;
 if(action==='back'){anatomyRuSession=null;return sem(U.year,1);}
 if(action==='theory')return anatomyRuMenu();
 if(action==='plates'||action==='plate')return anatomyRuPlates(Number(b.dataset.index||0));
 if(action==='start')return anatomyRuStart(b.dataset.mode);
 if(action==='item')return anatomyRuStart('single',Number(b.dataset.number));
 const s=anatomyRuSession;
 if(!s||s.theory!==anatomyRuCurrent())return;
 if(action==='review'&&s.mode==='exam'&&!s.review&&Object.keys(s.results).length===s.list.length){
  s.review=true;s.index=0;return anatomyRuQuestion();
 }
 const q=s.list[s.index];
 if(action==='show'||action==='check')return anatomyRuCheck(action==='show');
 if(action==='pick'&&!s.shown&&!(s.mode==='exam'&&s.review)){
  const i=Number(b.dataset.index);
  if(q.t==='single')s.answers[q.n]=i;
  else {const a=s.answers[q.n]||[];s.answers[q.n]=a.includes(i)?a.filter(v=>v!==i):[...a,i];}
  if(s.review&&s.mode!=='flash'&&(q.t==='single'||q.t==='order'&&s.answers[q.n].length===q.o.length))return anatomyRuCheck();
  return anatomyRuQuestion(true);
 }
 if(action==='advance')return anatomyRuAdvance();
 if(action==='star'){
  const on=!anatomyRuProgress()[q.n]?.star;
  anatomyRuUpdate(q.n,{star:on});
  b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));return;
 }

});
