const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {examRevisions}=require('./exam-revisions.cjs');

const mediaPattern=/data:(image\/(?:png|jpe?g|webp|gif)|video\/mp4);base64,([a-z0-9+/=]+)/gi;
const webFiles=/\.(?:html|js|css|png|jpe?g|webp|gif|svg|ico|pdf|mp4|webm|webmanifest|txt|json)$/i;
const runtimeScripts=[
 ['/* E-Examene CECMB: presentation, learning and account integration. */','enhanced.js'],
 ['/* Shared features for every study section; no question banks are added here. */','study-community.js'],
 ['/* Publication state stays separate from the curriculum: placeholders contain no questions. */','evaluation-plan.js'],
 ['function startCmbIntro(){','cmb-intro.js'],
];

function imageSize(file,mime){
 if(mime==='image/png'&&file.length>=24)return [file.readUInt32BE(16),file.readUInt32BE(20)];
 if(mime==='image/gif'&&file.length>=10)return [file.readUInt16LE(6),file.readUInt16LE(8)];
 if(mime==='image/webp'&&file.length>=30){
  const format=file.toString('ascii',12,16);
  if(format==='VP8X')return [file.readUIntLE(24,3)+1,file.readUIntLE(27,3)+1];
  if(format==='VP8L'){
   const bits=file.readUInt32LE(21);
   return [(bits&0x3fff)+1,((bits>>>14)&0x3fff)+1];
  }
  if(format==='VP8 ')return [file.readUInt16LE(26)&0x3fff,file.readUInt16LE(28)&0x3fff];
 }
 if(!['image/jpg','image/jpeg'].includes(mime))return null;
 for(let i=2;i+8<file.length;){
  if(file[i++]!==0xff)return null;
  while(file[i]===0xff)i++;
  const marker=file[i++];
  if(marker===0xda||marker===0xd9||i+7>file.length)return null;
  if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)){
   return [file.readUInt16BE(i+5),file.readUInt16BE(i+3)];
  }
  const next=file.readUInt16BE(i);
  if(next<2)return null;
  i+=next;
 }
 return null;
}

