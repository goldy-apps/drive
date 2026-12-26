/* Actual Drive app cloud-only embed: load business code only with the same verified Goldy UID.
   No credential copying, no OAuth changes, no local album data access before/without gate. */
const status=document.createElement('p');status.setAttribute('role','status');document.getElementById('app').append(status);
function t(z,e){try{return parent.localStorage.getItem('goldy.english.interface-language')==='en'?e:z}catch{return z}}
function verified(w){try{const u=w.GoldyAccount?.state?.();return w.GoldyAccount?.diagnostics?.().ready===true&&u?.emailVerified===true&&typeof u.uid==='string'&&u.uid?u.uid:null}catch{return null}}
let frame=null,expected=null,kind=null;
try{frame=window.frameElement;kind=new URLSearchParams(location.search).get('goldyEnglishEmbed');if(location.pathname==='/english/drive-embed.html'&&window.top!==window.self&&parent.location.origin===location.origin&&/^\/english\/(?:index\.html)?$/.test(parent.location.pathname)&&frame?.classList.contains('english-my-frame')&&frame.dataset.englishDrive==='1'&&['cloud','auth'].includes(kind)){expected=frame.dataset.englishDriveOwner||null;if(expected!==verified(parent))expected=null}}catch{expected=null}
const valid=()=>!!expected&&frame?.isConnected===true&&frame.dataset.englishDriveOwner===expected&&verified(parent)===expected&&verified(window)===expected;
const notify=()=>{try{if(frame&&parent!==window&&parent.location.origin===location.origin)parent.postMessage({type:'goldy:english-drive-embed-ready'},location.origin)}catch{}};
const blocked=()=>{status.textContent=t('请在 AI英语账户模块登录并验证同一 Goldy Account；未读取云盘。','Sign in and verify the same Goldy Account in AI English. No Drive data has been read.');document.body.dataset.englishDriveGate='blocked';notify()};
if(expected){try{if(navigator.onLine===false||!navigator.serviceWorker||navigator.serviceWorker.controller||await navigator.serviceWorker.getRegistration(location.href))expected=null}catch{expected=null}}
if(!expected){blocked()}else{
 status.textContent=t('正在核对统一账户…','Verifying the same Goldy Account…');
 // The existing shared account script is the only dependency loaded before the gate.
 // Wait once for its real account restoration; no sign-in, token access or retrying OAuth here.
 const ready=await new Promise(resolve=>{let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(timer);window.removeEventListener('goldy:account-settled',check);resolve(valid())};const check=()=>{if(window.GoldyAccount?.diagnostics?.().ready===true||verified(parent)!==expected)finish()};const timer=setTimeout(finish,10000);window.addEventListener('goldy:account-settled',check);check()});
 if(!ready){blocked()}else{
  Object.defineProperty(window,'GoldyEnglishDriveEmbedGuard',{value:Object.freeze({owner:expected,valid}),configurable:false});
  document.body.dataset.englishDriveGate='verified';status.remove();
  try{await import('./album.js?v=20261226-1357');notify()}catch{if(!valid())blocked();else{status.textContent=t('云盘组件暂未就绪，请重新打开。','Drive component unavailable. Reopen this page.');document.getElementById('app').replaceChildren(status)}}
 }
}
