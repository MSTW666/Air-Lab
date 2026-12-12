let libraryDB,activeId='demo',catalog=[],replaceModel;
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
  for(const c of chunks)for(let j=0;j<c.a.length;j+=3){
   const [x,y,z]=c.a.slice(j,j+3);
   const v=axis==='x'?[x,-z,y]:axis==='y'?[z,y,-x]:[-y,x,z];
   c.a[j]=v[0];c.a[j+1]=v[1];c.a[j+2]=v[2]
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
 prepareShading(meshes);
 return {meshes,size,count:new Set(chunks.map(c=>c.name)).size}
}
function dbOp(method,value){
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
}
let busy=false,replacementId=null;
async function storeImported(rec,model){
 if(replacementId){
  const id=replacementId,old=await dbOp('get',id);
  if(!old)throw Error('待替换版本已不存在。');
  if(!window.refreshAppearance&&!confirm('替换“'+old.name+'”的模型？保留重量、BOM 和所有记录，方向重置。请随后复核参数。')){replacementId=null;return false}
  rec={...rec,id,name:old.name,orientation:window.refreshAppearance?(old.orientation||[]):[]};
  if(window.refreshAppearance){model=parseModel(rec.files,rec.orientation);window.refreshAppearance=false}
  await dbOp('put',rec);replacementId=null;
  if(activeId===id){replaceModel(model,rec);libUI()}else await choose(id,rec,model);
  toast('模型已替换，原有记录已保留。');return true
 }
 await dbOp('put',rec);catalog.push({id:rec.id,name:rec.name});await choose(rec.id,rec,model);return true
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
 try{await dbOp('delete',id);localStorage.removeItem('airlab.version.'+id);catalog=catalog.filter(c=>c.id!==id);replacementId=null;libUI();toast('版本已删除。')}catch(e){alert('删除失败。'+e.message)}
}
async function choose(id,provided,parsed){
 if(busy||id===activeId)return;
 replacementId=null;
 busy=true;
 try{
  let rec=provided||(id==='demo'?null:await dbOp('get',id));
  if(id!=='demo'&&!rec)throw Error('未找到该版本');
  const model=rec?(parsed||parseModel(rec.files,rec.orientation)):null;
  let nextKey=id==='demo'?'gmaster.airlab.v2':'airlab.version.'+id;
  let raw=localStorage.getItem(nextKey),next=raw?validate(JSON.parse(raw)):defaults();
  if(!raw&&rec)next.fields.project=rec.name;
  if(!persist||corrupt)throw Error('当前记录无法保存，请先导出备份。');
  localStorage.setItem('airlab.current',id);
  activeId=id;key=nextKey;state=next;replaceModel(model,rec);loadUI();libUI();save()
 }catch(e){alert('切换失败。'+e.message);libUI()}finally{busy=false}
}
async function initLibrary(){
 const bar=$('library');
 catalog=[{id:'demo',name:'小飞机总装 · Demo 12.12'}];libUI();
 try{
 libraryDB=await new Promise((resolve,reject)=>{let req=indexedDB.open('AirLab.models',1);req.onupgradeneeded=()=>req.result.createObjectStore('models',{keyPath:'id'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
 await new Promise((resolve,reject)=>{let q=libraryDB.transaction('models').objectStore('models').openCursor();q.onsuccess=()=>{let c=q.result;if(!c)return resolve();catalog.push({id:c.key,name:c.value.name});c.continue()};q.onerror=()=>reject(q.error)});
 libUI();let id=localStorage.getItem('airlab.current');if(catalog.some(m=>m.id===id))await choose(id);
 }catch{bar.querySelector('small').textContent='模型库不可用，请允许本地存储';return}
 nativeInit();
 const management=document.createElement('div');management.className='nativeBar';
 management.innerHTML='<button id="replaceVersion">替换当前模型</button><button id="deleteVersion" class="bad">删除当前版本</button>';
 bar.after(management);
 $('replaceVersion').onclick=()=>manageModel('replace');$('deleteVersion').onclick=()=>manageModel('delete');
 $('versions').onchange=e=>choose(e.target.value);
 const step=n=>choose(catalog[(catalog.findIndex(m=>m.id===activeId)+n+catalog.length)%catalog.length].id);
 bar.onclick=e=>{const b=e.target.closest('button');if(b?.dataset.step)step(+b.dataset.step);if(b?.id==='addModel'){replacementId=null;$('modelFiles').click()}};
 let touch;bar.ontouchstart=e=>touch=e.touches[0].clientX;bar.ontouchend=e=>{let dx=e.changedTouches[0].clientX-touch;if(Math.abs(dx)>55)step(dx<0?1:-1)};
 $('modelFiles').onchange=e=>{
  const files=Array.from(e.target.files);e.target.value='';importSelection(files)
 }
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
