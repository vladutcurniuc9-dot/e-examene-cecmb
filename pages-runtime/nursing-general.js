/* Source-linked nursing illustrations. Keep original option indices through shuffling. */
function updatedNursingFigure(id){return typeof NURSING_UPDATED_MEDIA==='undefined'?undefined:NURSING_UPDATED_MEDIA[id]}
function nursingImage(item,label){const src=NURSING_ASSETS[item.file]||updatedNursingFigure(item.file);if(!src)return '';return `<figure class="nursing-figure"><img src="${src}" alt="${esc(label)}" decoding="async"><figcaption>${esc(label)}</figcaption></figure>`}
const bacterialDiagramNumbers=[[578,87],[449,62],[389,75],[338,89],[279,89],[195,188],[283,128],[245,148]];
function bacterialDiagramChoices(){
 const selected=S.ans[S.i],locked=!!S.chk[S.i],p=S.perm[S.i];
 const positions=bacterialDiagramNumbers.map(([x,y])=>[x/785*100,y/487*100]);
 return positions.map(([x,y],i)=>{
  const displayed=p.indexOf(i);
  return `<button type="button" class="diagram-choice" data-a="pick" data-d="${displayed}" aria-label="Cifra ${i+1} din imagine" aria-pressed="${selected===displayed}" ${locked?'disabled':''} style="left:${x}%;top:${y}%">${i+1}</button>`;
 }).join('');
}
function pdfQuestionFigures(q,flash=false){
 if(!q.pdfFigures?.length)return '';
 const figures=q.pdfFigures.map((id,i)=>{
  const src=updatedNursingFigure(id)||window.AMG5_FIGURES?.[id]||window.HYGIENE_FIGURES?.[id]||window.BACTERIOLOGY_FIGURES?.[id]||window.SURGERY_FIGURES?.[id];
  const alt=`Documentul original · Itemul ${q.n} · Figura ${i+1}`;
  const img=src?`<img src="${src}" alt="${esc(alt)}" decoding="async">`:'';
  if(!img)return '';
  if(q.figureChoices&&!flash)return `<figure class="nursing-figure"><div class="bacterial-diagram">${img}${bacterialDiagramChoices()}</div></figure>`;
  const label=q.figureLabels?.[i]||(q.numberedFigures?'Imaginea '+(i+1):'');
  return `<figure class="nursing-figure">${img}${label?`<figcaption>${esc(label)}</figcaption>`:''}</figure>`;
 }).join('');
 return `<div class="nursing-gallery pdf-case-gallery">${figures||'<p>Imaginile nu s-au încărcat. Reîncarcă pagina pentru a vedea situația de caz.</p>'}</div>`;
}
function nursingQuestionMedia(q,flash=false){
 if(!q)return;
 const anchor=flash?$('.cc'):$('.qtext');if(!anchor)return;
 if(q.pdfFigures?.length)anchor.insertAdjacentHTML(flash?'beforebegin':'afterend',pdfQuestionFigures(q,flash));
 if(q.context)anchor.insertAdjacentHTML('beforebegin',`<section class="glass nursing-context"><p class="eyebrow">Situația practică ${q.caseNumber}</p><p>${esc(q.context)}</p></section>`);
 if(q.images?.length)anchor.insertAdjacentHTML('afterend',`<div class="nursing-gallery">${q.images.map((x,i)=>nursingImage(x,'Imaginea '+(i+1))).join('')}</div>`);
 if(!q.optionImages)return;
 if(flash){anchor.insertAdjacentHTML('beforebegin',`<div class="nursing-gallery">${q.optionImages.map((x,i)=>nursingImage(x,q.o[i])).join('')}</div>`);return}
 document.querySelectorAll('.opt[data-d]').forEach(button=>{
  const original=S.perm[S.i][Number(button.dataset.d)],image=q.optionImages[original];
  if(image){button.classList.add('nursing-image-option');button.insertAdjacentHTML('beforeend',nursingImage(image,q.o[original]))}
 });
}
const nursingPrepared=new WeakMap(),nursingPreviousOrders=new Map();
function nursingPrepareOrder(){
 if(!S||S.mode==='flash')return;
 const qi=S.list[S.i],q=S.e.q[qi];if(q.t!=='order'&&!q.optionImages)return;
 let seen=nursingPrepared.get(S);if(!seen)nursingPrepared.set(S,seen=new Set());if(seen.has(S.i))return;seen.add(S.i);
 // A saved/answered question keeps its permutation so selections and grading stay valid.
 const answer=S.ans[S.i];if(S.chk[S.i]||(answer!=null&&(!Array.isArray(answer)||answer.length>0)))return;
 const uid=uidOf(S.e,qi),previous=nursingPreviousOrders.get(uid),ids=ident(q.o.length);
 const acceptable=p=>{
  if(q.t==='order'&&p.join()===q.a.join())return false;
  if(q.optionImages){const flags=p.map(i=>q.a.includes(i));let changes=0;for(let i=1;i<flags.length;i++)if(flags[i]!==flags[i-1])changes++;if(changes<2)return false}
  return true;
 };
 let candidate;
 for(let attempt=0;attempt<40;attempt++){const p=shuffle(ids);if(acceptable(p)&&p.join()!==previous){candidate=p;break}}
 if(!candidate){
  let seed=q.optionImages?[...q.a.flatMap((v,i)=>[v,ids.filter(x=>!q.a.includes(x))[i]].filter(x=>x!==undefined)),...ids.filter(x=>!q.a.includes(x)).slice(q.a.length)]:ids.slice().reverse();
  const choices=seed.map((_,i)=>seed.slice(i).concat(seed.slice(0,i))).filter(acceptable);
  candidate=choices.find(p=>p.join()!==previous)||choices[0]||shuffle(ids);
 }
 S.perm[S.i]=candidate;nursingPreviousOrders.set(uid,candidate.join());
}
function nursingPreserveMedia(draw,flash=false){
 const same=S&&viewKey===`q:${S.e.id}:${S.mode}:${S.i}`,top=scrollY;
 if(!flash)nursingPrepareOrder();
 draw();if(!S)return;const q=S.e.q[S.list[S.i]];nursingQuestionMedia(q,flash);
 // Restore after inserting context and figures; the earlier core render has a shorter layout.
 if(same&&(q.context||q.images||q.optionImages||q.pdfFigures))window.scrollTo(0,top);
}
const nursingRender=render;render=function(){nursingPreserveMedia(nursingRender)};
const nursingFlash=showF;showF=function(){nursingPreserveMedia(nursingFlash,true)};
const nursingMenu=examMenu;examMenu=function(ex,note=''){
 nursingMenu(ex,note);if(ex?.id!=='nursing-general-practica'||exOf(ex.id)?.y!==U?.year||!studyHasExams())return;
 $('#main .glass')?.insertAdjacentHTML('afterend',`<section class="glass"><h2>18 situații practice</h2><p>Poți exersa o situație completă sau poți folosi modurile de pregătire de mai jos. Imaginile păstrează numerotarea documentului.</p><button class="pill gh" data-nursing="cases">Alege situația practică →</button></section>`);
};
function nursingCases(){
 const ex=exOf('nursing-general-practica');if(!studyHasExams()||ex?.y!==U?.year)return home();
 view(`<h1>Nursing general — situații practice</h1><p class="hero-note">Exersează sarcinile fiecărei situații, cu imaginile și baremul din document.</p><div class="grid">${Array.from({length:18},(_,i)=>{
  const list=ex.q.filter(q=>q.caseNumber===i+1),note=ex.sourceNotes.find(n=>n.case===i+1);
  return `<article class="glass"><h2>Situația ${i+1}</h2><p>${esc(list[0].context)}</p>${note?`<p class="path-note">Sarcina 2 este incompletă în documentul sursă („${esc(note.text)}”) și nu intră în punctaj.</p>`:''}<button class="pill" data-nursing="start-case" data-case="${i+1}">Exersează · ${list.length} exerciții</button></article>`
 }).join('')}</div><button class="pill gh" data-ex="${ex.id}">← Moduri de pregătire</button>`,'Nursing general · Practică');
}
document.body.addEventListener('click',e=>{
 const button=e.target.closest('[data-nursing]');if(!button)return;
 if(button.dataset.nursing==='cases')return nursingCases();
 if(button.dataset.nursing==='start-case'){
  const ex=exOf('nursing-general-practica');if(!studyHasExams()||ex?.y!==U?.year)return home();
  const caseNumber=Number(button.dataset.case),list=ex.q.flatMap((q,i)=>q.caseNumber===caseNumber?[i]:[]);if(!list.length)return;
  checkpoint();clearInterval(timer);AS=null;S={e:ex,mode:'ordered',exam:false,list,i:0,ans:{},chk:{},ok:{},hint:{},perm:list.map(i=>shuffle(ident(ex.q[i].o.length))),end:0};render();saveP();
 }
});
