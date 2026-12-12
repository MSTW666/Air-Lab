const parts=/*PARTS*/;
function viewerError(e){console.error(e);$('loading').hidden=false;$('loading').textContent='本机无法解码模型，请使用新版 Edge 或 Chrome。其余工具仍可使用。'}
async function initViewer(){
 const canvas=$('model'),stage=$('stage'),pi=Math.PI,co=Math.cos,si=Math.sin,clamp=(n,l,h)=>Math.min(h,Math.max(l,n));
 const compressed=Uint8Array.from(atob($('cad').textContent),c=>c.charCodeAt(0));
 const buf=await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 let off=0;
 const palette=['44c0cf','354357','38546d','9eaec3','445667','dee8f2','132639','50677a','546983','1c788a'];
 const colors={17:'19867c',35:'c59145',36:'194655',37:'1b283d',38:'b7c7d7',39:'132539',40:'cddce7',41:'a8b7c7',42:'1d2c40',43:'318c99',44:'435971'};
 function shift(i,x,y,z){
  if(i===40)return [0,65,0];if(i===7||i===5)return [0,30,0];
  if(i===42||i===44)return [0,8,-42];if(i===6||i===38||i===8)return [0,0,i===38?55:33];
  if(i===4)return [x*.42,-18,z*.42];if(i===0||i===35)return [0,-42,0];
  if([36,39,2].includes(i))return [0,-65,0];if(i===37||i===43)return [0,45,0];
  return [0,i===1?0:i===9?-12:6,0];
 }
 let meshes=parts.map(([id,name,n,nf,ne,x,y,z])=>{
  const pos=new Int16Array(buf,off,n*3);off+=n*6;
  const nor=new Int8Array(buf,off,n*4);off+=n*4;
  const faces=new Uint16Array(buf,off,nf);off+=nf*2;
  const edges=new Uint16Array(buf,off,ne);off+=ne*2;
  let col=colors[id]||palette[id]||([11,13,14,15,18,20,25,33].includes(id)?'99a8b5':'253646');
  return {id,name,pos,nor,faces,edges,color:col.match(/../g).map(s=>parseInt(s,16)/255),shift:shift(id,x,y,z)};
 });
 if(off!==buf.byteLength)throw Error('装配网格长度不匹配');
 let measuring=false;let yaw=.67,pitch=.48,zoom=1,ex=0,mode='solid',tags=true,auto=false,focus=-1,cam=0,anim=0,last=0,moving=false,raf=0;
 const views=[[.67,.48,'透视'],[0,pi/2,'俯视'],[0,0,'正视'],[pi/2,0,'侧视'],[0,-pi/2,'仰视']];
 let W,H,S,D,rot,ratio,gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:true});
 let draw,uploadMeshes=()=>{};const builtIn=meshes;let custom=null;
 if(gl){
  const vs=`#version 300 es
  precision highp float;
  layout(location=0) in vec3 pos;
  layout(location=1) in vec4 normal;
  uniform mat3 R;
  uniform vec3 shift;
  uniform vec3 proj;
  out vec3 N;out float ao;out vec3 P;out vec3 local;out vec3 objectNormal;
  void main(){
   local=pos*.005;
   P=R*(local+shift);
   N=R*normal.xyz/127.;
   objectNormal=normal.xyz/127.;
   ao=mod(normal.w+256.,256.)/255.;
   float w=1.-P.z*proj.z;
   gl_Position=vec4(P.xy*proj.xy+vec2(0.,.10)*w,-P.z*.00245,w);
  }`;
  const fs=`#version 300 es
  precision highp float;
  in vec3 N;in float ao;in vec3 P;in vec3 local;in vec3 objectNormal;
  uniform sampler2D carbonMap;uniform float carbon;uniform float texScale;
  uniform vec3 base;uniform vec3 finish;uniform int style;uniform int part;uniform float focus;uniform float ex;
  out vec4 frag;
  float spec(vec3 v,vec3 l,float t){return pow(max(dot(v,normalize(l)),0.),t);}
  void main(){
   vec3 n=normalize(N);vec3 v=normalize(vec3(-P.xy,480.-P.z));vec3 r=reflect(-v,n);
   float rim=pow(1.-max(0.,dot(n,v)),3.);
   float oc=mix(.32+.68*sqrt(ao),.88,ex*.55);
   float kd=max(0.,dot(n,normalize(vec3(-.50,.84,.60))));
   float fill=max(0.,dot(n,normalize(vec3(.75,.12,.35))));
   vec3 c=base*(.30+.71*kd+.24*fill+.11*n.y);
   c+=vec3(.44,.73,.91)*spec(r,vec3(.65,.65,-.45),10.)*.55;
   c+=vec3(.93,.98,1.)*(spec(r,vec3(-.4,.85,.2),18.)*.38+spec(r,vec3(-.72,.3,-.7),28.)*.52);
   c+=vec3(.1,.72,.93)*spec(r,vec3(-.78,-.35,-.42),9.)*.62;
   c+=vec3(.16,.39,.48)*rim*(.6+.42*n.y);
   c+=vec3(.19,.31,.40)*smoothstep(.97,.998,abs(r.y+.05))*max(r.z,.0);
   if(part==0) c+=vec3(.02,.16,.18)*(.45+rim*.7);
   if(part==6||part==39)c+=vec3(.04,.34,.52)*spec(r,vec3(-.25,.25,1.),14.);
   if(part>=100){
    vec3 surface=base;
    if(carbon>.5){
     vec3 weights=pow(abs(normalize(objectNormal)),vec3(10.));weights/=max(dot(weights,vec3(1.)),.0001);
     vec3 uv=local*texScale;
     surface=texture(carbonMap,uv.yz).rgb*weights.x+texture(carbonMap,uv.xz).rgb*weights.y+texture(carbonMap,uv.xy).rgb*weights.z;
    }
    float power=mix(18.,180.,finish.y);
    float highlight=spec(r,vec3(-.4,.85,.6),power)*1.05+spec(r,vec3(.8,.3,.4),power*.5)*.5;
    vec3 reflection=mix(vec3(1.),surface,finish.z*.7);
    c=surface*(.17+.83*kd+.19*fill+.09*max(n.y,0.))*mix(1.,.84,finish.z);
    c+=reflection*highlight*(carbon>.5?.12:(.08+finish.x*.65+finish.z*.35));
    float softbox=pow(max(0.,dot(r,normalize(vec3(-.72,.3,-.65)))),14.);
    c+=mix(vec3(.8,.9,1.),reflection,.6)*softbox*(.12+finish.z*.46);
    c+=vec3(.20,.49,.60)*rim*(.1+finish.z*.18);
   }
   c=c*oc+vec3(.003);
   c=mix(c,vec3(.22,.94,1.),focus*.45);
   if(style==1)c=vec3(.045,.145,.19)*(.62+.4*kd)+vec3(.2,.52,.61)*rim;
   if(style==2)c=vec3(.36,.88,.97)*(.65+.35*oc);
   if(style==3)c=mix(c,vec3(.56,.85,.94),.38);
   frag=vec4(c,1.);
  }`;
  const program=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(program,sh)
  }
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const u=Object.fromEntries('R shift proj base finish style part focus ex carbonMap carbon texScale'.split(' ').map(k=>[k,gl.getUniformLocation(program,k)]));
  const ct=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,ct);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([25,25,25,255]));
  const carbonImage=new Image();carbonImage.onload=()=>{
   gl.bindTexture(gl.TEXTURE_2D,ct);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,carbonImage);gl.generateMipmap(gl.TEXTURE_2D);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   const ext=gl.getExtension('EXT_texture_filter_anisotropic');if(ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
   request()
  };carbonImage.src='data:image/jpeg;base64,/*CARBON_TEXTURE*/';
  gl.uniform1i(u.carbonMap,0);
  function upload(type,array){let b=gl.createBuffer();gl.bindBuffer(type,b);gl.bufferData(type,array,gl.STATIC_DRAW);return b}
  uploadMeshes=()=>meshes.forEach(m=>{
   m.vao=gl.createVertexArray();gl.bindVertexArray(m.vao);
   m.pb=upload(gl.ARRAY_BUFFER,m.pos);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.SHORT,false,0,0);
   m.nb=upload(gl.ARRAY_BUFFER,m.nor);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.BYTE,false,0,0);
   m.fb=upload(gl.ELEMENT_ARRAY_BUFFER,m.faces);m.eb=upload(gl.ELEMENT_ARRAY_BUFFER,m.edges);
  });
  uploadMeshes();gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.CULL_FACE);
  draw=()=>{
   gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniformMatrix3fv(u.R,false,rot);gl.uniform3f(u.proj,2*S/W,2*S/H,D);gl.uniform1f(u.ex,ex);
   const wire=mode==='wire';
   gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,1.5);
   for(let pass=0;pass<(wire?2:1);pass++){
    gl.uniform1i(u.style,pass?2:wire?1:0);
    for(const m of meshes){
     gl.bindVertexArray(m.vao);gl.uniform3fv(u.shift,m.shift.map(a=>a*ex));gl.uniform3fv(u.base,m.color);
     gl.uniform1f(u.carbon,m.carbon||0);gl.uniform1f(u.texScale,m.texScale||.03);
     gl.uniform3fv(u.finish,m.finish||[.3,.4,0]);gl.uniform1i(u.part,m.id);gl.uniform1f(u.focus,m.id===focus?1:0);
     gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,pass?m.eb:m.fb);gl.drawElements(pass?gl.LINES:gl.TRIANGLES,pass?m.edges.length:m.faces.length,gl.UNSIGNED_SHORT,0)
    }
   }
   gl.disable(gl.POLYGON_OFFSET_FILL)
  };
 }else{
  const ctx=canvas.getContext('2d');
  draw=()=>raster(ctx,meshes,rot,ex,mode,focus,S*ratio,D);
 }
 const hotData=[
  [40,'防护顶壳',[-17,38,-12],.043,.30,'大保护顶壳','装配展示件。此处不能替代航行灯安装面检查。','drone','S80'],
  [6,'双目相机',[-30,5,75],.043,.708,'深度双目相机','模型包含双目相机和保护壳。请在 BOM 中填写实际用量及单件质量。','bom',''],
  [0,'全向桨保',[71,-21,30],.955,.646,'桨叶防护结构','核对上下及周向覆盖、通孔与三向跌落记录。CAD 外观不能代替实体测试。','drone','S78']
 ];
 $('tags').innerHTML=hotData.map(([id,name],i)=>`<button class="hot ${i===2?'right':''}" data-hot="${i}"><span>0${i+1}</span>${name}</button>`).join('');
 const buttons=[...$('tags').children];
 function project([x,y,z]){
  let X=x*rot[0]+y*rot[3]+z*rot[6],Y=x*rot[1]+y*rot[4]+z*rot[7],Z=x*rot[2]+y*rot[5]+z*rot[8];
  return [W*.5+X*S/(1-Z*D),H*.45-Y*S/(1-Z*D),Z]
 }
 function labels(){if(custom){buttons.forEach(b=>b.hidden=true);$("leaders").innerHTML="";return}
  let lines='';
  buttons.forEach((b,i)=>{
   let [id,,pos,rx,ry]=hotData[i],o=meshes.find(m=>m.id===id).shift;
   let [x,y,z]=project(pos.map((a,k)=>a+o[k]*ex));
   const right=i===2,xx=rx*W,yy=ry*H;
   b.hidden=measuring||!tags||x<0||x>W||y<0||y>H||z< -24||W<480&&i===0||moving&&auto&&W<510;
   if(b.hidden)return;
   b.style.left=xx+'px';b.style.top=yy+'px';
   let end=xx+(right?-1:1)*b.offsetWidth;
   if((right?x>end-6:x<end+6)||Math.abs(x-end)>.53*W){b.hidden=true;return}
   lines+=`<path d="M${end} ${yy} H${end+(x-end)*.4} L${x} ${y}" fill="none" stroke="#91e3f3" stroke-width="1" opacity=".77"/><circle cx="${x}" cy="${y}" r="6" fill="#6ceafe2e" stroke="#9af1fe88"/><circle cx="${x}" cy="${y}" r="2.6" fill="#a8f8ff"/>`
  });if(measuring){
 const pts=Array.from({length:8},(_,i)=>project([i&1?78.515:-78.515,i&2?41.25:-41.25,i&4?79.017:-79.017]));
 let labels='';
 for(const [bit,txt] of [[1,'157.0 mm'],[2,'82.5 mm'],[4,'158.0 mm']]){
  let best=-1,at;
  pts.forEach(([x,y],i)=>{
   if(i&bit)return;
   let [u,v]=pts[i|bit],a=(x+u)/2,b=(y+v)/2;
   lines+='<path d="M'+x+' '+y+'L'+u+' '+v+'" stroke="#b7ecff" opacity=".7" stroke-dasharray="5 4"/>';
   let score=Math.hypot(a-W/2,b-H*.45);
   if(score>best&&Math.hypot(x-u,y-v)>22){at=[a,b];best=score}
  });
  if(at){let [x,y]=at;labels+='<g transform="translate('+clamp(x,43,W-45)+' '+clamp(y,62,H-78)+')"><rect x="-38" y="-11" width="76" height="22" rx="4" fill="#09151f"/><text y="4" text-anchor="middle" fill="'+(bit===2?'#79e5f2':'#f5ca78')+'" font-size="12" font-family="Consolas">'+txt+'</text></g>'}
 }
 lines+=labels+'<text text-anchor="middle" x="50%" y="'+(H-64)+'" fill="#f5ca78" font-size="11">CAD 估算 · 两水平轴超过 141 mm · 未计入实测</text>';
}
$('leaders').innerHTML=lines;
  $('axes').innerHTML=['X','Y','Z'].map((name,i)=>{
   let x=rot[i*3]*23,y=-rot[i*3+1]*23,c=['#f18c8a','#80dbac','#78ceff'][i];return `<path d="M0 0 L${x} ${y}" stroke="${c}" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="2.3" fill="${c}"/><text x="${x*1.36}" y="${y*1.36+3}" font-size="10" text-anchor="middle" fill="${c}">${name}</text>`
  }).join('')+'<circle r="3" fill="#c2deea"/>'
 }
 $('floor').innerHTML=`<g transform="scale(1 .302)" fill="none" stroke="#71d6e5"><circle r="290" opacity=".18"/><circle r="254" opacity=".35" stroke-dasharray="60 8 200 10 60 10"/><circle r="236" opacity=".2"/><circle r="189" opacity=".24" stroke-dasharray="3 7"/><circle r="274" opacity=".25" stroke-width="5" stroke-dasharray="1.2 7.4"/><path d="M-300 0H300 M0 -310V310" stroke-dasharray="5 7" opacity=".22"/>${[0,90,180,270].map(a=>`<g transform="rotate(${a})"><path d="M260 0h43 M271 -8v16" stroke-width="2" opacity=".62"/><path d="M238 -75 A250 250 0 0 1 249 -17" stroke-width="3" opacity=".7"/></g>`).join('')}</g>`;
 function render(){
  const rect=canvas.getBoundingClientRect();W=rect.width;H=rect.height;if(!W||!H)return;
  ratio=Math.min(Math.max(1,devicePixelRatio||1),Math.sqrt((gl?16777216:8388608)/(W*H)));
  if(canvas.width!==Math.round(W*ratio)||canvas.height!==Math.round(H*ratio)){canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio)}
  let a=co(yaw),b=si(yaw),c=co(pitch),d=si(pitch);
  rot=[a,-b*d,b*c,0,c,d,-b,-a*d,a*c];D=cam?0:1/515;
  S=(measuring?.73:1)*Math.min(W/(W<520?225:256),H/(202+Math.max(0,Math.abs(d)-.53)*75))*zoom/(1+.59*ex);
  draw();labels()
 }
 function loop(t){
  raf=0;if(!stage.clientWidth||document.hidden)return;
  let dt=Math.min((t-last)||16,50);last=t;
  if(auto&&!pointers.size)yaw+=dt*.00029;
  let dest=mode==='explode'?1:0;
  ex+=Math.sign(dest-ex)*Math.min(dt/520,Math.abs(dest-ex));
  if(anim){const u=clamp((t-anim.start)/420,0,1),v=u*u*(3-2*u);[yaw,pitch,zoom]=anim.from.map((a,i)=>a+(anim.to[i]-a)*v);if(u===1)anim=0}
  moving=!!(auto||anim||ex!==dest);render();if(moving)request()
 }
 function request(){if(!raf)raf=requestAnimationFrame(loop)}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function go(i){cam=i;const [a,b,label]=views[i];$('camera').querySelector('span').textContent=label;const to=[a,b,1];yaw=a+Math.atan2(si(yaw-a),co(yaw-a));if(reduced){[yaw,pitch,zoom]=to}else anim={start:performance.now(),from:[yaw,pitch,zoom],to};request()}
 function toggleAuto(on){auto=on;stage.querySelector('[data-view=auto]').classList.toggle('active',auto);request()}
 function dismiss(){focus=-1;$('partInfo').hidden=true;request()}
 function toggleFull(){stage.classList.toggle('large');const b=stage.querySelector('[data-view=full]');b.title=stage.classList.contains('large')?'退出放大 (Esc)':'放大视窗';b.setAttribute('aria-label',b.title);b.innerHTML=icon(stage.classList.contains('large')?'shrink':'full');request()}
 stage.addEventListener('click',e=>{
  let b=e.target.closest('button');if(!b)return;let {view,mode:m,hot}=b.dataset;
  if(m){mode=m;if(reduced)ex=m==='explode'?1:0;stage.querySelectorAll('[data-mode]').forEach(el=>el.classList.toggle('active',el===b));dismiss();request()}
  if(view==='measure'){
  if(mode==='explode')stage.querySelector('[data-mode=solid]').click();
  measuring=!measuring;toggleAuto(false);dismiss();go(0)
 }
 if(m==='explode'||view==='tags'||view==='reset')measuring=false;
 stage.querySelector('.cadNote').setAttribute('aria-pressed',String(measuring));
 if(view==='auto'){anim=0;toggleAuto(!auto)}
  if(view==='full')toggleFull();
  if(view==='tags'){tags=!tags;b.classList.toggle('active',tags);dismiss()}
  if(view==='reset'||view==='camera'){toggleAuto(false);dismiss();go(view==='reset'?0:(cam+1)%views.length)}
  if(view==='close')dismiss();
  if(hot!=null){
   const [id,,,,,name,desc,target,filter]=hotData[+hot];if(focus===id)return dismiss();
   toggleAuto(false);focus=id;$('partInfo').hidden=false;$('partInfo').innerHTML=`<div class="between"><b>${name}</b><button class="flat" data-view="close" aria-label="关闭标注">${icon('close')}</button></div><p class="note" style="margin:6px 0">${desc}</p><button class="link" data-go="${target}" data-query="${filter}">${filter?'查看 '+filter:'打开 BOM'} ${icon('arrow')}</button>`;request()
  }
  if(b.dataset.go){dismiss();if(stage.classList.contains('large'))toggleFull()}
 });
 const pointers=new Map();let prev=0,gesture=null;
 canvas.removeAttribute('title');
 canvas.setAttribute('aria-label','左右拖动切换模型，右键拖动或方向键旋转，滚轮或双指缩放，Home 复位');
 canvas.oncontextmenu=e=>e.preventDefault();
 const distance=()=>{let [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
 canvas.onpointerdown=e=>{
  if(busy||stage.dataset.transition)return;
  anim=0;toggleAuto(false);dismiss();canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===1)gesture={x:e.clientX,y:e.clientY,time:performance.now(),rotate:e.button===2,multi:false,offset:0};
  if(pointers.size===2){prev=distance();if(gesture)gesture.multi=true;if(orbit)restoreOrbitLive();canvas.style.transform=''}
 };
 canvas.onpointermove=e=>{
  const old=pointers.get(e.pointerId);if(!old||busy)return;
  const x=e.clientX,y=e.clientY;pointers.set(e.pointerId,{x,y});
  if(pointers.size===2){
   const d=distance();zoom=clamp(zoom*d/Math.max(prev,1),.52,3.3);prev=d;
   yaw-=(x-old.x)*.0045;pitch=clamp(pitch+(y-old.y)*.0045,-pi/2,pi/2);
  }else if(gesture?.rotate||catalog.length<2){
   yaw-=(x-old.x)*.009;pitch=clamp(pitch+(y-old.y)*.009,-pi/2,pi/2);
  }else if(gesture&&!gesture.multi){
   const dx=x-gesture.x,dy=y-gesture.y;
   if(Math.abs(dx)>Math.abs(dy)*1.15&&Math.abs(dx)>10){
    gesture.offset=clamp(dx*.65,-stage.clientWidth*.42,stage.clientWidth*.42);
    if(!orbitDrag(dx))canvas.style.transform='translate3d('+gesture.offset+'px,0,0)';
   }else if(!gesture.offset)pitch=clamp(pitch+(y-old.y)*.009,-pi/2,pi/2);
  }
  cam=0;$('camera').querySelector('span').textContent='透视';request();
 };
 function endGesture(e,cancel=false){
  if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);
  if(pointers.size)return;
  const g=gesture;gesture=null;
  const direction=g&&!cancel&&!g.rotate&&!g.multi?modelSwipeDirection(e.clientX-g.x,e.clientY-g.y,performance.now()-g.time,stage.clientWidth):0;
  if(direction&&catalog.length>1&&!busy&&!nativeReading){stepModel(direction,g.offset);return;}
  const offset=g?.offset||0;if(orbit){settleOrbit(reduced);return;}canvas.style.transform='';
  if(offset&&!reduced)canvas.animate([{transform:'translateX('+offset+'px)'},{transform:'translateX(0)'}],{duration:220,easing:'ease-out'});
 }
 canvas.onpointerup=e=>endGesture(e);canvas.onpointercancel=canvas.onlostpointercapture=e=>endGesture(e,true);
 canvas.addEventListener('wheel',e=>{e.preventDefault();anim=0;zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.52,3.3);request()},{passive:false});
 canvas.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','+','-'].includes(e.key))return;e.preventDefault();toggleAuto(false);if(e.key==='Home')return go(0);yaw+=(e.key==='ArrowLeft'?.12:e.key==='ArrowRight'?-.12:0);pitch=clamp(pitch+(e.key==='ArrowUp'?.12:e.key==='ArrowDown'?-.12:0),-pi/2,pi/2);zoom=clamp(zoom+(e.key==='+'?.1:e.key==='-'?-.1:0),.52,3.3);request()};
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('modal').open){if(!$('partInfo').hidden)dismiss();else if(stage.classList.contains('large'))toggleFull()}});
 function watchScale(){
  matchMedia('(resolution: '+devicePixelRatio+'dppx)').addEventListener('change',watchScale,{once:true});
  request()
 }
 watchScale();window.addEventListener('resize',request);
 document.addEventListener('visibilitychange',request);new ResizeObserver(request).observe(stage);
 canvas.onwebglcontextlost=e=>{e.preventDefault();$('loading').hidden=false;$('loading').textContent='图形上下文已中断，请重新加载页面。'};

 function snapshotModel(){
  const preview=document.createElement('canvas');preview.width=Math.min(1536,canvas.width);preview.height=Math.round(preview.width*canvas.height/canvas.width);
  preview.getContext('2d').drawImage(canvas,0,0,preview.width,preview.height);return preview.toDataURL('image/png');
 }
 captureModelPreview=model=>{
  if(model===undefined)return snapshotModel();
  const previous=meshes,previousCustom=custom;
  const culled=gl&&gl.isEnabled(gl.CULL_FACE);
  const temporary=(model?model.meshes:builtIn).map(m=>({...m}));
  try{
   meshes=temporary;custom=model;uploadMeshes();if(gl)model?gl.disable(gl.CULL_FACE):gl.enable(gl.CULL_FACE);render();
   return snapshotModel();
  }finally{
   if(gl)for(const m of temporary){gl.deleteVertexArray(m.vao);for(const b of [m.pb,m.nb,m.fb,m.eb])gl.deleteBuffer(b)}
   meshes=previous;custom=previousCustom;if(gl)culled?gl.enable(gl.CULL_FACE):gl.disable(gl.CULL_FACE);render();
  }
 };
 const title=stage.querySelector('.modelTitle'),originalTitle=title.innerHTML;
 replaceModel=(model,rec,options={})=>orbitTransition(canvas,stage,()=>{
  toggleAuto(false);dismiss();measuring=false;ex=0;
  stage.querySelector('.cadNote').setAttribute('aria-pressed','false');
  if(gl)for(let m of meshes){gl.deleteVertexArray(m.vao);for(let b of [m.pb,m.nb,m.fb,m.eb])gl.deleteBuffer(b)}
  custom=model;meshes=model?model.meshes:builtIn;uploadMeshes();
  if(gl)model?gl.disable(gl.CULL_FACE):gl.enable(gl.CULL_FACE);
  title.innerHTML=model?'<div><span class="live"></span><span class="modelName">'+esc(rec.name)+'</span></div><button class="flat" id="details">'+model.count+' 个分组 · '+(model.cadParts?'CAD 边线 · ':'')+'查看详情</button>':originalTitle;
  stage.querySelector('[data-mode=wire]').title=model?(model.cadParts?'SW 实体 CAD 边线，读取状态见详情':'网格特征边；SW 旧版本可点击更新 CAD 边线'):'Demo 预计算特征边';
  if(model)$('details').onclick=()=>rec.sw?swInfo(rec,model):modal('装配详情','<p>'+esc(rec.name)+'</p><p>原始坐标范围 '+model.size.map(v=>fmt(v)).join(' × ')+'（源文件单位）</p><p>按文件、OBJ 分组或连通网格拆分。爆炸方向按分组中心估算，仅供展示。</p><p>'+rec.files.map(f=>esc(f.name)).join(' · ')+'</p>');
  for(let el of stage.querySelectorAll('.cadNote,[data-view=tags],.orient'))el.hidden=!!model;
  stage.querySelector('[data-mode=explode]').disabled=model?.count===1;
  if(options.animate){anim=0;if(mode==='explode'&&model?.count===1)mode='solid';ex=mode==='explode'?1:0;stage.querySelectorAll('[data-mode]').forEach(el=>el.classList.toggle('active',el.dataset.mode===mode))}
  else{stage.querySelector('[data-mode=solid]').click();go(0)}
  render()
 },options,reduced);
 $('loading').hidden=true;render();stage.dataset.ready=gl?'webgl':'cpu';
}
// Software fallback for machines without a WebGL context.
function raster(ctx,meshes,r,ex,mode,focus,s,D){
 const w=ctx.canvas.width,h=ctx.canvas.height,img=ctx.createImageData(w,h),zbuf=new Float32Array(w*h).fill(-1e4),out=img.data;
 for(const m of meshes){
  let p=m.pos,f=m.faces,n=m.nor,a=new Float32Array(p.length),[dx,dy,dz]=m.shift.map(t=>t*ex);
  for(let i=0;i<p.length;i+=3){
   let x=p[i]/200+dx,y=p[i+1]/200+dy,z=p[i+2]/200+dz;
   a[i+2]=x*r[2]+y*r[5]+z*r[8];let k=s/(1-D*a[i+2]);a[i]=w/2+(x*r[0]+z*r[6])*k;a[i+1]=h*.45-(x*r[1]+y*r[4]+z*r[7])*k
  }
  for(let i=0;i<f.length;i+=3){
   let j=f[i]*3,k=f[i+1]*3,l=f[i+2]*3,x=a[j],y=a[j+1],b=a[k]-x,c=a[k+1]-y,d=a[l]-x,e=a[l+1]-y,det=b*e-c*d;if(det>=-.002)continue;
   let minx=Math.max(0,Math.floor(Math.min(x,a[k],a[l]))),maxx=Math.min(w-1,Math.ceil(Math.max(x,a[k],a[l]))),miny=Math.max(0,Math.floor(Math.min(y,a[k+1],a[l+1]))),maxy=Math.min(h-1,Math.ceil(Math.max(y,a[k+1],a[l+1]))),u=f[i]*4;
   let L=.44+.65*Math.max(0,(-.5*(n[u]*r[0]+n[u+2]*r[6])+.8*(n[u]*r[1]+n[u+1]*r[4]+n[u+2]*r[7])+.5*(n[u]*r[2]+n[u+1]*r[5]+n[u+2]*r[8]))/127);
   for(let yy=miny;yy<=maxy;yy++)for(let xx=minx;xx<=maxx;xx++){
    let v=((xx-x)*e-(yy-y)*d)/det,q=((yy-y)*b-(xx-x)*c)/det;if(v<0||q<0||v+q>1)continue;
    let z=a[j+2]*(1-v-q)+a[k+2]*v+a[l+2]*q,ix=yy*w+xx;if(z<zbuf[ix])continue;zbuf[ix]=z;
    let col=mode==='wire'?[.05,.2,.25]:m.id===focus?[.3,.9,1]:m.color;
    for(let t=0;t<3;t++)out[4*ix+t]=col[t]*L*255;out[4*ix+3]=255
   }
  }
 }
 if(mode==='wire')for(const m of meshes){
  const p=m.pos,[dx,dy,dz]=m.shift.map(t=>t*ex);
  const project=i=>{let x=p[i*3]/200+dx,y=p[i*3+1]/200+dy,z=p[i*3+2]/200+dz,Z=x*r[2]+y*r[5]+z*r[8],k=s/(1-D*Z);return [w/2+(x*r[0]+z*r[6])*k,h*.45-(x*r[1]+y*r[4]+z*r[7])*k,Z]};
  for(let i=0;i<m.edges.length;i+=2){
   const a=project(m.edges[i]),b=project(m.edges[i+1]),steps=Math.max(1,Math.ceil(Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]))));
   for(let j=0;j<=steps;j++){
    const t=j/steps,x=Math.round(a[0]+(b[0]-a[0])*t),y=Math.round(a[1]+(b[1]-a[1])*t),z=a[2]+(b[2]-a[2])*t;
    if(x<0||y<0||x>=w||y>=h)continue;const ix=y*w+x;
    if(z<zbuf[ix]-.35)continue;
    out[ix*4]=90;out[ix*4+1]=225;out[ix*4+2]=247;out[ix*4+3]=255;
   }
  }
 }
 ctx.putImageData(img,0,0)
}


