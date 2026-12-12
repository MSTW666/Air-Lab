let libraryDB,activeId='demo',catalog=[],replaceModel;
const parsedModels=new Map();
function cacheParsedModel(id,model){
 parsedModels.delete(id);parsedModels.set(id,model);
 while(parsedModels.size>3)parsedModels.delete(parsedModels.keys().next().value);
 return model;
}
function warmModelCache(){
 const ids=catalog.filter(c=>c.id!=='demo').slice(0,3).map(c=>c.id);
 const run=async()=>{
  if(busy||nativeReading){setTimeout(run,400);return;}
  const id=ids.shift();if(!id)return;
  try{if(!parsedModels.has(id)){const rec=await dbOp('get',id);if(rec)cacheParsedModel(id,parseModel(rec.files,rec.orientation))}}catch(e){console.warn('模型预缓存未完成',e)}
  if(ids.length)schedule();
 };
 const schedule=()=>typeof requestIdleCallback==='function'?requestIdleCallback(run,{timeout:1800}):setTimeout(run,500);
 schedule();
}
// Weld by position across render/material chunks belonging to the same part.
// Keep open boundaries and creases, never coplanar tessellation diagonals.
function prepareFeatureEdges(meshes){
 const parts=new Map(),lists=meshes.map(()=>[]),crease=Math.cos(25*Math.PI/180);
 meshes.forEach((m,mi)=>{
  if(!parts.has(m.name))parts.set(m.name,new Map());
  const edges=parts.get(m.name),p=m.pos,f=m.faces;
  const key=i=>p[i*3]+','+p[i*3+1]+','+p[i*3+2];
  for(let t=0;t<f.length;t+=3){
   const ids=[f[t],f[t+1],f[t+2]],a=ids[0]*3,b=ids[1]*3,c=ids[2]*3;
   const u=[p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]],v=[p[c]-p[a],p[c+1]-p[a+1],p[c+2]-p[a+2]];
   let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n);
   if(!len)continue;n=n.map(x=>x/len);
   for(let j=0;j<3;j++){
    const x=ids[j],y=ids[(j+1)%3],kx=key(x),ky=key(y);if(kx===ky)continue;
    const k=kx<ky?kx+'|'+ky:ky+'|'+kx,old=edges.get(k);
    if(old){old.count++;if(Math.abs(old.n[0]*n[0]+old.n[1]*n[1]+old.n[2]*n[2])<crease)old.sharp=true}
    else edges.set(k,{mi,x,y,n,count:1,sharp:false});
   }
  }
 });
 for(const edges of parts.values())for(const e of edges.values())if(e.count===1||e.sharp||e.count>2)lists[e.mi].push(e.x,e.y);
 meshes.forEach((m,i)=>m.edges=new Uint16Array(lists[i]));
}
function parseModel(files,orientation=[]){
 let chunks=[],total=0;
 const native=!!files[0]?.matrix; if(native){chunks=swChunks(files);total=chunks.reduce((n,c)=>n+c.a.length/9,0)}else for(let file of files){
  const data=file.bytes,d=new DataView(data),obj=/\.obj$/i.test(file.name);
  let a=[],name=file.name;
  function push(...v){if(v.length!==9||!v.every(Number.isFinite))throw Error('顶点数据无效');if(++total>1000000)throw Error('单版本最多 100 万三角面，请简化模型');a.push(...v)}
  function flush(){if(a.length)chunks.push({name,a});a=[]}
  if(!obj&&data.byteLength>=84&&84+d.getUint32(80,true)*50===data.byteLength){
   for(let i=96;i<data.byteLength;i+=50)push(...Array.from({length:9},(_,k)=>d.getFloat32(i+4*k,true)))
  }else{
   const vs=[];let tri=[];
   for(let line of new TextDecoder().decode(data).split(/\r?\n/)){
    let [k,...v]=line.split('#')[0].trim().split(/\s+/);
    if(obj&&['o','g'].includes(k)||!obj&&k==='solid'){flush();name=v.join(' ')||file.name}
    if(obj&&k==='v')vs.push(v.slice(0,3).map(Number));
    if(obj&&k==='f'){
     let p=v.map(t=>{let j=Number(t.split('/')[0]);return vs[j<0?vs.length+j:j-1]});
     for(let i=2;i<p.length;i++)push(...p[0],...p[i-1],...p[i])
    }
    if(!obj&&k==='vertex'){tri.push(...v.map(Number));if(tri.length===9){push(...tri);tri=[]}}
   }
  }
  flush()
 }
 for(const axis of orientation){
  if(!['x','y','z'].includes(axis))continue;
  for(const c of chunks)for(const points of [c.a,c.line].filter(Boolean))for(let j=0;j<points.length;j+=3){
   const [x,y,z]=points.slice(j,j+3);
   const v=axis==='x'?[x,-z,y]:axis==='y'?[z,y,-x]:[-y,x,z];
   points[j]=v[0];points[j+1]=v[1];points[j+2]=v[2]
  }
 }
 if(!total)throw Error('没有可展示的三角面');
 if(!native&&chunks.length===1){
  let {name,a}=chunks[0],map=new Map(),parents=Int32Array.from({length:total},(_,i)=>i);
  function root(i){while(i!==parents[i]){parents[i]=parents[parents[i]];i=parents[i]}return i}
  for(let j=0;j<a.length;j+=3){let id=a[j]+','+a[j+1]+','+a[j+2],i=Math.floor(j/9);if(map.has(id))parents[root(i)]=root(map.get(id));else map.set(id,i)}
  let groups=new Map();
  for(let i=0;i<total;i++){let r=root(i);if(!groups.has(r))groups.set(r,{name:name+' · '+(groups.size+1),a:[]});groups.get(r).a.push(...a.slice(i*9,i*9+9))}
  chunks=[...groups.values()]
 }
 if(chunks.length>3000)throw Error('分组超过 3000，请按零件重新导出。');
 const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
 for(const {a} of chunks)a.forEach((v,i)=>{let k=i%3;lo[k]=Math.min(v,lo[k]);hi[k]=Math.max(v,hi[k])});
 const size=hi.map((x,k)=>x-lo[k]),scale=142/Math.max(...size),center=hi.map((x,k)=>(x+lo[k])/2);
 if(!isFinite(scale))throw Error('模型范围无效');
 const groups=new Map();
 if(native)for(const c of chunks){
  let parent=c.name.split('/')[0];
  if(!groups.has(parent))groups.set(parent,{sum:[0,0,0],n:0});
  let g=groups.get(parent);
  for(let j=0;j<c.a.length;j+=3){for(let k=0;k<3;k++)g.sum[k]+=c.a[j+k]-center[k];g.n++}
 }
 let meshes=[];
 const bounds=new Map();
 for(const c of chunks){
  if(!bounds.has(c.name))bounds.set(c.name,{lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]});
  const box=bounds.get(c.name);
  c.a.forEach((v,j)=>{let k=j%3;box.lo[k]=Math.min(box.lo[k],v);box.hi[k]=Math.max(box.hi[k],v)})
 }
 chunks.forEach(({a,name,appearance,material,metallic},i)=>{
  const l=[Infinity,Infinity,Infinity],h=l.map(x=>-x);
  a.forEach((v,j)=>{let k=j%3;a[j]=(v-center[k])*scale;l[k]=Math.min(l[k],a[j]);h[k]=Math.max(h[k],a[j])});
  const box=bounds.get(name);
  let vec=box.hi.map((v,k)=>((v+box.lo[k])/2-center[k])*scale),length=Math.hypot(...vec);
  if(length<2){const ordinal=[...bounds.keys()].indexOf(name);let angle=ordinal*2.4;vec=[Math.cos(angle),ordinal%2?-.8:.8,Math.sin(angle)];length=Math.hypot(...vec)}
  let shift=vec.map(x=>x*60/length);
  if(native&&name.includes('/')){
   let g=groups.get(name.split('/')[0]),v=g.sum.map(x=>x/g.n*scale);
   const norm=Math.hypot(...v)||1;
   shift=v.map((x,k)=>x*68/norm+(vec[k]-x)*.46);
  }else if(native){
   shift=vec.map((x,k)=>x*(44+Math.min(25,length*.45))/length);
  }
  for(let s=0;s<a.length;s+=196605){
   let n=Math.min(196605,a.length-s)/3,pos=new Int16Array(n*3),nor=new Int8Array(n*4),faces=new Uint16Array(n),edges=new Uint16Array(n*2);
   for(let j=0;j<n;j+=3){
    let t=s+j*3,x=a[t+3]-a[t],y=a[t+4]-a[t+1],z=a[t+5]-a[t+2],u=a[t+6]-a[t],v=a[t+7]-a[t+1],w=a[t+8]-a[t+2];
    let normal=[y*w-z*v,z*u-x*w,x*v-y*u],len=Math.hypot(...normal)||1;
    for(let b=0;b<3;b++){let q=j+b;faces[q]=q;edges[q*2]=q;edges[q*2+1]=j+(b+1)%3;nor[q*4+3]=-1;for(let k=0;k<3;k++){pos[q*3+k]=Math.round(a[s+q*3+k]*200);nor[q*4+k]=Math.round(normal[k]*127/len)}}
   }
   const valid=Array.isArray(appearance)&&appearance.slice(0,3).every(x=>Number.isFinite(x)&&x>=0&&x<=1);
   meshes.push({id:i+100,name,pos,nor,faces,edges,shift,color:valid?appearance.slice(0,3):[.55,.56,.58],carbon:/carbon fiber|碳纤维|Thornel/i.test(material||'')?1:0,texScale:1/(scale*31.75),finish:[valid?Math.max(0,appearance[5]||0):.25,valid?Math.max(0,appearance[6]||0):.4,/alumin|铝|steel|钢|titan|钛|copper|铜|brass/i.test(material||'')?1:0],material:material||''})
  }
 });
 prepareFeatureEdges(meshes);
 prepareShading(meshes);
 const cadNames=new Set(chunks.filter(c=>c.line!==null&&c.line!==undefined).map(c=>c.name));
 for(const m of meshes)if(cadNames.has(m.name))m.edges=new Uint16Array(0);
 for(const c of chunks)if(c.line?.length){
  const source=meshes.find(m=>m.name===c.name),line=c.line;
  for(let s=0;s<line.length;s+=196602){
   const length=Math.min(196602,line.length-s),n=length/3,pos=new Int16Array(length),nor=new Int8Array(n*4);
   for(let j=0;j<length;j++)pos[j]=Math.round((line[s+j]-center[j%3])*scale*200);
   for(let j=0;j<n;j++){nor[j*4+1]=127;nor[j*4+3]=-1}
   meshes.push({...source,pos,nor,faces:new Uint16Array(0),edges:Uint16Array.from({length:n},(_,i)=>i),lineOnly:true});
  }
 }
 return {meshes,size,count:new Set(chunks.map(c=>c.name)).size,cadParts:cadNames.size,cadEdgeCount:files.reduce((n,f)=>n+(f.cadEdgeCount||0),0),cadEdgeFailed:files.reduce((n,f)=>n+(f.cadEdgeFailed||0),0)}
}
function dbOp(method,value){
 if(sharedData){
  if(method==='get')return Promise.resolve(shareModels.get(value));
  if(method==='put'){shareModels.set(value.id,value);return Promise.resolve(value.id)}
  if(method==='delete'){shareModels.delete(value);return Promise.resolve()}
 }
 return new Promise((resolve,reject)=>{
  const tx=libraryDB.transaction('models',['put','delete'].includes(method)?'readwrite':'readonly'),req=tx.objectStore('models')[method](value);
  tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error)
 })
}
function libUI(){
 const index=catalog.findIndex(m=>m.id===activeId);
 $('versions').innerHTML=catalog.map((m,i)=>'<option value="'+m.id+'">'+String(i+1).padStart(2,'0')+'  /  '+esc(m.name)+'</option>').join('');
 $('versions').value=activeId;
 for(let b of $$('#library [data-step]'))b.disabled=catalog.length<2;
 $('versionCount').textContent=(index+1)+' / '+catalog.length
 if(typeof syncOrbitCatalog==='function')syncOrbitCatalog();
}
let busy=false,replacementId=null;
async function storeImported(rec,model){
 if(replacementId){
  const id=replacementId,old=await dbOp('get',id);
  if(!old)throw Error('待替换版本已不存在。');
  if(!window.refreshAppearance&&!confirm('替换“'+old.name+'”的模型？保留重量、BOM 和所有记录，方向重置。请随后复核参数。')){replacementId=null;return false}
  rec={...rec,id,name:old.name,orientation:window.refreshAppearance?(old.orientation||[]):[]};
  if(window.refreshAppearance){model=parseModel(rec.files,rec.orientation);window.refreshAppearance=false}
  await dbOp('put',rec);cacheParsedModel(rec.id,model);replacementId=null;
  if(activeId===id){replaceModel(model,rec);libUI()}else await choose(id,rec,model);
  toast('模型已替换，原有记录已保留。');return true
 }
 await dbOp('put',rec);cacheParsedModel(rec.id,model);catalog.push({id:rec.id,name:rec.name});await choose(rec.id,rec,model);return true
}
async function manageModel(action){
 if(busy)return;
 if(activeId==='demo')return toast('请选择导入的版本，内置 Demo 不能删除或替换。');
 if(action==='replace'){
  replacementId=activeId;
  modal('替换当前模型','<p>新模型沿用当前版本名称和已填记录。选择文件后还需确认替换。</p><div class="actions"><button id="replaceSW">SLDASM 总装</button><button id="replaceFolder">装配文件夹</button><button id="replaceMesh">OBJ / STL</button></div>');
  for(const [id,target] of [['replaceSW','openSW'],['replaceFolder','folderSW'],['replaceMesh','modelFiles']])$(id).onclick=()=>{$('modal').close();$(target).click()};
  return
 }
 const id=activeId,name=catalog.find(c=>c.id===id).name;
 if(!confirm('删除“'+name+'”？该版本模型、重量、BOM、检查及测试记录将一并删除。建议先导出 JSON。电脑上的源 CAD 文件会保留。'))return;
 await choose('demo');if(activeId!=='demo')return;
 try{await dbOp('delete',id);parsedModels.delete(id);appStorage.removeItem(versionKey(id));catalog=catalog.filter(c=>c.id!==id);replacementId=null;libUI();toast('版本已删除。')}catch(e){alert('删除失败。'+e.message)}
}
async function choose(id,provided,parsed,options={}){
 if(busy){libUI();return;}
 if(id===activeId)return;
 replacementId=null;
 busy=true;
 try{
  let rec=provided||(id==='demo'?null:await dbOp('get',id));
  if(id!=='demo'&&!rec)throw Error('未找到该版本');
  const model=rec?cacheParsedModel(id,parsed||parsedModels.get(id)||parseModel(rec.files,rec.orientation)):null;
  let nextKey=versionKey(id);
  let raw=appStorage.getItem(nextKey),next=raw?validate(JSON.parse(raw)):defaults();
  if(!raw&&rec)next.fields.project=rec.name;
  if(!persist||corrupt)throw Error('当前记录无法保存，请先导出备份。');
  appStorage.setItem(currentVersionKey(),id);
  activeId=id;key=nextKey;state=next;
  const transition=replaceModel(model,rec,options);loadUI();libUI();save();await transition;
 }catch(e){alert('切换失败。'+e.message);libUI()}finally{busy=false}
}
async function initLibrary(){
 const bar=$('library');
 catalog=[{id:'demo',name:'小飞机总装 · Demo 12.12'}];libUI();
 if(sharedData){
  catalog=sharedData.catalog.map(c=>({...c}));libUI();
  bar.querySelector('small').textContent='离线分享版 · 已内置 '+catalog.length+' 个版本 · 左右切换查看';
  $('addModel').hidden=true;
  const current=appStorage.getItem(currentVersionKey())||sharedData.current;
  if(catalog.some(c=>c.id===current))await choose(current);
  bindLibraryNavigation();setupOrbitScene();warmModelCache();return;
 }
 try{
 libraryDB=await new Promise((resolve,reject)=>{let req=indexedDB.open('AirLab.models',1);req.onupgradeneeded=()=>req.result.createObjectStore('models',{keyPath:'id'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
 await new Promise((resolve,reject)=>{let q=libraryDB.transaction('models').objectStore('models').openCursor();q.onsuccess=()=>{let c=q.result;if(!c)return resolve();catalog.push({id:c.key,name:c.value.name});c.continue()};q.onerror=()=>reject(q.error)});
 libUI();let id=appStorage.getItem(currentVersionKey());if(catalog.some(m=>m.id===id))await choose(id);
 }catch{bar.querySelector('small').textContent='模型库不可用，请允许本地存储';return}
 nativeInit();
 setupShareButton();
 const management=document.createElement('div');management.className='nativeBar';
 management.innerHTML='<button id="replaceVersion">替换当前模型</button><button id="deleteVersion" class="bad">删除当前版本</button>';
 bar.after(management);
 $('replaceVersion').onclick=()=>manageModel('replace');$('deleteVersion').onclick=()=>manageModel('delete');
 setupModelManager();
 bindLibraryNavigation();
 setupOrbitScene();
 warmModelCache();
 $('modelFiles').onchange=e=>{
  const files=Array.from(e.target.files);e.target.value='';importSelection(files)
 }
}
function setupModelManager(){
 const bar=$('library'),manager=document.createElement('details');manager.id='modelManager';
 manager.innerHTML='<summary>模型管理 <span aria-hidden="true">⌄</span></summary><div class="managerBody"><div class="managerHeading"><b>模型管理</b><button type="button" class="flat" aria-label="关闭模型管理">'+icon('close')+'</button></div><div class="managerImports nativeBar"></div></div>';
 const body=manager.querySelector('.managerBody'),imports=manager.querySelector('.managerImports');
 for(const id of ['addModel','shareBuild'])if($(id))imports.append($(id));
 const note=bar.querySelector('small');if(note)body.append(note);
 for(const row of [...bar.parentElement.querySelectorAll('.nativeBar')])if(!manager.contains(row))body.append(row);
 bar.append(manager);
 manager.querySelector('.managerHeading button').onclick=()=>manager.open=false;
 document.addEventListener('click',e=>{if(!manager.contains(e.target))manager.open=false});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')manager.open=false});
}
function bindLibraryNavigation(){
 const bar=$('library');
 $('versions').onchange=e=>{const direction=Math.sign(catalog.findIndex(c=>c.id===e.target.value)-catalog.findIndex(c=>c.id===activeId))||1;choose(e.target.value,undefined,undefined,{animate:true,direction})};
 bar.onclick=e=>{const b=e.target.closest('button');if(b?.dataset.step)stepModel(+b.dataset.step);if(b?.id==='addModel'){replacementId=null;$('modelFiles').click()}};
 let touch;bar.ontouchstart=e=>touch=e.target.closest('#modelManager')?null:e.touches[0].clientX;bar.ontouchend=e=>{if(touch==null)return;let dx=e.changedTouches[0].clientX-touch;if(Math.abs(dx)>55)stepModel(dx<0?1:-1);touch=null};
}
function stepModel(direction,dragOffset=0){
 if(busy||nativeReading||catalog.length<2)return Promise.resolve(false);
 const id=catalog[(catalog.findIndex(m=>m.id===activeId)+direction+catalog.length)%catalog.length].id;
 return choose(id,undefined,undefined,{animate:true,direction,dragOffset});
}
async function importSelection(list){
  if(!list.length)return;
  const assemblies=list.filter(f=>/\.sldasm$/i.test(f.name));
  if(assemblies.length>1)return $('folderSW').click();
  if(assemblies.length===1)return window.routeAssembly(assemblies[0]);
  if(list.some(f=>!/\.(obj|stl)$/i.test(f.name)))return alert('请选择 OBJ 或 STL。SOLIDWORKS 请使用“导入总装 .SLDASM”或“装配文件夹”，单独的 SLDPRT 不是总装。');
  try{
   if(list.reduce((v,x)=>v+x.size,0)>80000000)throw Error('单版本文件合计请控制在 80 MB 内');
   let name=prompt('版本名称。多选文件将作为同一总装，须共用坐标系。',list[0].name.replace(/\.[^.]+$/,''))?.trim();if(!name)return;
   let files=await Promise.all(list.map(async f=>({name:f.name,bytes:await f.arrayBuffer()})));
   let rec={id:Date.now()+'-'+crypto.randomUUID(),name,files},parsed=parseModel(files);
   if(!await storeImported(rec,parsed))return;
   if(activeId===rec.id){if(parsed.count>1)document.querySelector('[data-mode=explode]').click();toast(parsed.count>1?'已生成爆炸图 · '+parsed.count+' 个分组':'单一连续网格，无法自动分件。请导入分组 OBJ 或多个零件 STL。')}
  }catch(e){alert('导入失败。'+e.message)}
 }