function removeLegacyRipple(html){
 return html.replace(/^document\.body\.addEventListener\('pointerdown',e=>\{const b=e\.target\.closest\('\.tile,\.pill,\.opt,\.ico,\.star,\.sbar,\.sr-main,\.sr-pin'\);[^\r\n]*\r?\n/m,'');
}

function addInfectionsBank(html,filename){
 if(!fs.existsSync(filename))return html;
 const exam=JSON.parse(fs.readFileSync(filename,'utf8'));
 exam.t='Maladii infecțioase la copii cu Nursing Specific';
 const images=[1,2].flatMap(part=>JSON.parse(fs.readFileSync(filename.replace('.json',`-images-${part}.json`),'utf8')));
 const currentBank='amg5-infections-items';
 const shared=`"am3-infections":{"year":3,"banks":["${currentBank}"]}`;
 const plan=/const EVALUATION_PLAN=(\{[^\r\n]+\});(?=\/\* Publication state)/;
 if(!html.includes(shared)||!plan.test(html)||!html.includes('const AM_ONLY_EXAMS ='))throw Error('Missing infections exam integration');
 const json=value=>JSON.stringify(value).replaceAll('<','\\u003c');
 return html.replace('const AM_ONLY_EXAMS =',`{
   const exam=${json(exam)}, images=${json(images)};
   for(const item of exam.q){if(item.imageIndex!==undefined)item.img=images[item.imageIndex];}
   const retired=EXAMS.findIndex(item=>item.id===${json(currentBank)});
   if(retired<0)throw Error('Previous infections bank is missing');
   EXAMS.splice(retired,1,exam);
  }\nconst AM_ONLY_EXAMS =`)
  .replace(shared,`"am3-infections":{"year":3,"banks":["${exam.id}"]}`)
  .replace(plan,(_whole,value)=>{
   const data=JSON.parse(value);
   for(const id of ['amg5-infections','am3-infections']){
    const row=data.items.find(item=>item.id===id);
    row.banks=[exam.id];
    row.ro=exam.t;
    row.releaseGroup='ro:infections';
    delete row.document;
   }
   return 'const EVALUATION_PLAN='+json(data)+';';
  });
}

function updateHtml(html,runtime){
 const hits=new Set();
 html=html.replace(/<script>([\s\S]*?)<\/script>/g,(script,body)=>{
  for(const [marker,file] of runtimeScripts){
   const offset=body.indexOf(marker);
   if(offset<0)continue;
   hits.add(file);
   return '<script>'+body.slice(0,offset)+fs.readFileSync(path.join(runtime,file),'utf8')+'</script>';
  }
  return script;
 });
 const motionMarker=':root{--ease-out:';
 html=html.replace(/<style>([\s\S]*?)<\/style>/g,(style,body)=>{
  if(!body.startsWith(motionMarker))return style;
  hits.add('motion.css');
  return '<style>'+fs.readFileSync(path.join(runtime,'motion.css'),'utf8')+'</style>';
 });
 if(hits.size!==runtimeScripts.length+1)throw Error('Missing runtime sections in the generated study site');
 return removeLegacyRipple(html).replace('function orlReleaseNotice(){','function orlReleaseNotice(){\n if(!U?.id||U.guest||!U.year)return "";');
}

function preparePages(source,destination,runtime){
 source=path.resolve(source);destination=path.resolve(destination);
 if(source===destination||source.startsWith(destination+path.sep))throw Error('Build output must be separate from site sources');
 const mediaDirectory=path.join(destination,'study-media');
 fs.mkdirSync(mediaDirectory,{recursive:true});
 const saved=new Set();
 const extract=contents=>contents.replace(mediaPattern,(_,mime,encoded)=>{
  const file=Buffer.from(encoded,'base64'),hash=createHash('sha256').update(file).digest('hex');
  const ext=mime.split('/')[1].replace('jpeg','jpg');
  const size=imageSize(file,mime);
  const name=hash+(size?.every(n=>n>0&&n<=32768)?`-${size.join('x')}`:'')+'.'+ext;
  if(!saved.has(name)){fs.writeFileSync(path.join(mediaDirectory,name),file);saved.add(name);}
  return './study-media/'+name;
 });

 function copy(from,to,root=false){
  fs.mkdirSync(to,{recursive:true});
  for(const entry of fs.readdirSync(from,{withFileTypes:true})){
   const name=entry.name,origin=path.join(from,name),target=path.join(to,name);
   if(entry.isDirectory()&&(!root||['assets','icons'].includes(name))){copy(origin,target);continue;}
   if(!entry.isFile()||(!webFiles.test(name)&&!['_headers','_redirects','_routes.json'].includes(name)))continue;
   if(root&&/^infections-2026(?:-images-[12])?\.json$/.test(name))continue;
   if(root&&['exam-revisions-baseline.json','maladii-infectioase-copii-amg5-s1.pdf'].includes(name))continue;
   if(root&&name==='_headers'){
    const original=fs.readFileSync(origin,'utf8').trimEnd();
    fs.writeFileSync(target,original+'\n\n/study-media/*\n  Cache-Control: public, max-age=31536000, immutable\n');
   }else if(root&&name==='index.html'){
    const html=addInfectionsBank(fs.readFileSync(origin,'utf8'),path.join(source,'infections-2026.json'));
    fs.writeFileSync(target,extract(updateHtml(html,runtime)));
   }else if(/\.js$/i.test(name)){
    fs.writeFileSync(target,extract(fs.readFileSync(origin,'utf8')));
   }else fs.copyFileSync(origin,target);
  }
 }
 copy(source,destination,true);
 const read=name=>{
  const filename=path.join(destination,name);
  if(!fs.existsSync(filename))return '';
  const content=fs.readFileSync(filename);
  return name.endsWith('.pdf')?createHash('sha256').update(content).digest('hex'):content.toString('utf8');
 };
 const figuresPath=path.join(destination,'amg5-figures.js');
 const script=read('amg5-figures.js');
 const notices=/^function collectExamReleases\([\s\S]*?^installExamNotifications\((\[[^\r\n]*\])\);\r?$/m;
 if(!notices.test(script))throw Error('Could not locate the notification module');
 const revisions=examRevisions(read('index.html'),read);
 const baseline=fs.readFileSync(path.join(runtime,'exam-revisions-baseline.json'),'utf8').trim();
 const notificationModule=fs.readFileSync(path.join(runtime,'exam-notifications.js'),'utf8');
 fs.writeFileSync(figuresPath,script.replace(notices,(_block,legacy)=>
  notificationModule+'\ninstallExamNotifications('+legacy+','+JSON.stringify(revisions)+','+baseline+');'));
 const size=fs.statSync(path.join(destination,'index.html')).size;
 if(size>5_000_000)throw Error('Unexpected initial HTML size: '+size);
 console.log('Cloudflare Pages: '+size+' bytes initial HTML, '+saved.size+' separate media files.');
}

if(require.main===module)preparePages(process.argv[2]||'.',process.argv[3]||'dist',process.argv[4]||'pages-runtime');
module.exports={preparePages,removeLegacyRipple};
