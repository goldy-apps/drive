// System root protection is independent of visibility and does not inherit to children.
const FOLDER='application/vnd.google-apps.folder';
export const systemFolderFields='id,mimeType,parents,trashed,properties,appProperties';
export function isSystemRoot(f){
 if(f?.mimeType!==FOLDER)return false;
 const a=f.appProperties||{},p=f.properties||{};
 return p.goldySystemRoot==='1'||(a.goldyMemoryRole==='root'&&!!a.goldyMemoryOwner)||(a.goldyAppsRole==='root'&&!!a.goldyAppsOwner&&!!a.goldyAppsApp);
}
export async function assertSystemMutation({read,id,method,patch={},extra={}}){
 if(!/^[A-Za-z0-9_-]{1,250}$/.test(id)||id==='root')throw Error('System folder identity cannot be verified');
 const f=await read('files/'+encodeURIComponent(id)+'?fields='+encodeURIComponent(systemFolderFields));
 if(f.id!==id||!f.mimeType||!Array.isArray(f.parents))throw Error('File identity cannot be verified');
 if(isSystemRoot(f))throw Error('系统文件夹受到保护，不能修改或删除。 / Protected system folder.');
 // A moved system root may have an ordinary ancestor. Prevent recursive destruction.
 if(f.mimeType===FOLDER&&(method==='DELETE'||patch.trashed===true||extra.addParents||extra.removeParents)){
  const queue=[id],seen=new Set();
  while(queue.length){
   const parent=queue.shift();if(seen.has(parent)||seen.size>=500)throw Error('Folder protection scan incomplete');seen.add(parent);
   let token='',pages=new Set();
   do{
    const params=new URLSearchParams({q:"'"+parent+"' in parents and trashed = false and mimeType = '"+FOLDER+"'",fields:'nextPageToken,incompleteSearch,files('+systemFolderFields+')',pageSize:'100'});
    if(token)params.set('pageToken',token);
    const result=await read('files?'+params);
    if(result.incompleteSearch||!Array.isArray(result.files))throw Error('Folder protection scan incomplete');
    for(const child of result.files){if(!/^[A-Za-z0-9_-]{1,250}$/.test(child.id)||!child.parents?.includes(parent))throw Error('Folder identity changed');if(isSystemRoot(child))throw Error('文件夹包含受保护的系统目录。 / Contains a protected system folder.');queue.push(child.id)}
    token=result.nextPageToken||'';if(token&&pages.has(token))throw Error('Folder protection scan incomplete');pages.add(token);
   }while(token);
  }
 }
}
