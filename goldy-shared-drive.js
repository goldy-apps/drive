// Shared candidate client; no Google bearer or refresh token is returned to the browser.
const endpoint='https://goldy-apps-mcp.onrender.com/api/drive/connection/';
async function authenticatedRequest(url,body={}){
 const ready=await window.GoldyAccount?.whenReady?.(),user=ready?.user;
 if(!user?.uid||!user.emailVerified)throw Error('请先登录并验证 Goldy Account');
 const token=await user.getIdToken();
 if(window.GoldyAccount.state()?.uid!==user.uid)throw Error('Goldy Account 已切换');
 const res=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',credentials:'omit',redirect:'error'});
 if(!res.ok)throw Error('云盘统一授权尚不可用（'+res.status+'）');
 const result=await res.json();
 if(window.GoldyAccount.state()?.uid!==user.uid)throw Error('Goldy Account 已切换');
 return result;
}
function request(action,body={}){
 if(!['start','finish','status','disconnect'].includes(action))throw Error('Invalid connection operation');
 return authenticatedRequest(endpoint+action,body);
}
export const sharedDriveStatus=()=>request('status');
export async function startSharedDrive(){
 const r=await request('start'),u=new URL(r.authorizationUrl);
 if(u.origin!=='https://accounts.google.com'||u.pathname!=='/o/oauth2/v2/auth')throw Error('Invalid Google authorization URL');
 location.assign(u.href);
}
export const finishSharedDrive=(state,code)=>request('finish',{state,code});
export const disconnectSharedDrive=()=>request('disconnect');

// Fixed per-app adapters keep ordinary application calls in the intended namespace.
// Same-origin JavaScript is not a separate security principal; the server authenticates the UID.
const dataEndpoint='https://goldy-apps-mcp.onrender.com/api/drive/data/';
const appIds=Object.freeze(['drive','memory','english','ledger','period','marketing','destiny']);
export function createSharedDriveClient(app){
 if(!appIds.includes(app))throw Error('Unknown Goldy Apps data namespace');
 const call=(action,body={})=>authenticatedRequest(dataEndpoint+app+'/'+action,body);
 return Object.freeze({status:sharedDriveStatus,provision:()=>call('provision'),list:()=>call('list'),read:id=>call('read',{id}),create:(id,data)=>{if(app==='memory')throw Error('Use the existing Memory record adapter');return call('create',{id,data})}});
}
