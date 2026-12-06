const vm=require('node:vm');
const {createHash}=require('node:crypto');

function examRevisions(html,read){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match=>match[1]);
 const core=scripts.find(script=>script.includes('const ANATOMY_EXAM_ID'));
 const plan=scripts.find(script=>script.startsWith('const EVALUATION_PLAN='));
 const catalog=vm.runInNewContext(core.slice(0,core.indexOf('const $=s=>'))+'\n;({EXAMS,AM_EXAMS,ANATOMY_IMAGES,nursingMedia:typeof NURSING_UPDATED_MEDIA==="undefined"?{}:NURSING_UPDATED_MEDIA})');
 const rows=JSON.parse(plan.slice('const EVALUATION_PLAN='.length,plan.indexOf(';/* Publication'))).items;
 const hash=(...parts)=>createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0,20);
 const scriptData=(name,end)=>scripts.find(script=>script.startsWith('const '+name+'='))?.split(end)[0];
 const sharedFiles=['amg5-figures.js','igiena-figuri.js','bacteriologie-figuri.js'];
 const figureUrls=new Map();
 for(const [id,url] of Object.entries(catalog.nursingMedia))figureUrls.set(id,url);
 for(const file of sharedFiles){
  const source=read(file)||'';
  const map=/^window\.\w+=(\{[^\r\n]+\});/.exec(source);
  if(map)for(const [id,url] of Object.entries(JSON.parse(map[1])))figureUrls.set(id,url);
 }
 const studyBank=exam=>hash(exam.t,exam.q,exam.id==='anatomie-imagini'?catalog.ANATOMY_IMAGES:null,
  exam.id==='nursing-general-practica'?scriptData('NURSING_ASSETS','function nursingImage')?.split('function updatedNursingFigure')[0]:null,
  exam.q?.flatMap(item=>[...(item.pdfFigures||[]),...(exam.id==='amg2-nursing-updated'?(item.optionImages||[]).map(option=>option.file):[])]).map(id=>figureUrls.get(id)));
 const bankHashes=new Map([...catalog.EXAMS,...catalog.AM_EXAMS].map(exam=>[exam.id,studyBank(exam)]));
 const area={AMG:catalog.EXAMS,AM:catalog.AM_EXAMS};
 const known={
  'amg5-nutrition':hash((read('amg5-figures.js')||'').match(/installNutritionStudy\((\{[^\r\n]+\})\);/)?.[1],read('nutritia-umana-raspunsuri.pdf'),read('nutritia-umana-intrebari.pdf')),
  'am2-orl':hash(scriptData('ORL_ITEMS','const ORL_DOCUMENT='),read('orl-teza-157-raspunsuri.pdf')),
  'am1-computer':hash(scriptData('CALCULATOR_AM_QUESTIONS','const calcTitle='),read('calculator-am-exercitii.js')),
  'amg2-pharmacology':hash(scriptData('PHARMACOLOGY_TICKETS','const pharmaTitle=')),
  'amg2-nursing':hash(read('nursing-general-itemi-teoretici.pdf'),read('nursing-general-proba-practica.pdf')),
 };
 known['amg4-orl']=known['am2-orl'];
 const revisions={};
 for(const row of rows){
  if(!area[row.program])continue;
  const banks=(row.banks||[]).filter(id=>bankHashes.has(id)).map(id=>bankHashes.get(id));
  if(banks.length||row.document?.file||known[row.id])revisions[`${row.language||'ro'}:${row.program}:${row.year}:${row.semester||1}:${row.id}`]=hash(row.ro,row.format,banks,known[row.id],row.document?.file&&read(row.document.file));
 }
 revisions['ro:AMG:2:1:amg2-pharmacology']=known['amg2-pharmacology'];
 revisions['ru:AMG:4:1:amg4-romanian']=bankHashes.get('romana');
 for(const bank of catalog.EXAMS){
  if(!bank.retiredAMG&&!rows.some(row=>row.program==='AMG'&&row.banks.includes(bank.id)))revisions[`ro:AMG:${bank.y}:${bank.s}:existing-${bank.id}`]=bankHashes.get(bank.id);
 }
 const ru=scriptData('ANATOMY_RU_QUESTIONS','const anatomyRuTitles');
 const latin=scripts.find(script=>script.startsWith('const LATIN_RU_QUESTIONS='));
 if(latin)revisions['ru:AMG:3:1:amg3-latin']=hash(latin);
 if(ru){
  const theory=ru.split(';const NURSING_RU_QUESTIONS=');
  revisions['ru:AMG:1:1:existing-anatomie-teorie']=hash(theory[0]);
  revisions['ru:AMG:1:1:existing-anatomie-imagini']=hash(read('anatomie-ru-planse.js'));
  revisions['ru:AMG:2:1:amg2-nursing']=hash(theory[1]);
 }
 return revisions;
}
module.exports={examRevisions};
