/* Publication state stays separate from the curriculum: placeholders contain no questions. */
function evaluationRows(program,year,semester=1){
 const planned=semester===1?EVALUATION_PLAN.items.filter(x=>x.program===program&&x.year===year):[];
 const linked=new Set(planned.flatMap(x=>x.banks));
 const extra=program==='AMG'?EXAMS.filter(ex=>ex.y===year&&ex.s===semester&&!ex.retiredAMG&&!linked.has(ex.id)).map(ex=>({id:'existing-'+ex.id,program,year,category:'existing',format:'unspecified',ro:ex.t,ru:ex.id==='anatomie-imagini'?'Анатомия — практическая часть':ex.id==='anatomie-teorie'?'Анатомия — теоретическая часть':ex.t,banks:[ex.id]})):[];
 const written=program==='AMG'&&year===2&&semester===1&&typeof pharmaMenu==='function'&&!studyRussian()
  ?[{id:'amg2-pharmacology',program,year,category:'exam',format:'written',ro:'Farmacologie',banks:[]}]
  :[];
 const language=studyRussian()?'ru':'ro';
 return [...planned.filter(row=>!row.language||row.language===language),...written,...extra];
}
const evaluationTitle=row=>studyRussian()?(row.ru||row.ro):row.ro;
const evaluationFormat=row=>row.format==='mixed'?studyText('Formă mixtă · probă la calculator + probă practică orală','Смешанная форма · компьютерная часть + устная практическая часть'):row.format==='electronic'?studyText('Formă electronică · probă la calculator','Электронная форма · компьютерная часть'):studyText('Material publicat anterior · forma nu este precizată în PDF','Ранее добавленные материалы · форма не указана в PDF');
function evaluationScope(row){return row.format==='mixed'?`<p class="path-note">${studyText('Evaluarea include o probă la calculator, cu itemi teoretici și practici, și o probă practică orală. Platforma oferă pregătire doar pentru proba la calculator. Proba orală se susține separat, la colegiu.','Оценивание включает компьютерную часть с теоретическими и практическими заданиями и устную практическую часть. Платформа готовит только к компьютерной части. Устная часть проводится отдельно в колледже.')}</p>`:''}
function evaluationBanks(row){return !studyRussian()&&row.program===(U.program||'AMG')?row.banks.map(exOf).filter(Boolean):[]}
const evaluationCoverage=row=>row.id==='am1-nursing'?'<p class="path-note">Banca disponibilă acoperă Nursing general. Materialele dedicate părții de Nursing specific sunt în lucru.</p>':'';
function evaluationDocument(row){
 if(row.format==='support')return !studyRussian()&&row.program===(U.program||'AMG')?row.document:null;
 return studyHasExams()&&row.program===(U.program||'AMG')?row.document:null;
}
function evaluationDocumentHref(pdf){
 const prefix=location.protocol==='file:'&&!location.pathname.includes('/public/')?'./public/':'./';
 return esc(prefix+pdf.file);
}
function evaluationDocumentLinks(pdf,label='Deschide PDF-ul original ↗'){
 const href=evaluationDocumentHref(pdf);
 return `<div class="row"><a class="pill gh" href="${href}" target="_blank" rel="noopener noreferrer">${esc(label)}</a><a class="pill gh" href="${href}" download>Descarcă PDF-ul</a></div>`;
}
const nursingGeneralDocuments=[
 {bank:'nursing-general-teorie',title:'Itemi teoretici',file:'nursing-general-itemi-teoretici.pdf'},
 {bank:'nursing-general-practica',title:'Situații practice',file:'nursing-general-proba-practica.pdf'},
];
function evaluationNursingDocuments(row,bank=''){
 if(row?.id!=='amg2-nursing'||studyRussian())return '';
 if(row.document)return bank?'':`<section class="glass"><h2>Material PDF</h2><p>${esc(row.document.title)}</p>${evaluationDocumentLinks(row.document)}</section>`;
 const documents=bank?nursingGeneralDocuments.filter(pdf=>pdf.bank===bank):nursingGeneralDocuments;
 if(!documents.length)return '';
 return `<section class="glass" aria-labelledby="nursing-documents-heading"><h2 id="nursing-documents-heading">Materiale PDF</h2>${documents.map(pdf=>{
  const href=evaluationDocumentHref(pdf),title=esc(pdf.title);
  return `<h3>${title}</h3><div class="row"><a class="pill gh" href="${href}" target="_blank" rel="noopener noreferrer" aria-label="Deschide PDF: ${title}">Deschide PDF ↗</a><a class="pill gh" href="${href}" download aria-label="Descarcă PDF: ${title}">Descarcă PDF</a></div>`;
 }).join('')}</section>`;
}
function evaluationRussianAnatomy(row){
 if(typeof anatomyRuAccess!=='function'||!anatomyRuAccess())return '';
 if(row.id==='existing-anatomie-teorie')return 'theory';
 if(row.id==='existing-anatomie-imagini')return 'plates';
 return '';
}
function evaluationRussianTheory(row){
 if(row.program!=='AMG'||(U?.program||'AMG')!=='AMG'||!studyRussian()||typeof anatomyRuTheory==='undefined')return null;
 const theory=anatomyRuTheory[row.year];
 return theory?.evaluationId===row.id?theory:null;
}
function evaluationStatus(row){if(row.id==='am1-computer'&&typeof calcMenu==='function')return CALCULATOR_AM_QUESTIONS.length+' exerciții interactive';if(typeof orlEvaluation==='function'&&orlEvaluation(row))return ORL_ITEMS.length+' întrebări interactive';if(row.format==='written')return PHARMACOLOGY_TICKETS.length+' de bilete rezolvate';const theory=evaluationRussianTheory(row);if(theory)return theory.questions.length+' вопросов · автоматическая проверка';if(evaluationRussianAnatomy(row))return 'Материалы доступны';return evaluationBanks(row).length||evaluationDocument(row)?studyText('Materiale pentru calculator disponibile','Материалы для компьютерной части доступны'):studyText('În lucru','В разработке')}
function evaluationTiles(rows,semester=1){return rows.map(row=>{
 const part=evaluationRussianAnatomy(row);
 const detail=row.format==='support'?'Suport teoretic · PDF':row.format==='written'?'Probă orală':part==='theory'?'297 вопросов · автоматическая проверка':part==='plates'?'35 рисунков из документа':evaluationFormat(row);
 return `<button class="tile" data-evaluation="open" data-evaluation-id="${esc(row.id)}" data-evaluation-year="${row.year}" data-evaluation-semester="${semester}"><strong>${esc(evaluationTitle(row))}</strong><small>${detail}</small>${row.format==='support'?'':`<small>${evaluationStatus(row)}</small>`}</button>`;
}).join('')}
function evaluationYear(year){
 if(!U||!studyYears(U.program).includes(Number(year)))return;
 view(`<h1>${studyText('Anul','Курс')} ${year} · ${esc(U.program||'AMG')}</h1><div class="grid">${[1,2].map(s=>`<button class="tile" data-evaluation="semester" data-evaluation-year="${year}" data-evaluation-semester="${s}">${studyText('Semestrul','Семестр')} ${s}<small>${evaluationRows(U.program||'AMG',Number(year),s).length} ${studyText('evaluări în structură','оценочных работ в плане')}</small></button>`).join('')}</div><button class="pill gh" data-study="home">${studyText('← Acasă','← На главную')}</button>`,studyText('Structura evaluărilor','Структура оценивания'));
}
sem=function(year,semester){
 if(!U||!studyYears(U.program).includes(Number(year)))return;
 const rows=evaluationRows(U.program||'AMG',Number(year),Number(semester));
 view(`<h1>${studyText('Anul','Курс')} ${year} · ${studyText('Semestrul','Семестр')} ${semester}</h1><p class="hero-note">${esc(U.program||'AMG')} · ${studyRussian()?'Русский язык':'Română'}</p><p class="muted">${studyText('Structură conform listei pentru sesiunea de iarnă 2026. Disciplinele fără materiale sunt în lucru.','Структура по списку зимней сессии 2026. Материалы для неопубликованных дисциплин готовятся.')}</p>${['thesis','exam','existing'].map(category=>{
  const group=rows.filter(r=>r.category===category);if(!group.length)return '';
  const title=category==='thesis'?studyText('Teze','Зачёты'):category==='exam'?studyText('Examene','Экзамены'):studyText('Materiale existente în platformă','Имеющиеся материалы платформы');
  return `<h2>${title}</h2><div class="grid">${evaluationTiles(group,semester)}</div>`
 }).join('')}${!rows.length?`<div class="glass">${studyText('În document nu sunt indicate evaluări pentru această selecție.','В документе нет оценочных работ для этого раздела.')}</div>`:''}<button class="pill gh" data-evaluation="year" data-evaluation-year="${year}">${studyText('← Înapoi la semestre','← К семестрам')}</button>`,studyText('Evaluări','Оценочные работы'));
};
year=evaluationYear;
function evaluationOpen(id,year,semester=1){
 const row=evaluationRows(U.program||'AMG',year,semester).find(x=>x.id===id);if(!row)return;
 if(row.id==='am1-computer'&&typeof calcMenu==='function'){
  if(calcAccess())return calcMenu();
  return view('<h1>Utilizarea calculatorului</h1><p class="path-note">Selectează AM, anul I, pentru a exersa.</p><button class="pill" data-study="choose">Alege anul de studii</button>','Utilizarea calculatorului');
 }
 if(row.format==='written'){
  if(U.year===2&&studyHasExams())return pharmaMenu();
  return view('<h1>Farmacologie</h1><p class="path-note">Probă orală · Selectează anul II în profil ca să deschizi biletele.</p><button class="pill" data-study="choose">Alege anul de studii</button>','Farmacologie');
 }
 const russianAnatomy=evaluationRussianAnatomy(row);
 if(russianAnatomy==='theory')return anatomyRuMenu();
 if(russianAnatomy==='plates')return anatomyRuPlates();
 const banks=evaluationBanks(row),back=`<button class="pill gh" data-evaluation="semester" data-evaluation-year="${year}" data-evaluation-semester="${semester}">${studyText('← Înapoi la evaluări','← К списку работ')}</button>`;
 if(typeof orlEvaluation==='function'&&orlEvaluation(row)){
  if(orlAccess())return orlMenu();
  return view(`<h1>Teza la ORL</h1><p class="hero-note">${esc(row.program)} · Anul ${row.year} · Semestrul I</p><p>Alege anul ${row.year} în profil ca să exersezi.</p><button class="pill" data-study="choose">Alege anul de studii</button>${evaluationDocumentLinks(row.document)}${back}`,'ORL');
 }
 if(evaluationRussianTheory(row)){
  if(U.year===row.year)return anatomyRuMenu();
  return view(`<h1>${esc(evaluationTitle(row))}</h1>${evaluationScope(row)}<div class="glass"><p>Чтобы начать подготовку, выберите ${row.year} курс в настройках.</p><button class="pill" data-study="choose">Выбрать курс</button></div>${back}`,evaluationTitle(row));
 }
 const pdf=evaluationDocument(row);
 if(pdf&&row.format==='support'){
  view(`<h1>${esc(evaluationTitle(row))}</h1><p class="hero-note">${esc(row.program)} · Anul ${year} · Semestrul ${semester}</p><section class="glass"><h2>${esc(pdf.title)}</h2>${evaluationDocumentLinks(pdf,'Deschide PDF-ul ↗')}</section>${back}`,evaluationTitle(row));
  return;
 }
 if(pdf&&!banks.length){
  view(`<h1>${esc(evaluationTitle(row))}</h1><p class="hero-note">${evaluationFormat(row)}</p>${evaluationScope(row)}<section class="glass"><h2>${esc(pdf.title)}</h2><p>Ghid de itemi în format PDF · ${pdf.pages} pagini</p>${evaluationDocumentLinks(pdf)}</section>${back}`,evaluationTitle(row));
  return;
 }
 if(banks.length===1&&row.format!=='mixed'&&U.year===year)return examMenu(banks[0]);
 const available=banks.length>0;
 view(`<h1>${esc(evaluationTitle(row))}</h1><p class="hero-note">${evaluationFormat(row)}</p>${evaluationScope(row)}${available?evaluationCoverage(row):''}${!available?`<div class="glass"><h2>${studyText('În lucru','В разработке')}</h2><p>${studyText('Disciplina este inclusă în structură. Întrebările și materialele nu sunt încă publicate pentru această grupă și limbă.','Дисциплина включена в план. Вопросы и материалы для этой программы и языка пока не опубликованы.')}</p></div>`:U.year!==year?`<div class="glass"><p>${studyText('Materialele sunt publicate. Pentru a începe, selectează anul de studii corespunzător din setări.','Материалы опубликованы. Чтобы начать, выберите соответствующий курс в настройках.')}</p><button class="pill" data-study="choose">${studyText('Alege anul de studii','Выбрать курс')}</button></div>`:`<div class="grid">${banks.map(ex=>`<button class="tile" data-ex="${esc(ex.id)}">${esc(ex.t)}<small>${ex.q.length} ${studyText('întrebări','вопросов')}</small></button>`).join('')}</div>`}${evaluationNursingDocuments(row)}${back}`,available?evaluationTitle(row):studyText('În lucru','В разработке'));
}
const evaluationHome=home;
const evaluationMenu=examMenu;
examMenu=function(ex,note=''){
 evaluationMenu(ex,note);if(!ex||!studyHasExams())return;
 const row=EVALUATION_PLAN.items.find(x=>x.program===(U.program||'AMG')&&x.banks.includes(ex.id));
 const heading=$('#main .glass');
 if(row&&heading){
  const pdf=row.document&&ex.id!=='amg5-infections-2026'?evaluationDocumentLinks(row.document):'';
  heading.insertAdjacentHTML('beforeend',`<p class="path-note">${evaluationFormat(row)}</p><p>${studyText('Materiale de pregătire pentru proba la calculator','Материалы для подготовки к компьютерной части')}</p>${evaluationScope(row)}${evaluationCoverage(row)}${pdf}`);
  heading.insertAdjacentHTML('afterend',evaluationNursingDocuments(row,ex.id));
 }
};
home=function(){
 evaluationHome();if(!U?.year)return;
 const program=U.program||'AMG',rows=evaluationRows(program,U.year);
 $('#main')?.insertAdjacentHTML('beforeend',`<section class="glass"><p class="eyebrow">${studyText('Sesiunea de iarnă 2026','Зимняя сессия 2026')}</p><h2>${studyText('Structura evaluărilor','Структура оценивания')}</h2><p>${studyText('Vezi disciplinele, forma evaluării și ce materiale sunt deja disponibile.','Посмотрите дисциплины, форму оценивания и доступность материалов.')}</p><div class="grid">${studyYears(program).map(y=>`<button class="tile" data-evaluation="year" data-evaluation-year="${y}">${studyText('Anul','Курс')} ${y}<small>${evaluationRows(program,y).length} ${studyText('evaluări în structură','оценочных работ в плане')}</small></button>`).join('')}</div></section>`);
 document.querySelectorAll('[data-study="year"]').forEach(button=>{
  const small=button.querySelector('small');
  if(!small)return;
  const entries=evaluationRows(program,Number(button.dataset.year));
  small.textContent=entries.some(evaluationRussianAnatomy)?'Анатомия доступна':entries.length+' '+studyText('evaluări în structură','работ в плане');
 });
 document.querySelectorAll('[data-sem]').forEach(button=>{const small=button.querySelector('small');if(small){const list=Number(button.dataset.sem)===1?rows:evaluationRows(program,U.year,2);small.textContent=list.length+' '+studyText('evaluări în structură','работ в плане')}});
};
// Capture the old restricted-year navigation: viewing a year must not change the saved student profile.
document.body.addEventListener('click',e=>{
 const old=e.target.closest('[data-study="year"]'),button=e.target.closest('[data-evaluation]');if(!old&&!button)return;
 e.preventDefault();e.stopImmediatePropagation();if(old)return evaluationYear(Number(old.dataset.year));
 const year=Number(button.dataset.evaluationYear);switch(button.dataset.evaluation){case 'year':return evaluationYear(year);case 'semester':return sem(year,Number(button.dataset.evaluationSemester));case 'open':return evaluationOpen(button.dataset.evaluationId,year,Number(button.dataset.evaluationSemester)||1)}
},true);
if(U?.year)home();
