// Shared candidate client; no Google bearer or refresh token is returned to the browser.
const endpoint='https://goldy-apps-mcp.onrender.com/api/drive/connection/';
async function request(action,body={}){
 if(!['start','finish','status','disconnect'].includes(action))throw Error('Invalid connection operation');
 const ready=await window.GoldyAccount?.whenReady?.(),user=ready?.user;
 if(!user?.uid||!user.emailVerified)throw Error('请先登录并验证 Goldy Account');
 const token=await user.getIdToken();
 if(window.GoldyAccount.state()?.uid!==user.uid)throw Error('Goldy Account 已切换');
 const res=await fetch(endpoint+action,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',credentials:'omit',redirect:'error'});
 if(!res.ok)throw Error('云盘统一授权尚不可用（'+res.status+'）');
 const result=await res.json();
 if(window.GoldyAccount.state()?.uid!==user.uid)throw Error('Goldy Account 已切换');
 return result;
}
export const sharedDriveStatus=()=>request('status');
export async function startSharedDrive(){
 const r=await request('start'),u=new URL(r.authorizationUrl);
 if(u.origin!=='https://accounts.google.com'||u.pathname!=='/o/oauth2/v2/auth')throw Error('Invalid Google authorization URL');
 location.assign(u.href);
}
export const finishSharedDrive=(state,code)=>request('finish',{state,code});
export const disconnectSharedDrive=()=>request('disconnect');
