let nativeReading=false;
function swTransform(bytes,m){
  const v=new Float32Array(bytes),a=new Float64Array(v.length);
  for(let j=0;j<v.length;j+=3){
   for(let k=0;k<3;k++){
    const coord=((v[j]*m[k]+v[j+1]*m[k+3]+v[j+2]*m[k+6])*m[12]+m[9+k])*1000;
    a[j+k]=coord*(k===2?1:-1);
   }
  }
  return a;
}
function swChunks(files){
 return files.flatMap(f=>(f.surfaces?.length?f.surfaces.map((s,i)=>({...f,...s,cadEdges:i===0?f.cadEdges:undefined})): [f])).map(f=>{
  return {name:f.name,a:swTransform(f.bytes,f.matrix),line:f.cadEdges?swTransform(f.cadEdges,f.matrix):null,appearance:f.appearance,material:f.material,metallic:f.metallic}
 })
}
function swInfo(rec,model){
 let s=rec.sw,tree=new Map();
 const edgeSummary=model.cadParts?`<p>线框来源：SW 实体 CAD 边线 · ${model.cadEdgeCount} 条 · ${model.cadParts}/${model.count} 个零件实例。曲线显示采样容差 0.02 mm。${model.cadEdgeFailed?'有 '+model.cadEdgeFailed+' 条边未能读取，请核对下方警告。':''}</p>`:'<p>此版本尚未保存 CAD 边线，当前使用网格特征边。点击“更新 CAD 边线”可从原总装补读。</p>';
 for(let f of rec.files){
  let path=f.name.split('/'),node=tree;
  for(let p of path){if(!node.has(p))node.set(p,new Map());node=node.get(p)}
 }
 function show(t){return [...t].map(([part,children])=>children.size?`<details open><summary>${esc(part)} · 子装配体</summary><div style="padding-left:15px">${show(children)}</div></details>`:`<div>└ ${esc(part)}</div>`).join('')}
 modal('SOLIDWORKS · 装配结构',`<p>${esc(rec.name)} · ${rec.files.length} 个零件实例 · ${s.unique} 种网格</p>${edgeSummary}<p>显示网格外廓约 ${model.size.map(v=>fmt(v,2)).join(' × ')} mm。未写入实测栏。</p><p>读取活动配置的实例层级与装配位置，跳过 ${s.skipped} 个隐藏或压缩项。爆炸方向由空间位置估算，不求解配合约束。</p>${s.err||s.warn||s.warnings.length?`<div class="notice">SOLIDWORKS 打开返回码 ${s.err} / 警告 ${s.warn}。请复核引用。${s.err&2?"检测到文件未找到标志，请用 SOLIDWORKS 核查外部引用。":""}${s.warnings.length?"未载入项如下。":"未发现未解析的可见实例。"}<br>${s.warnings.map(esc).join('<br>')}</div>`:''}<div style="max-height:38vh;overflow:auto;line-height:1.9;margin-top:12px">${show(tree)}</div>`)
}
function nativeInit(){
 const bridge=window.chrome?.webview;
 let updatingEdges=false;
 const host=$('library');
 const controls=document.createElement('div');controls.className='nativeBar';
 controls.innerHTML='<button id="openSW" class="primary">导入总装 .SLDASM</button><button id="folderSW">装配文件夹</button><small id="swText">仅处理本机文件 · 使用已保存的活动配置</small>';
 host.after(controls);
 const orient=document.createElement('div');orient.className='nativeBar';orient.id='orientation';
 orient.innerHTML='<small>模型方向</small><button data-axis="flip">上下翻转</button><button data-axis="x">X 轴转 90°</button><button data-axis="y">Y 轴转 90°</button><button data-axis="z">Z 轴转 90°</button><button data-axis="reset">恢复导入方向</button><small>自动保存到当前版本</small>';
 controls.after(orient);
 const edgesButton=document.createElement('button');edgesButton.id='refreshCadEdges';edgesButton.textContent='更新 CAD 边线';controls.append(edgesButton);
 edgesButton.onclick=async()=>{
  if(nativeReading||busy)return toast('请等待当前模型读取完成。');
  if(activeId==='demo')return toast('请先选择导入的 SOLIDWORKS 版本。');
  if(!bridge)return help();
  const rec=await dbOp('get',activeId);
  if(!rec?.sw?.sourcePath)return toast('此版本没有 SW 源文件路径，请使用替换模型选择原总装。');
  replacementId=activeId;window.refreshAppearance=true;
  updatingEdges=true;busy=true;edgesButton.disabled=true;edgesButton.textContent='正在读取 CAD 边线…';
  bridge.postMessage('reload:'+rec.sw.sourcePath);
 };
 orient.onclick=async e=>{
  const axis=e.target.closest('button')?.dataset.axis;if(!axis)return;
  if(activeId==='demo')return toast('请先选择你导入的模型版本。');
  if(busy)return;
  busy=true;
  try{
   const rec=await dbOp('get',activeId);
   rec.orientation=axis==='reset'?[]:[...(rec.orientation||[]),...(axis==='flip'?['x','x']:[axis])];
   const model=parseModel(rec.files,rec.orientation);
   await dbOp('put',rec);cacheParsedModel(rec.id,model);replaceModel(model,rec);toast('方向已保存，切换版本或重启后仍会保留。')
  }catch(err){alert('方向校正失败。'+err.message)}finally{busy=false}
 };
 const help=()=>modal('直接导入 SOLIDWORKS','<p>请双击同目录的 AirLab.exe，使用顶部拖放区或总装选择器。普通浏览器无法直接调用本机 SOLIDWORKS。</p><p>需要 Windows、已授权的 SOLIDWORKS、配套 eDrawings 和 WebView2。请保留零件、子装配体及其引用目录。原浏览器中的记录可通过 JSON 迁移。</p>');
 window.routeAssembly=file=>{
  if(!bridge)return help();
  if(bridge.postMessageWithAdditionalObjects){
   try{bridge.postMessageWithAdditionalObjects('drop',[file]);return}catch{}
  }
  bridge.postMessage('open')
 };
 $('openSW').onclick=()=>bridge?bridge.postMessage('open'):help();
 $('folderSW').onclick=()=>bridge?bridge.postMessage('folder'):help();
 if(!bridge)$('swText').textContent='直接导入请打开同目录 AirLab.exe';
 document.addEventListener('dragover',e=>{e.preventDefault();e.dataTransfer.dropEffect='copy'});
 document.addEventListener('drop',e=>{
  e.preventDefault();
  if(e.dataTransfer.items[0]?.webkitGetAsEntry?.()?.isDirectory){
   if(!bridge)return help();
   return window.routeAssembly(e.dataTransfer.files[0]);
  }
  if(e.dataTransfer.files.length)importSelection(Array.from(e.dataTransfer.files))
 });
 if(!bridge)return;
 bridge.addEventListener('message',async e=>{
  const s=e.data;
  if(s.type==='swBusy'){nativeReading=!!s.value;edgesButton.disabled=nativeReading;return;}
  if(s.type==='swError'){
   if(updatingEdges){updatingEdges=false;busy=false;replacementId=null;window.refreshAppearance=false;edgesButton.disabled=false;edgesButton.textContent='更新 CAD 边线';toast('CAD 边线更新失败，现有模型及记录已保留。请检查源文件路径。')}
   return;
  }
  if(s.type!=='sw')return;
  const refreshedEdges=updatingEdges;
  if(updatingEdges){updatingEdges=false;busy=false;edgesButton.disabled=false;edgesButton.textContent='更新 CAD 边线'}
  try{
   if(!persist||corrupt||busy)throw Error('当前记录暂不可保存，请先备份。');
   const buffers=s.geometry.map(str=>Uint8Array.from(atob(str),c=>c.charCodeAt(0)).buffer);
   const files=s.instances.map(i=>({name:i.name,conf:i.conf,matrix:i.matrix,bytes:buffers[i.idx],appearance:i.appearance,material:i.material,cadEdges:i.cadEdges?buffers[i.cadEdges.idx]:undefined,cadEdgeCount:i.cadEdges?.count,cadEdgeFailed:i.cadEdges?.failed,cadEdgeTolerance:i.cadEdges?.tolerance,surfaces:i.surfaces?.map(t=>({...t,bytes:buffers[t.idx]}))}));
   const id=Date.now()+'-'+crypto.randomUUID();
   let name=s.name,n=1;while(catalog.some(c=>c.name===name))name=s.name+' · V'+(++n);
   const rec={id,name,files,sw:{sourcePath:s.sourcePath,unique:s.unique||buffers.length,skipped:s.skipped,err:s.err,warn:s.warn,warnings:s.warnings}};
   const model=parseModel(files);if(!await storeImported(rec,model)){bridge.postMessage('result:已取消替换');return}
   switchTab('overview');if(refreshedEdges)document.querySelector('[data-mode=wire]').click();else if(model.count>1)document.querySelector('[data-mode=explode]').click();
   const msg=name+' · '+model.count+' 个实例 · '+model.cadEdgeCount+' 条 CAD 边线'+(model.cadEdgeFailed?' · 部分边线未读取':'')+(s.err||s.warn||s.warnings.length?' · 请在详情核对引用':' · 已导入');
   $('swText').textContent=msg;bridge.postMessage('result:'+msg)
  }catch(err){replacementId=null;window.refreshAppearance=false;bridge.postMessage('result:导入失败 · '+err.message)}
 });
 bridge.postMessage('ready')
}
