// Local-only visual matching. No external requests, face recognition, or semantic model.
export function screenshotEvidence(x){
 return x?.screenshot===true||/(?:^|[\s_.-])(?:screenshot|screen[\s_-]?shot|screen[\s_-]?capture|截屏|截图|屏幕快照)(?:[\s_.-]|\d|$)/i.test(x?.name||'')||/截图|截屏|屏幕快照/.test(x?.name||'');
}
export function pixelFeature(data,w,h,ratio){
 if(w!==9||h!==8||data.length!==w*h*4)return null;
 const lum=(i)=>{const k=i*4;return .299*data[k]+.587*data[k+1]+.114*data[k+2]};
 let hash='',r=0,g=0,b=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,k=i*4;r+=data[k];g+=data[k+1];b+=data[k+2];if(x<8)hash+=lum(i)>lum(i+1)?'1':'0'}
 return {hash,rgb:[r,g,b].map(n=>Math.round(n/(w*h))),ratio};
}
export function similar(a,b,max=7){
 if(!a||!b||a.hash?.length!==64||b.hash?.length!==64||!a.ratio||!b.ratio||!a.rgb||!b.rgb)return false;
 if(Math.abs(Math.log(a.ratio/b.ratio))>.22)return false;
 if(a.rgb.reduce((s,n,i)=>s+Math.abs(n-b.rgb[i]),0)>72)return false;
 let d=0;for(let i=0;i<64;i++)if(a.hash[i]!==b.hash[i]&&++d>max)return false;
 return true;
}
export function cluster(rows,features){
 const groups=[];for(const x of rows){const q=features[x.id]?.f;if(!q)continue;const g=groups.find(g=>similar(q,features[g[0].id]?.f));if(g)g.push(x);else groups.push([x]);}
 return groups.filter(g=>g.length>1).map(g=>({id:'sim:'+g[0].id,ids:g.map(x=>x.id)}));
}
export async function imageFeature(blob){
 let img,url;
 try{
  if(typeof createImageBitmap==='function'){try{img=await createImageBitmap(blob,{resizeWidth:90,resizeHeight:80,resizeQuality:'low'})}catch{}}
  // Preserve actual aspect ratio: use natural dimensions from a local image.
  if(img){img.close?.();img=null}
  url=URL.createObjectURL(blob);img=await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('decode'));i.src=url});
  const ratio=img.naturalWidth/img.naturalHeight;if(!Number.isFinite(ratio)||ratio<=0)return null;
  const canvas=document.createElement('canvas');canvas.width=9;canvas.height=8;const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)return null;
  ctx.fillStyle='#fff';ctx.fillRect(0,0,9,8);ctx.drawImage(img,0,0,9,8);const p=ctx.getImageData(0,0,9,8);return pixelFeature(p.data,9,8,ratio);
 }catch{return null}finally{img?.close?.();if(url)URL.revokeObjectURL(url)}
}
