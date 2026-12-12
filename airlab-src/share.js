let sharedData=null,sharePrefix='',shareStorageVolatile=false;
const shareRecords=new Map(),shareModels=new Map();
const appStorage={
 getItem(k){try{return localStorage.getItem(k)??shareRecords.get(k)??null}catch(e){if(!sharedData)throw e;shareStorageVolatile=true;return shareRecords.get(k)??null}},
 setItem(k,v){if(sharedData)shareRecords.set(k,String(v));try{localStorage.setItem(k,v)}catch(e){if(!sharedData)throw e;shareStorageVolatile=true}},
 removeItem(k){shareRecords.delete(k);try{localStorage.removeItem(k)}catch(e){if(!sharedData)throw e;shareStorageVolatile=true}}
};
function versionKey(id){return sharePrefix+(id==='demo'?'gmaster.airlab.v2':'airlab.version.'+id)}
function currentVersionKey(){return sharePrefix+'airlab.current'}
function buffer64(buffer){
 const bytes=new Uint8Array(buffer);let text='';for(let i=0;i<bytes.length;i+=32768)text+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(text);
}
function shareEncode(value){
 if(value instanceof ArrayBuffer)return {$airlabBuffer:buffer64(value)};
 if(Array.isArray(value))return value.map(shareEncode);
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).filter(([k,v])=>k!=='sourcePath'&&v!==undefined).map(([k,v])=>[k,shareEncode(v)]));
 return value;
}
function shareDecode(value){
 if(value&&typeof value==='object'&&Object.keys(value).length===1&&typeof value.$airlabBuffer==='string')return Uint8Array.from(atob(value.$airlabBuffer),c=>c.charCodeAt(0)).buffer;
 if(Array.isArray(value))return value.map(shareDecode);
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,shareDecode(v)]));
 return value;
}
async function loadShareBundle(){
 const payload=$('airlab-bundle')?.textContent.trim();if(!payload)return;
 const bytes=Uint8Array.from(atob(payload),c=>c.charCodeAt(0));
 const raw=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
 const data=shareDecode(JSON.parse(raw));
 if(data.format!=='AirLab.share'||data.version!==1||!Array.isArray(data.models)||!Array.isArray(data.catalog)||!data.id)throw Error('分享版数据无效');
 sharedData=data;sharePrefix='airlab.share.'+data.id+'.';
 for(const model of data.models){if(!model.id||!Array.isArray(model.files))throw Error('分享模型格式无效');shareModels.set(model.id,model)}
 for(const item of data.catalog){if(item.id!=='demo'&&!shareModels.has(item.id))throw Error('分享版缺少模型');shareRecords.set(versionKey(item.id),JSON.stringify(validate(data.records[item.id])))}
 key=versionKey('demo');
}
async function buildSharePayload(){
 if(nativeReading||busy||corrupt)throw Error('请等待模型读取完成，并处理无法解析的记录后再生成分享版。');
 const models=[],records={};
 for(const item of catalog){
  if(item.id!=='demo'){
   const rec=await dbOp('get',item.id);if(!rec)throw Error('模型缺失：'+item.name);models.push(rec);
  }
  const raw=appStorage.getItem(versionKey(item.id));records[item.id]=item.id===activeId?validate(state):raw?validate(JSON.parse(raw)):defaults();
 }
 const data={format:'AirLab.share',version:1,id:crypto.randomUUID(),created:new Date().toISOString(),current:activeId,catalog:catalog.map(c=>({...c})),models,records};
 const json=JSON.stringify(shareEncode(data));
 const compressed=await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
 return {payload:buffer64(compressed),count:catalog.length,names:catalog.map(c=>c.name)};
}
function setupShareButton(){
 if(sharedData)return;
 const button=document.createElement('button');button.id='shareBuild';button.textContent='生成分享版';$('library').append(button);
 button.onclick=()=>{
  if(!window.chrome?.webview)return modal('生成分享版','<p>请从桌面 AirLab 打开此功能。生成的 HTML 可直接发给别人，对方用新版 Edge 或 Chrome 打开即可查看，无需安装 SW。</p>');
  modal('生成内置全部版本的分享版',`<p>将包含当前模型库的 <b>${catalog.length}</b> 个版本：</p><p>${catalog.map(c=>esc(c.name)).join('<br>')}</p><p>包括模型显示网格、材质、方向、CAD 边线及各版重量、BOM、检查和测试记录。不会加入原始 SW 文件或其本机路径。生成后发给别人前，请核对其中的备注、证据和负责人信息。</p><button class="primary" id="confirmShare">生成离线 HTML 分享版</button>`);
  $('confirmShare').onclick=async()=>{
   const b=$('confirmShare');b.disabled=true;b.textContent='正在打包模型和记录…';
   try{const result=await buildSharePayload();window.chrome.webview.postMessage('share:'+JSON.stringify(result));$('modal').close()}
   catch(e){b.disabled=false;b.textContent='重新生成';toast(e.message)}
  };
 };
}
