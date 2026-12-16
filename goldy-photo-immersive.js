// Immersive local-photo viewer. No original image bytes or metadata are changed.
export function immersiveViewer(app,{clearGesture,step,exit}){
 let id=null,scale=1,x=0,y=0,hidden=false,gesture=null,blockUntil=0,sampleImage=null,sample=null;
 const stage=()=>app.querySelector('.drive-full-photo.is-immersive .drive-detail-large');
 const image=()=>stage()?.querySelector('img');
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function favoriteContrast(s,im,w,h){
  const fav=s.closest('.drive-full-photo').querySelector('.drive-view-favorite');
  if(!fav||!im.naturalWidth||!im.naturalHeight)return;
  if(sampleImage!==im||!sample){sampleImage=im;try{const c=document.createElement('canvas');c.width=c.height=32;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0,32,32);sample=ctx.getImageData(0,0,32,32).data}catch{sample=null}}
  const r=s.getBoundingClientRect(),b=fav.getBoundingClientRect(),fit=Math.min(w/im.naturalWidth,h/im.naturalHeight);
  const u=(b.left+b.width/2-r.left-w/2-x)/(im.naturalWidth*fit*scale)+.5,v=(b.top+b.height/2-r.top-h/2-y)/(im.naturalHeight*fit*scale)+.5;
  let dark=false;if(sample&&u>=0&&u<1&&v>=0&&v<1){const i=(Math.min(31,Math.floor(v*32))*32+Math.min(31,Math.floor(u*32)))*4,a=sample[i+3]/255;const l=(.2126*sample[i]+.7152*sample[i+1]+.0722*sample[i+2])*a+250*(1-a);dark=l<110}
  fav.style.setProperty('--drive-fav-ink',dark?'#ffffff':'#161616');fav.style.setProperty('--drive-fav-bg',dark?'#00000066':'#ffffffb8');
 }
 function paint(){
  const s=stage(),im=image();if(!s||!im)return;
  const w=s.clientWidth,h=s.clientHeight;
  if(im.naturalWidth&&im.naturalHeight){
   const fit=Math.min(w/im.naturalWidth,h/im.naturalHeight);
   const mx=Math.max(0,(im.naturalWidth*fit*scale-w)/2),my=Math.max(0,(im.naturalHeight*fit*scale-h)/2);
   x=clamp(x,-mx,mx);y=clamp(y,-my,my);
  }
  im.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
  s.closest('.drive-full-photo').style.setProperty('--drive-fav-scale',String(Math.min(1.45,1+(scale-1)*.15)));favoriteContrast(s,im,w,h);
 }
 function update(){
  const s=stage(),next=s?.dataset.dragId||null;if(next!==id){id=next;scale=1;x=y=0;hidden=false;gesture=null;sampleImage=null;sample=null}
  if(!s)return;
  s.closest('.drive-full-photo').classList.toggle('controls-hidden',hidden);
  image()?.addEventListener('load',paint,{once:true});paint();
  const strip=app.querySelector('.drive-filmstrip'),active=strip?.querySelector('[aria-current="true"]');
  if(active)strip.scrollLeft=active.offsetLeft-(strip.clientWidth-active.offsetWidth)/2;
 }
 const center=t=>({x:(t[0].clientX+t[1].clientX)/2,y:(t[0].clientY+t[1].clientY)/2});
 const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
 const eat=e=>{if(e.cancelable)e.preventDefault();e.stopImmediatePropagation()};
 function start(e){
  const s=stage();if(!s||!e.target.closest('.drive-detail-large')||e.target.closest('[data-drive-retry]'))return;
  if(e.touches.length===2){clearGesture();const c=center(e.touches),r=s.getBoundingClientRect();gesture={kind:'pinch',d:Math.max(1,dist(e.touches)),scale,x,y,c,cx:r.left+r.width/2,cy:r.top+r.height/2};eat(e)}
  else if(e.touches.length===1&&scale>1.001){clearGesture();const p=e.touches[0];gesture={kind:'pan',px:p.clientX,py:p.clientY,x,y,moved:false};eat(e)}
 }
 function move(e){
  if(!gesture||!stage())return;
  if(gesture.kind==='pinch'&&e.touches.length===2){
   const g=gesture,c=center(e.touches),n=clamp(g.scale*dist(e.touches)/g.d,1,8),ratio=n/g.scale;
   x=c.x-g.cx-(g.c.x-g.cx-g.x)*ratio;y=c.y-g.cy-(g.c.y-g.cy-g.y)*ratio;scale=n;if(scale===1)x=y=0;paint();eat(e)
  }else if(gesture.kind==='pan'&&e.touches.length===1){const p=e.touches[0],dx=p.clientX-gesture.px,dy=p.clientY-gesture.py;gesture.moved ||= Math.hypot(dx,dy)>5;x=gesture.x+dx;y=gesture.y+dy;paint();eat(e)}
 }
 function toggle(){const s=stage();if(!s)return;hidden=!hidden;s.closest('.drive-full-photo').classList.toggle('controls-hidden',hidden)}
 function end(e){
  if(!gesture)return;const g=gesture;eat(e);blockUntil=Date.now()+450;
  if(g.kind==='pinch'&&e.touches.length===1){const p=e.touches[0];gesture={kind:'pan',px:p.clientX,py:p.clientY,x,y,moved:true};return}
  if(e.touches.length===0){gesture=null;if(g.kind==='pan'&&!g.moved&&e.type!=='touchcancel')toggle()}
 }
 app.addEventListener('touchstart',start,{capture:true,passive:false});app.addEventListener('touchmove',move,{capture:true,passive:false});
 app.addEventListener('touchend',end,{capture:true,passive:false});app.addEventListener('touchcancel',e=>{if(gesture){gesture=null;blockUntil=Date.now()+450;eat(e)}},{capture:true,passive:false});
 app.addEventListener('click',e=>{if(stage()&&e.target.closest('.drive-detail-large')&&!e.target.closest('[data-drive-retry]')&&Date.now()>blockUntil)toggle()});
 window.addEventListener('resize',paint);
 return {update};
}
function pngBlob(blob){
 if(blob.type==='image/png')return Promise.resolve(blob);
 return new Promise((resolve,reject)=>{const img=new Image(),url=URL.createObjectURL(blob);
  img.onload=()=>{try{const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;if(!c.width||!c.height||c.width*c.height>64000000)throw Error('Image too large');c.getContext('2d').drawImage(img,0,0);c.toBlob(b=>b?resolve(b):reject(Error('PNG conversion failed')),'image/png')}catch(e){reject(e)}finally{URL.revokeObjectURL(url)}};
  img.onerror=()=>{URL.revokeObjectURL(url);reject(Error('Image decode failed'))};img.src=url;
 });
}
export async function copyPhoto(blob){
 if(!navigator.clipboard?.write||typeof ClipboardItem!=='function')throw Error('此设备不支持复制照片');
 // Invoke write during the trusted tap. Safari needs the promise inside ClipboardItem.
 await navigator.clipboard.write([new ClipboardItem({'image/png':pngBlob(blob)})]);
}
const extension=m=>({'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/gif':'gif','image/heic':'heic','image/heif':'heif','video/mp4':'mp4','video/quicktime':'mov'}[m]||m.split('/')[1]?.replace(/[^a-z0-9]/gi,'')||'bin');
export function clipboardFile(b,i=0){return new File([b],'Clipboard-'+Date.now()+'-'+(i+1)+'.'+extension(b.type),{type:b.type})}
export async function readClipboardPhotos(){
 if(!navigator.clipboard?.read)throw Error('此设备不支持直接读取剪贴板，请使用系统粘贴或导入');
 const entries=await navigator.clipboard.read(),files=[];
 for(const entry of entries){const type=entry.types.find(x=>x==='image/png')||entry.types.find(x=>/^image\/|^video\//.test(x));if(type)files.push(clipboardFile(await entry.getType(type),files.length))}
 return files;
}
