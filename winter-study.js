(() => {
 const playlists=[
  {label:['Seară de iarnă','Зимний вечер'],tracks:[
   {label:['Lumini la fereastră','Свет в окне'],tempo:74,voice:'felt',
    chords:[[48,55,60,64],[45,52,57,60],[41,48,53,57],[43,50,55,62],[48,55,60,64],[45,52,57,64],[41,48,55,60],[43,50,55,59]],
    melody:[[72,0,76,0,79,0,76,74],[72,0,0,69,74,0,72,0],[72,0,77,0,81,0,79,76],[74,0,0,71,74,0,79,0],[76,0,79,0,84,0,79,77],[76,0,0,72,69,0,72,0],[74,0,77,0,79,0,76,74],[71,0,74,0,72,0,0,0]]},
   {label:['Pași prin zăpadă','Шаги по снегу'],tempo:70,voice:'bell',
    chords:[[50,57,62,66],[47,54,59,62],[43,50,55,59],[45,52,57,64],[50,57,62,66],[47,54,59,66],[43,50,55,62],[45,52,57,61]],
    melody:[[0,74,78,0,81,0,78,0],[74,0,71,0,78,0,74,0],[0,71,74,0,79,0,78,0],[76,0,73,0,69,0,73,0],[0,74,78,0,86,0,81,78],[74,0,78,0,71,0,74,0],[0,71,74,0,79,0,76,0],[73,0,76,0,74,0,0,0]]}
  ]},
  {label:['Concentrare liniștită','Тихая концентрация'],tracks:[
   {label:['Biblioteca de iarnă','Зимняя библиотека'],tempo:60,voice:'felt',
    chords:[[45,52,57,60],[41,48,53,60],[48,55,60,64],[43,50,55,59],[45,52,57,64],[41,48,53,57],[50,57,62,65],[43,50,55,59]],
    melody:[[69,0,0,0,72,0,0,0],[0,0,72,0,76,0,0,0],[79,0,0,0,76,0,0,0],[74,0,0,0,71,0,0,0],[72,0,0,0,76,0,0,0],[0,0,77,0,72,0,0,0],[74,0,0,0,77,0,0,0],[71,0,0,0,69,0,0,0]]},
   {label:['Cer de decembrie','Декабрьское небо'],tempo:57,voice:'bell',
    chords:[[52,59,64,67],[48,55,60,64],[43,50,55,62],[50,57,62,66],[52,59,64,71],[48,55,60,67],[43,50,55,59],[50,57,62,66]],
    melody:[[0,0,71,0,76,0,0,0],[72,0,0,0,67,0,0,0],[0,0,69,0,74,0,0,0],[78,0,0,0,74,0,0,0],[0,0,71,0,79,0,0,0],[76,0,0,0,72,0,0,0],[0,0,67,0,71,0,0,0],[74,0,0,0,76,0,0,0]]}
  ]}
 ];
 const buffers=new Map();
 let context,source,volume,playlistIndex=0,trackIndex=0,request=0,playing=false,loading=false,failed=false;
 const name=pair=>studyText(...pair);
 const playLabel=()=>studyText('▶ Pornește','▶ Включить');
 const stopLabel=()=>studyText('■ Oprește muzica','■ Выключить музыку');
 const current=()=>playlists[playlistIndex].tracks[trackIndex];
 const shortcut=document.createElement('button');
 shortcut.type='button';
 shortcut.id='winter-stop-shortcut';
 shortcut.className='pill gh';
 shortcut.hidden=true;
 shortcut.addEventListener('click',()=>stop());
 document.body.append(shortcut);

 function renderTrack(track){
  const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  const rate=22050,beat=60/track.tempo,bar=beat*4;
  const audio=new Offline(1,Math.ceil((track.chords.length*bar+2)*rate),rate);
  function note(midi,start,length,level,voice){
   const gain=audio.createGain();
   const attack=voice==='pad'?.22:.025;
   gain.gain.setValueAtTime(.0001,start);
   gain.gain.linearRampToValueAtTime(level,start+attack);
   gain.gain.exponentialRampToValueAtTime(.0001,start+length);
   gain.connect(audio.destination);
   const harmonics=voice==='bell'?[[1,1],[2.01,.16],[3.98,.037]]:voice==='felt'?[[1,1],[2,.14],[3,.055]]:[[1,1],[2,.08]];
   for(const [ratio,weight] of harmonics){
    const oscillator=audio.createOscillator(),mix=audio.createGain();
    oscillator.frequency.value=440*2**((midi-69)/12)*ratio;
    mix.gain.value=weight;
    oscillator.connect(mix).connect(gain);
    oscillator.start(start);
    oscillator.stop(start+length+.012);
   }
  }
  track.chords.forEach((chord,i)=>{
   const start=i*bar+.08;
   note(chord[0]-12,start,bar*.95,.065,'pad');
   chord.forEach((pitch,index)=>note(pitch,start+index*beat*.5,beat*2.65,.058,'felt'));
   track.melody[i].forEach((pitch,step)=>{
    if(!pitch)return;
    const at=start+step*beat*.5;
    note(pitch,at,Math.min(beat*1.6,1.5),.12,track.voice);
    note(pitch,at+.235,Math.min(beat*1.45,1.3),.023,track.voice);
   });
  });
  return audio.startRendering();
 }
 function update(){
  const busy=playing||loading;
  const toggle=$('#winter-music-toggle'),status=$('#winter-music-status'),next=$('#winter-music-next');
  shortcut.textContent=stopLabel();
  shortcut.hidden=!busy;
  document.body.classList.toggle('winter-music-on',busy);
  if(toggle){
   toggle.textContent=busy?stopLabel():playLabel();
   toggle.setAttribute('aria-pressed',String(busy));
  }
  if(next)next.disabled=loading;
  if(status)status.textContent=failed?studyText('Muzica nu a putut porni. Apasă pentru a reîncerca.','Музыка не запустилась. Попробуйте ещё раз.'):
   loading?studyText('Se pregătește muzica…','Подготовка музыки…'):playing?name(current().label):studyText('Muzica este oprită.','Музыка выключена.');
 }
 function clearSource(){
  if(!source)return;
  source.onended=null;
  source.stop();
  source.disconnect();
  source=null;
 }
 function stop(){
  request++;
  clearSource();
  loading=playing=failed=false;
  update();
 }
 async function play(){
  const ticket=++request;
  clearSource();
  const track=current();
  failed=playing=false;
  loading=true;
  update();
  try{
   const Audio=window.AudioContext||window.webkitAudioContext;
   if(!context){
    context=new Audio();
    volume=context.createGain();
    volume.gain.value=.37;
    volume.connect(context.destination);
   }
   if(context.state!=='running')await context.resume();
   if(!buffers.has(track))buffers.set(track,renderTrack(track));
   const buffer=await buffers.get(track);
   if(ticket!==request)return;
   source=context.createBufferSource();
   source.buffer=buffer;
   source.connect(volume);
   source.onended=()=>{
    source.disconnect();source=null;
    trackIndex=(trackIndex+1)%playlists[playlistIndex].tracks.length;
    void play();
   };
   source.start();
   loading=false;
   playing=true;
  }catch{
   buffers.delete(track);
   if(ticket!==request)return;
   loading=playing=false;
   failed=true;
  }
  update();
 }
 function insertPanel(){
  const main=$('#main');
  if(!U?.year||!main||main.querySelector('#winter-study,#statistics-confirm'))return;
  const positions=[2,7,12,18,22,29,36,41,48,54,61,68,73,79,85,91,95,99];
  const flakes=positions.map((position,i)=>`<i style="--x:${position}%;--s:${3+i%5}px;--delay:-${i*3.11}s;--duration:${16+i%8*2}s"></i>`).join('');
  main.insertAdjacentHTML('afterbegin',`<section id="winter-study" class="glass" aria-labelledby="winter-study-title">
   <div class="cmb-winter-flakes" aria-hidden="true">${flakes}</div>
   <header><span class="winter-flake" aria-hidden="true">❄</span><div>
   <h2 id="winter-study-title">${studyText('Iarnă la CECMB','Зима в CECMB')}</h2>
   <p>${studyText('Playlisturi instrumentale pentru învățat și exersat.','Инструментальные плейлисты для учёбы и практики.')}</p></div></header>
   <div class="winter-player">
    <label for="winter-playlist">${studyText('Playlist','Плейлист')}
    <select id="winter-playlist">${playlists.map((list,i)=>`<option value="${i}"${playlistIndex===i?' selected':''}>${name(list.label)}</option>`).join('')}</select></label>
    <button type="button" class="pill" id="winter-music-toggle" aria-pressed="false">${playLabel()}</button>
    <button type="button" class="pill gh" id="winter-music-next">${studyText('Următoarea piesă','Следующий трек')}</button>
   </div>
   <p id="winter-music-status" role="status"></p>
  </section>`);
  $('#winter-music-toggle').onclick=()=>playing||loading?stop():void play();
  $('#winter-playlist').onchange=event=>{
   playlistIndex=Number(event.target.value);trackIndex=0;
   if(playing||loading)void play();
   else update();
  };
  $('#winter-music-next').onclick=()=>{
   trackIndex=(trackIndex+1)%playlists[playlistIndex].tracks.length;
   void play();
  };
  update();
 }
 const oldHome=home;
 home=function(...args){const result=oldHome(...args);insertPanel();return result;};
 if($('#exam-feedback-card'))insertPanel();
 document.head.insertAdjacentHTML('beforeend',`<style>
  body:has(#winter-study){background:radial-gradient(ellipse at 87% 5%,#77c5ff55,transparent 53%),radial-gradient(ellipse at 9% 0%,#356db5,transparent 61%),linear-gradient(145deg,#133f93,#07183e 86%)}
  #winter-study{margin-block:.65rem 1rem;border:1px solid #9cdcff;background:linear-gradient(128deg,#22568d,#142f65 70%);box-shadow:inset 0 1px 0 #fff4}
  #winter-study header{display:flex;align-items:center;gap:.85rem;margin-bottom:.65rem}
  #winter-study h2,#winter-study p{margin:0}
  #winter-study header p{margin-top:.2rem;color:#e0f3ff}
  #winter-study .winter-flake{background:#d3edff;color:#174579;border-radius:50%;display:grid;place-items:center;flex:0 0 2.65rem;height:2.65rem;font-size:1.55rem}
  .winter-player{display:flex;flex-wrap:wrap;align-items:end;gap:.5rem .65rem}
  .winter-player label{display:grid;gap:.22rem;max-width:100%;font-size:.9rem;font-weight:700}
  #winter-playlist{min-height:44px;padding:.35rem .55rem;border:1px solid #aadfff;border-radius:12px;background:#112d5a;color:white;font:inherit}
  .winter-player .pill{width:auto;margin:0;min-height:44px;font-size:.95rem}
  #winter-music-status{min-height:1.45em;margin-top:.4rem;color:#d7efff;font-size:.9rem}
  .cmb-winter-flakes{position:fixed;inset:0;z-index:0;overflow:hidden;pointer-events:none;opacity:.58}
  .cmb-winter-flakes i{position:absolute;top:-9px;left:var(--x);width:var(--s);height:var(--s);border-radius:50%;background:#e8f6ff;box-shadow:0 0 6px #ddf3ff8f;animation:cmb-snow-fall var(--duration) linear var(--delay) infinite}
  .cmb-winter-flakes i:nth-child(3n){opacity:.42}
  @keyframes cmb-snow-fall{to{transform:translate3d(28px,103vh,0)}}
  #winter-stop-shortcut{position:fixed;right:max(.65rem,env(safe-area-inset-right));bottom:max(.65rem,env(safe-area-inset-bottom));z-index:30;width:auto;margin:0;min-height:44px;background:#13386c;color:#fff;font-size:.95rem}
  #winter-stop-shortcut[hidden],body:has(#winter-study) #winter-stop-shortcut{display:none}
  body.winter-music-on:not(:has(#winter-study)){padding-bottom:calc(4rem + env(safe-area-inset-bottom))}
  @media(max-width:600px){.cmb-winter-flakes{opacity:.43}.cmb-winter-flakes i:nth-child(3n){display:none}}
  @media(prefers-reduced-motion:reduce){.cmb-winter-flakes{display:none}}
  body.quiet-motion .cmb-winter-flakes{display:none}
 </style>`);
})();
