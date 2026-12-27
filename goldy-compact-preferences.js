(()=>{
'use strict';
if(window.GoldyCompactPrefs)return;
const APP='drive',hasMe=APP!=='marketing',key='goldy.'+APP+'.theme',en=()=>/^en/i.test(document.documentElement.dataset.goldyUserLanguage||document.documentElement.lang),t=(z,e)=>en()?e:z;
const el=(tag,cls='',txt='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=txt;return n},add=(n,...kids)=>{n.append(...kids);return n},button=(txt,fn,cls='')=>{const b=el('button',cls,txt);b.type='button';b.onclick=fn;return b},note=txt=>el('p','note',txt),panel=(...kids)=>add(el('section','account-panel'),...kids);
if(window.top!==window.self)return;
const d=el('dialog','gp-dialog');d.id=APP+'-compact-preferences';document.body.append(d);const view=el('main');d.append(view);
let mode=null,auth='account',mounted=false,ownerSig='',drawing=false;
const sharedReady=()=>window.GoldyAccount?.diagnostics?.().ready===true,user=()=>sharedReady()?window.GoldyAccount?.state?.():null;
const brand={drive:['AI 云盘','AI DRIVE'],marketing:['AI 营销','AI MARKETING'],period:['AI 生理期','AI PERIOD']}[APP];
const img=()=>{const n=el('img','gp-hero-logo');n.src={drive:'goldy-album-icon-27592f8be8-180.png',marketing:'marketing-brand-20261220-0703-180.png',period:'app-icon.jpg'}[APP];n.alt='';return n};
function accountField(label,pass){const i=el('input');i.type=pass?'password':'email';i.placeholder=label;i.setAttribute('aria-label',label);const w=add(el('div','mkt-field'),i);if(pass){const eye=button(t('显示','Show'),()=>{const show=i.type==='password';i.type=show?'text':'password';eye.textContent=show?t('隐藏','Hide'):t('显示','Show');eye.setAttribute('aria-pressed',String(show))});eye.setAttribute('aria-pressed','false');w.append(eye)}return w}
const title=(z,e)=>el('h2','',t(z,e));
const row=(label,detail,control)=>add(el('div','account-item'),add(el('div','account-info'),el('h3','',label),el('div','account-sub',detail)),control);
function close(){d.close()}
function clear(){if(mounted){window.GoldyAccount?.clear?.();mounted=false}view.replaceChildren()}
d.addEventListener('close',()=>{if(d.open)return;clear();mode=null;auth='account'});
function selectMode(which,form='account'){
 auth=form;mode=which;draw();if(!d.open)d.showModal();d.scrollTop=0
}
function overview(){view.append(img(),panel(title('我的','Me'),add(el('div','gp-entries'),button(t('账户','Account'),()=>selectMode('me')),button(t('设置','Settings'),()=>selectMode('settings')))))}
function loginForm(){
 const a=window.GoldyAccount;if(!a?.mount){view.append(note(t('账户服务尚未加载，请刷新。','Account service unavailable. Reload.')));return}
 a.clear();mounted=true;const form=a.mount({mode:auth,lang:en()?'en':'zh',tr:t,node:el,link:button,
 field:accountField,
 go:x=>selectMode('me',x==='back'?'account':x),finish:()=>selectMode('me')});
 form.classList.add('account-signin');if(!user()&&auth==='account'){const g=el('div','avatar','G');g.style.margin='4px auto 12px';const h=title('登录 Goldy Account','Sign in to Goldy Account');h.style.textAlign='center';view.append(add(el('div','gp-account-heading'),g,h));}
 view.append(form)
}
function profile(u){const n=u.displayName||u.email?.split('@')[0]||'Goldy';const p=panel(el('div','avatar',n[0].toUpperCase()),add(el('div','account-person'),el('h2','',n),note(u.email||''),el('span','account-verified',t('邮箱已验证','Email verified'))));p.classList.add('account-profile','hero');view.append(p)}
function closeThen(fn){close();fn?.()}
function appAccount(){
 const u=user();if(!sharedReady()){view.append(note(t('正在核对 Goldy Account。','Checking Goldy Account.')));return}
 if(u?.emailVerified){profile(u)}else{loginForm();return}
 const local={drive:['照片与文件保存在本机或您的个人云盘','Photos and files on your device or personal drive'],marketing:['本机偏好；营销业务仍为演示','Local preferences; marketing business is still a demo'],period:['私人经期记录仅保存在本机','Private period records remain on this device']}[APP];
 const p=panel(title('数据安全','Data security'),row(t('本机保存','Device'),t(...local),el('span','account-status ok',t('本机','Local'))),row('Goldy Account',t('当前业务自动云同步尚未接通','Automatic app-data cloud sync not connected'),el('span','account-status',t('未接通','Not connected'))));
 const a=window.GoldyAppPrefsActions||{};
 if(APP==='drive'&&a.connect)p.append(row(t('个人云盘','Personal drive'),t('管理您的个人文件','Manage your own files'),button(t('管理','Manage'),()=>closeThen(a.connect),'account-manage')));
 view.append(p);const svc=window.GoldyAccount;if(!svc?.mount)return;
 svc.clear();mounted=true;const native=svc.mount({mode:'account',lang:en()?'en':'zh',tr:t,node:el,link:button,field:accountField,go:x=>selectMode('me',x==='back'?'account':x),finish:()=>selectMode('me')});native.classList.add('account-logout');view.append(add(el('div','account-actions'),native))
}
function themes(){
 const ids=[['classic','经典','Classic','#FFFFFF'],['gold','香槟流金','Champagne Gold','#D9B36A'],['pink','流金珠光粉','Pearl Pink','#E8A4C0'],['green','流金翡翠绿','Emerald Green','#85BF9B'],['blue','冰蓝琉璃','Crystal Blue','#9DBCE5'],['purple','紫晶流光','Amethyst','#B79AD9'],['sapphire','深蓝星光','Sapphire Blue','#7298CD']];
 const o=window.GoldyOnboarding, dots=el('div','gp-theme-row'),caption=note(''),box=panel(title('主题颜色','Theme colour'),dots,caption);
 if(typeof o?.setTheme!=='function'){box.append(note(t('主题服务未加载，请刷新。','Theme service unavailable. Reload.')));return box}
 let current={drive:'blue',marketing:'green',period:'pink'}[APP];try{current=o.profile?.getTheme?.()||document.body.dataset.goldyActiveTheme||localStorage.getItem(key)||current}catch{}
 const mark=()=>{dots.querySelectorAll('button').forEach((n,i)=>{const selected=ids[i][0]===current;n.setAttribute('aria-pressed',String(selected));n.textContent=selected?'✓':''});const p=ids.find(x=>x[0]===current)||ids[1];caption.textContent=t(p[1],p[2])};
 for(const [id,z,e,color] of ids){const b=button('',()=>{o.setTheme(id);try{current=o.profile?.getTheme?.()||document.body.dataset.goldyActiveTheme||localStorage.getItem(key)||current}catch{}mark()},'dot');b.style.background=color;b.setAttribute('aria-label',t(z,e));dots.append(b)}mark();return box
}
function settings(){
 view.append(themes());
 const o=window.GoldyOnboarding;if(o?.setLanguage)view.append(panel(title('语言','Language'),add(el('div','gp-entries'),button('简体中文',()=>o.setLanguage('zh')),button('English',()=>o.setLanguage('en')))));
 const a=window.GoldyAppPrefsActions||{},b=panel(title('应用设置','App settings'));
 const rows=APP==='drive'?[['photo','照片保存设置','Photo save settings'],['connect','连接个人云盘','Connect personal drive'],['diagnostic','本地数据检测','Local data check'],['about','关于软件','About']]:APP==='period'?[['cycle','经期设置','Period settings'],['export','导出私人记录','Export private records'],['import','导入私人记录','Import private records']]:[['profile','商家资料','Business profile']];
 for(const [id,z,e] of rows)if(typeof a[id]==='function')b.append(button(t(z,e),()=>closeThen(a[id]),'primary'));
 if(b.childElementCount>1)view.append(b);
 const h=panel(title('指引与隐私','Help & privacy'));
 if(o?.openGuide)h.append(button(t('添加到主屏幕','Add to Home Screen'),()=>closeThen(()=>o.openGuide()),'primary'));
 if(document.getElementById('goldy-header-share'))h.append(button(t('分享软件','Share app'),()=>closeThen(()=>document.getElementById('goldy-header-share')?.click()),'primary'));
 if(APP==='drive')for(const [url,z,e] of [['/ip/?app=drive','知识产权保护','Intellectual property'],['/privacy/?lang='+(en()?'en':'zh'),'隐私政策','Privacy policy'],['/terms/?lang='+(en()?'en':'zh'),'服务条款','Terms of service']]){const l=el('a','',t(z,e));l.href=url;l.target='_blank';l.rel='noopener noreferrer';h.append(l)}
 if(h.childElementCount>1)view.append(h);
}
function signature(){const u=user();return [sharedReady(),u?.uid||'',!!u?.emailVerified,en()].join('|')}
function draw(){if(!mode||drawing)return;drawing=true;try{clear();ownerSig=signature();view.dataset.mode=mode;
 const back=!hasMe&&mode!=='overview',heading=mode==='overview'?t('我的','Me'):mode==='settings'?t('我的设置','Settings'):user()?.emailVerified?t('我的','Me'):t('登录与账户','Account');
 const x=button(back?'‹':'×',()=>back?selectMode('overview'):close(),'close');x.setAttribute('aria-label',back?t('返回','Back'):t('关闭','Close'));
 view.append(add(el('header'),add(el('div'),el('small','','GOLDY · '+t(...brand)),el('h1','',heading)),x));
 if(mode==='overview')overview();else if(mode==='settings')settings();else appAccount()}finally{drawing=false}}
function refresh(){if(d.open&&!drawing&&ownerSig!==signature()){const y=d.scrollTop;draw();d.scrollTop=y}}
window.GoldyCompactPrefs={open:selectMode,refresh};
window.addEventListener('goldy:account-state',refresh);window.addEventListener('goldy:account-settled',refresh);window.addEventListener('goldy:languagechange',refresh);document.addEventListener('goldy:chrome-ready',refresh);window.addEventListener('goldy:brand-languagechange',()=>{if(d.open)draw()});
window.addEventListener('click',e=>{
 const b=e.target.closest?.('#goldy-header-account,#goldy-header-settings,[data-gp-open]');if(!b||b.disabled||b.closest('.gp-dialog'))return;
 e.preventDefault();e.stopImmediatePropagation();const which=b.dataset.gpOpen||(hasMe?(b.id==='goldy-header-settings'?'settings':'me'):'overview');selectMode(which)
},true);
window.addEventListener('pagehide',()=>{if(d.open)d.close();clear()});
})();
