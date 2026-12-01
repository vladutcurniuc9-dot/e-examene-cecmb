function startCmbIntro(){
 let overlay=document.getElementById('cmb-intro');if(overlay?.dataset.started)return;const existing=!!overlay;
 overlay||=document.createElement('section');overlay.dataset.started='true';overlay.id='cmb-intro';overlay.className='cmb-intro';overlay.setAttribute('aria-label','Introducerea Consiliului Elevilor');
 const app=document.querySelector('.app'),previous=document.activeElement;
 overlay.innerHTML=`<img class="cmb-intro-poster" src="${LOGO}" alt="Consiliul Elevilor al Colegiului de Medicină Bălți"><video muted playsinline aria-label="Animația logoului Consiliului Elevilor"></video><button type="button">Omite introducerea →</button>`;
 if(!existing)document.body.append(overlay);if(app)app.inert=true;const video=overlay.querySelector('video'),skip=overlay.querySelector('button');let done=false,fallback,firstFrame;
 const finish=()=>{if(done)return;done=true;clearTimeout(fallback);clearTimeout(firstFrame);if(app){app.inert=false;app.removeAttribute('inert')}overlay.remove();try{video.pause();video.removeAttribute?.('src');video.load?.()}catch{}try{if(previous?.isConnected)previous.focus({preventScroll:true})}catch{}};
 // Schedule recovery before any media/focus/preference API can fail.
 fallback=setTimeout(finish,6500);
 try{
 skip.onclick=finish;skip.focus({preventScroll:true});
 const connection=typeof navigator==='undefined'?null:navigator.connection;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches||(typeof preferences==='function'&&!preferences().motion)||connection?.saveData||['slow-2g','2g','3g'].includes(connection?.effectiveType);
 if(reduce){video.remove();clearTimeout(fallback);fallback=setTimeout(finish,650);return}
 video.onended=finish;video.onerror=finish;
 video.onplaying=()=>{clearTimeout(firstFrame);overlay.querySelector('.cmb-intro-poster')?.remove();};
 firstFrame=setTimeout(finish,1600);
 video.src=matchMedia('(max-width:600px)').matches?CMB_INTRO_MOBILE:CMB_INTRO_DESKTOP;
 Promise.resolve(video.play()).catch(finish);
 }catch{finish()}
}
startCmbIntro();window.addEventListener('pageshow',e=>{if(e.persisted)startCmbIntro()});
