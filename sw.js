const CACHE='goldy-drive-shell-20261227-2356';
const SHELL=['./goldy-photo-quality.js?v=20261220-0739','./goldy-photo-quality.css?v=20261220-0739','./goldy-memory-library-scope.js?v=20261217-1547','./memory-library.html','./goldy-smart-sort.js?v=20261217-1345','./goldy-drive-me.js?v=20261218-0000','./goldy-drive-me.css?v=20261218-0000','./goldy-drive-backup.js?v=20261216-0038','./goldy-drive-language.js?v=20261217-1159','./goldy-quick-sort.js?v=20261217-0743','./goldy-quick-sort.css?v=20261217-0743','./goldy-drive-singleline.css?v=20261217-1452','./goldy-drive-singleline.js?v=20261213-1146','./goldy-header-adapter.js?v=20261219-2030','./goldy-theme-sync.css?v=20261215-2231','./','./index.html','./goldy-compact-preferences.css?v=20261227-2356','./goldy-compact-preferences.js?v=20261227-2356','./goldy-drive-me.css?v=20261217-0013','./goldy-header-adapter.js?v=20261217-0013','./album.css?v=20261220-0729','./album.js?v=20261227-2356','./goldy-photo-crop.js?v=20261215-2333','./goldy-drive-import.js?v=20261215-2312','./goldy-photo-date.js?v=20261215-2301','./manifest.webmanifest?v=20261218-0000','./manifest-en.webmanifest?v=20261218-0000','./goldy-album-icon-27592f8be8-180.png','./goldy-album-icon-27592f8be8-192.png','./goldy-album-icon-27592f8be8-512.png'];
const scope=new URL(self.registration.scope);
const SHARED_CACHE='goldy-drive-public-shared-20261227-2356';
const ENTRY='/english/shared/chrome/current/goldy-loader.js', MANIFEST='/english/shared/chrome/current/manifest.json';
const isShared=u=>u.origin===scope.origin&&/^\/(english\/shared\/|common-code\/)/.test(u.pathname)&&/\.(css|js|json)$/.test(u.pathname);
async function precacheShared(){
 const res=await fetch(MANIFEST,{cache:'reload'});if(!res.ok)throw Error('shared manifest unavailable');
 const manifest=await res.clone().json(),recipe=manifest.integration,rev=String(manifest.dependencyRevision||manifest.version);
 const paths=new Set([ENTRY,ENTRY+'?v=20261218-0000',...recipe.cacheSameOriginPaths]);
 for(const p of [...recipe.stylesInOrder,...recipe.deferredScriptsInOrder.filter(x=>x.path).map(x=>x.path)]){const u=new URL(p,scope);u.searchParams.set('goldy-rev',rev);paths.add(u.href)}
 paths.delete(MANIFEST);
 const reqs=[...paths].map(p=>{const u=new URL(p,scope);if(!isShared(u))throw Error('Unexpected shared cache path');return new Request(u,{cache:'reload'})});
 const cache=await caches.open(SHARED_CACHE);await cache.addAll(reqs);await cache.put(MANIFEST,res);
}
async function precacheShell(){
 const c=await caches.open(CACHE);
 await c.addAll(SHELL.map(p=>new Request(new URL(p,scope),{cache:'reload'})));
 const [root,index,album,library]=await Promise.all(['./','./index.html','./album.js?v=20261227-2356','./memory-library.html'].map(p=>c.match(p).then(r=>r.text())));
 if(![root,index,library].every(html=>html.includes('album.js?v=20261227-2356'))||![root,index].every(html=>html.includes('goldy-compact-preferences.js?v=20261227-2356')&&html.includes('goldy-compact-preferences.css?v=20261227-2356'))||!album.includes("const VERSION='20261227-2356'"))throw Error('Drive shell revision mismatch');
}
self.addEventListener('install',e=>e.waitUntil(Promise.all([precacheShell(),precacheShared()]).then(()=>self.skipWaiting())));
const obsolete=k=>k==='goldy-drive-public-shared-v1'||(/^goldy-drive-shell-\d{8}-\d{4}$/.test(k)&&k<CACHE)||(/^goldy-drive-public-shared-\d{8}-\d{4}$/.test(k)&&k<SHARED_CACHE);
const pruneOld=()=>caches.keys().then(keys=>Promise.all(keys.filter(obsolete).map(k=>caches.delete(k))));
self.addEventListener('activate',e=>e.waitUntil(pruneOld().then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data?.type==='goldy-drive-shell-version'&&e.ports?.[0])e.ports[0].postMessage({version:'20261227-2356'});});
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==scope.origin)return;
 if(isShared(u)){e.respondWith((async()=>{const c=await caches.open(SHARED_CACHE);try{const r=await fetch(new Request(e.request,{cache:'no-cache'}));if(r.ok){try{await c.put(e.request,r.clone())}catch{} }return r}catch{return(await c.match(e.request))||Response.error()}})());return}
 if(!u.pathname.startsWith(scope.pathname))return;
 // A retiring worker can finish an outstanding static request after the activation sweep.
 // Only the active, fully-installed worker sweeps its old app-owned static caches on navigation.
 if(e.request.mode==='navigate')e.waitUntil(pruneOld().catch(()=>{}));
 e.respondWith(fetch(e.request).catch(async()=>{const c=await caches.open(CACHE);return(await c.match(e.request))||(e.request.mode==='navigate'&&u.pathname===new URL('./memory-library.html',scope).pathname?await c.match('./memory-library.html'):e.request.mode==='navigate'&&await c.match('./index.html'))||Response.error()}));
});
