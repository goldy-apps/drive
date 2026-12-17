import {finishSharedDrive} from './goldy-shared-drive.js';
const params=new URLSearchParams(location.search),state=params.get('state'),code=params.get('code'),error=params.get('error');
history.replaceState(null,'',location.pathname);
const status=document.getElementById('status');
try{
 if(error||!state||!code)throw Error('未完成谷歌授权');
 await finishSharedDrive(state,code);
 status.textContent='Goldy Account 云盘授权已完成。';
}catch(e){status.textContent='云盘授权未完成，请返回重试。';}
