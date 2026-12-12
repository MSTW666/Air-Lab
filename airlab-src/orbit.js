let orbit=null,captureModelPreview;
function orbitPose(index,turn,count,width,height){
 const angle=(index-turn)*Math.PI*2/count,depth=(Math.cos(angle)+1)/2;
 return {x:Math.sin(angle)*width*.40,y:(Math.cos(angle)-1)*height*.19+height*.065,scale:.84*(.38+.62*depth),opacity:.42+.58*depth,depth};
}
function paintOrbit(turn,all=false,blend=orbit?.blend||0){
 if(!orbit)return;orbit.turn=turn;orbit.blend=blend;
 const {stage,scene}=orbit,w=stage.clientWidth,h=stage.clientHeight;
 orbit.items.forEach((item,i)=>{
  const p=orbitPose(i,turn,orbit.items.length,w,h),focus=item.id===orbit.focusId;
  const x=focus?p.x*blend:p.x,y=focus?p.y*blend:p.y,scale=focus?1+(p.scale-1)*blend:p.scale;
  item.image.style.transform=`translate3d(${x}px,${y}px,0) scale(${scale})`;
  item.image.style.opacity=focus?1:p.opacity*blend;item.image.style.zIndex=Math.round(p.depth*10);
  item.image.hidden=!all;
  item.label.style.transform=`translate(-50%,-50%) translate(${p.x}px,${p.y+h*.16*p.scale}px)`;
  item.label.hidden=blend<.7||p.depth>.85;item.label.style.opacity=p.opacity*blend;
 });
 scene.style.setProperty('--disc-angle',(-turn*360/orbit.items.length)+'deg');
 scene.style.setProperty('--orbit-blend',blend);
}
function restoreOrbitLive(){
 if(!orbit)return;
 orbit.focusId=activeId;orbit.blend=0;orbit.browsing=false;
 orbit.canvas.style.opacity='';orbit.canvas.style.transform='';orbit.stage.classList.remove('orbitBrowsing');
 paintOrbit(catalog.findIndex(c=>c.id===activeId),false,0);
}
function beginOrbit(){
 if(orbit.browsing)return;
 orbit.browsing=true;orbit.focusId=activeId;
 const item=orbit.items.find(i=>i.id===activeId);if(item)item.image.src=captureModelPreview();
 orbit.stage.classList.add('orbitBrowsing');orbit.canvas.style.opacity='0';orbit.canvas.style.transform='';
}
function orbitDrag(dx){
 if(!orbit||catalog.length<2)return false;
 beginOrbit();
 const base=catalog.findIndex(c=>c.id===activeId),blend=Math.min(1,Math.abs(dx)/90);
 paintOrbit(base-Math.max(-1,Math.min(1,dx/(orbit.stage.clientWidth*.48))),true,blend);
 return true;
}
function orbitTween(duration,update){
 return new Promise(resolve=>{
  const began=performance.now();
  const frame=now=>{const t=Math.min(1,(now-began)/duration),ease=t*t*(3-2*t);update(ease);if(t<1)requestAnimationFrame(frame);else resolve()};
  requestAnimationFrame(frame);
 });
}
async function settleOrbit(reduced=false){
 if(!orbit?.browsing){restoreOrbitLive();return;}
 if(reduced){restoreOrbitLive();return;}
 const start=orbit.turn,blend=orbit.blend,end=catalog.findIndex(c=>c.id===activeId);
 busy=true;orbit.stage.dataset.transition='orbit';
 try{await orbitTween(260,t=>paintOrbit(start+(end-start)*t,true,blend*(1-t)))}
 finally{delete orbit.stage.dataset.transition;restoreOrbitLive();busy=false;}
}
async function fillOrbitPreviews(){
 if(!orbit||orbit.filling)return;orbit.filling=true;
 try{
  for(const item of orbit.items){
   if(item.image.src)continue;
   if(busy||nativeReading){setTimeout(fillOrbitPreviews,500);break;}
   try{
    let model=null;
    if(item.id!=='demo'){
     model=parsedModels.get(item.id);
     if(!model){const rec=await dbOp('get',item.id);if(!rec)continue;model=cacheParsedModel(item.id,parseModel(rec.files,rec.orientation))}
    }
    if(busy){setTimeout(fillOrbitPreviews,500);break;}
    item.image.src=captureModelPreview(model);
   }catch(e){console.warn('版本缩略图暂不可用',e)}
  }
 }finally{if(orbit)orbit.filling=false;}
}
function syncOrbitCatalog(){
 if(!orbit)return;
 const signature=catalog.map(c=>c.id+'|'+c.name).join('\n');if(signature===orbit.signature)return;
 orbit.signature=signature;const existing=new Map(orbit.items.map(i=>[i.id,i.image.src]));
 orbit.items.forEach(item=>{item.image.remove();item.label.remove()});
 orbit.items=catalog.map((c,i)=>{
  const image=document.createElement('img');image.className='orbitSprite';image.alt='';image.draggable=false;
  if(existing.get(c.id))image.src=existing.get(c.id);
  const label=document.createElement('button');label.className='orbitLabel';label.title=c.name;label.setAttribute('aria-label','转到 '+c.name);
  label.textContent=String(i+1).padStart(2,'0')+' · '+c.name.replace('小飞机','').replace(' · Demo 12.12','');
  label.onclick=()=>{const direction=Math.sign(i-catalog.findIndex(x=>x.id===activeId))||1;choose(c.id,undefined,undefined,{animate:true,direction})};
  orbit.scene.append(image);orbit.stage.append(label);return {id:c.id,image,label};
 });
 orbit.stage.classList.toggle('orbitEnabled',catalog.length>1);restoreOrbitLive();setTimeout(fillOrbitPreviews,50);
}
function setupOrbitScene(){
 if(orbit||typeof captureModelPreview!=='function')return;
 const stage=$('stage'),canvas=$('model'),scene=document.createElement('div');scene.className='orbitScene';
 scene.innerHTML='<div class="orbitDisc"><div></div></div>';stage.append(scene);
 orbit={stage,canvas,scene,items:[],turn:0,blend:0,browsing:false,focusId:activeId,signature:'',filling:false};
 new ResizeObserver(()=>{if(!stage.dataset.transition)paintOrbit(orbit.turn)}).observe(stage);
 syncOrbitCatalog();
}
async function orbitTransition(canvas,stage,swap,options={},reduced=false){
 if(!orbit||catalog.length<2)return flyModelTransition(canvas,stage,swap,options,reduced);
 if(!options.animate||reduced){swap();restoreOrbitLive();return;}
 const start=orbit.turn,target=catalog.findIndex(c=>c.id===activeId),n=catalog.length;
 const direction=options.direction<0?-1:1;let end=target;
 if(direction>0){while(end<start-.01)end+=n}else{while(end>start+.01)end-=n}
 // activeId already points to the incoming version; retain the outgoing focus.
 if(!orbit.browsing){
  const old=orbit.items[((Math.round(start)%n)+n)%n];
  orbit.focusId=old.id;old.image.src=captureModelPreview();orbit.browsing=true;
  stage.classList.add('orbitBrowsing');canvas.style.opacity='0';canvas.style.transform='';
 }
 stage.dataset.transition='orbit';
 try{
  const blend=orbit.blend;
  paintOrbit(start,true,blend);
  if(blend<1)await orbitTween(190,t=>paintOrbit(start,true,blend+(1-blend)*t));
  swap();const incoming=orbit.items.find(i=>i.id===activeId);if(incoming)incoming.image.src=captureModelPreview();
  await orbitTween(Math.max(130,Math.min(600,Math.abs(end-start)*540)),t=>paintOrbit(start+(end-start)*t,true,1));
  orbit.focusId=activeId;
  await orbitTween(300,t=>paintOrbit(end,true,1-t));
 }finally{delete stage.dataset.transition;restoreOrbitLive();}
}
