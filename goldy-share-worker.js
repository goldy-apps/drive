// Share Target inbox stays on-device, separate from the existing photo database.
const NAME='goldy-drive-share-inbox-v1';
async function db(){return new Promise((resolve,reject)=>{const r=indexedDB.open(NAME,1);r.onupgradeneeded=()=>r.result.createObjectStore('pending',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function transact(mode,fn){const d=await db();try{return await new Promise((resolve,reject)=>{const tx=d.transaction('pending',mode),r=fn(tx.objectStore('pending'));tx.oncomplete=()=>resolve(r?.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}finally{d.close()}}
async function storeSharedFiles(files){const id=crypto.randomUUID();await transact('readwrite',s=>s.put({id,files,time:Date.now()}));return id}
async function getSharedFiles(id){return transact('readonly',s=>s.get(id))}
async function discardSharedFiles(id){return transact('readwrite',s=>s.delete(id))}

self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url),scope=new URL(self.registration.scope);
 if(event.request.method!=='POST'||url.origin!==scope.origin||url.pathname!==scope.pathname+'share-inbox')return;
 event.respondWith((async()=>{const dest=new URL('./',scope);try{
  const form=await event.request.formData();
  const files=form.getAll('media').filter(f=>f instanceof File&&f.size>0&&/^(image|video)\//.test(f.type));
  if(!files.length)throw Error('No supported files');
  dest.searchParams.set('shared',await storeSharedFiles(files));
 }catch{dest.searchParams.set('share-error','1')}
 return Response.redirect(dest.href,303);
 })());
});
