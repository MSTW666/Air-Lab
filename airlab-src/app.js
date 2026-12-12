const $=id=>document.getElementById(id), $$=q=>[...document.querySelectorAll(q)];
const esc=s=>String(s??'').replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]));
const paths={
 home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 calc:'M5 2h14v20H5zM8 6h8M8 11h1m3 0h.1m3 0h1M8 15h1m3 0h.1m3 0h1M8 19h1m3 0h.1m3 0h1',
 bom:'M5 4h15v16H5zM5 9h15M5 14h15M10 9v11M3 4h2M3 9h2M3 14h2M3 20h2',
 drone:'M5 2a3 3 0 1 0 .01 0M19 2a3 3 0 1 0 .01 0M5 16a3 3 0 1 0 .01 0M19 16a3 3 0 1 0 .01 0M5 5l5 5m4 4 5 5M19 5l-5 5m-4 4-5 5M9 10l3-2 3 2v4l-3 2-3-2z',
 hangar:'M2 20V8l10-6 10 6v12h-4V10H6v10zM7 14h10M7 17h10M6 20h12',
 common:'M12 2 3 6v6c0 5 5 9 9 10 4-1 9-5 9-10V6zM8 12l3 3 5-6',
 tests:'M9 5H5v16h14V5h-4M9 3h6v4H9zM8 12h8m-8 4h6',
 energy:'M3 6h16v12H3zM22 10v4M12 8l-3 5h4l-2 3',
 data:'M4 5c0-4 16-4 16 0S4 9 4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0',
 folder:'M3 19V5a1 1 0 0 1 1-1h6l2 3h8a1 1 0 0 1 1 1v11zM3 10h18',
 edit:'M4 20l4-1 13-13-4-4L4 15zM14 5l4 4',print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',upload:'M12 16V3M7 8l5-5 5 5M4 15v5h16v-5',
 arrow:'M5 12h14m-6-6 6 6-6 6',next:'M9 5l7 7-7 7',book:'M12 6C9 3 5 3 2 4v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-4-1-7-1-10 2v15',
 cube:'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5m-9 5v10',wire:'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5m-9 5v10M12 2v10l9 5M3 17l9-5',
 layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',view:'M2 12q10-16 20 0-10 16-20 0M12 9a3 3 0 1 0 .01 0',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',shrink:'M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3',
 pin:'M12 22C9 18 4 13 4 9a8 8 0 0 1 16 0c0 4-5 9-8 13zM12 6a3 3 0 1 0 .01 0',
 reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6',orbit:'M8 7C-1 8-1 16 10 17h4m-3-3 3 3-3 3M16 17c9-1 9-9-2-10h-4m3-3-3 3 3 3',
 info:'M12 2a10 10 0 1 0 .01 0M12 11v6M12 7h.01',close:'M6 6l12 12M6 18 18 6',trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 plus:'M4 12h16M12 4v16',weight:'M9 8a3 3 0 1 1 6 0L14 9H6L3 21h18L18 9h-4M9 9h6',
 check:'M5 12l4 4L19 6',copy:'M8 8h12v13H8zM4 16V3h12v2',ruler:'M2 16 16 2l6 6L8 22zM6 12l3 3m0-6 2 2m1-5 3 3',
 progress:'M12 2a10 10 0 1 0 10 10M12 2v10h10M16 3l5 5',bolt:'M14 2 4 14h7l-1 8 10-13h-7z'
};
function icon(key){return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[key]||paths.info}"/></svg>`}
const pages={overview:['系统总览','OVERVIEW','home'],calc:['参数计算','DIMENSIONS','calc'],bom:['物料清单','BILL OF MATERIALS','bom'],energy:['电池与机库','POWER & HANGAR','energy'],drone:['小飞机检查','AIRCRAFT','drone'],hangar:['机库检查','HANGAR','hangar'],common:['通用规范','GENERAL','common'],tests:['测试记录','TEST LOG','tests'],data:['数据管理','LOCAL DATA','data']};
const modules={drone:'小飞机',hangar:'机库',common:'通用规范'};
const names={cmass:'整机重量',cedge:'允许最大边长',cvolume:'等效立方体体积',actualMass:'实测整机重量',len:'实测长 L',wid:'实测宽 W',hei:'实测高 H',target:'目标重量',reserve:'预留重量',cells:'相同电池数量',volts:'标称电压',mah:'单块容量',peak:'实际最高工作电压',hl:'收纳长 L',hw:'收纳宽 W',hh:'收纳高 H',el:'伸展长 L',ew:'伸展宽 W',eh:'伸展高 H',hangN:'装载数量',hangWh:'供电总容量',hangV:'实际最高工作电压'};
const units={cmass:'g',cedge:'mm',cvolume:'cm³',actualMass:'g',target:'g',reserve:'g',cells:'块',volts:'V',mah:'mAh',peak:'V',hangN:'台',hangWh:'Wh',hangV:'V'};
const testStates=['未测试','通过','失败','待复测'];let key='gmaster.airlab.v2';
const freshTest=name=>({name,status:'未测试',date:'',note:'',owner:'',change:''});
const defaults=()=>({version:2,fields:{project:'RM2027 空中系统'},calcMode:'',checks:{},bom:baseBom.map(([name,qty])=>({name,qty:String(qty),mass:'',note:''})),tests:baseTests.map(freshTest),notes:''});
let state=defaults(),current='overview',persist=true,dirty=false,corrupt=false;
const n=x=>x==null||String(x).trim()===''?NaN:Number(x),pos=x=>Number.isFinite(x)&&x>0,nn=x=>Number.isFinite(x)&&x>=0,F=k=>n(state.fields[k]),finite=Number.isFinite;
const clean=x=>finite(x)?Number(x.toPrecision(14)):NaN;
const fmt=(x,d=3)=>finite(x)?String(+x.toFixed(d)):'—',exact=x=>finite(x)?String(clean(x)):'—',mass=x=>finite(x)?(Number.isInteger(x)?x.toFixed(1):fmt(x,4)):'—';
function edgeFor(m){return !pos(m)||m>249?NaN:m<150?141:Math.floor(clean((322.5-m)*40/49+.5))}
function maxMassFor(e){if(!pos(e)||e>141)return NaN;let a=1,b=2490;while(a<b){const i=Math.ceil((a+b)/2);if(edgeFor(i/10)>=e)a=i;else b=i-1}return a/10}
function fromVolume(v){if(!pos(v)||v>141**3/1000)return NaN;let a=1,b=141;while(a<b){const i=(a+b)>>1;if(i**3/1000>=v)b=i;else a=i+1}return maxMassFor(a)}
function bomInfo(){
 let total=0,missing=0,used=0,filled=0;
 const rows=state.bom.map(r=>{
  const q=n(r.qty),m=n(r.mass),off=q===0,valid=off||Number.isSafeInteger(q)&&q>0&&nn(m)&&finite(q*m);
  const sum=off?0:valid?clean(q*m):NaN;
  if(!valid)missing++;else if(!off){filled++;total=clean(total+sum)}
  if(!off)used++;return {sum,off,valid}
 });return {total,missing,rows,used,filled,complete:!missing&&used>0&&pos(total)}
}
function stats(k){const r=(k?lists[k]:allRules).filter(r=>r.type!=='advice'&&!(r.type==='cond'&&state.checks[r.id]?.na)),total=r.length,done=r.filter(r=>state.checks[r.id]?.done).length;return {total,done,left:total-done,pct:total?Math.floor(done*100/total):0}}
function assess(){
 const b=bomInfo(),a=F('actualMass'),measured=pos(a),has=String(state.fields.actualMass??'').trim()!=='',m=has?(measured?a:NaN):b.complete?b.total:NaN,edge=edgeFor(m);
 const ds=['len','wid','hei'].map(F),geo=ds.every(pos),long=geo?Math.max(...ds):NaN,limit=maxMassFor(long),margin=clean(limit-m),space=clean(edge-long),alerts=[];
 const flag=(msg,go)=>alerts.push({msg,go});
 if(has&&!measured)flag('实测重量须为正数，已暂停使用 BOM 估算。','calc');
 if(m>249)flag('整机重量超过 249 g 上限。','calc');
 if(b.total>249)flag('已填 BOM 超过 249 g，请复核清单。','bom');
 const axes=ds.map((v,i)=>{
  const cap=finite(edge)?edge:141;
  if(finite(v)&&!pos(v))flag('实测'+['长','宽','高'][i]+'须为正数。','calc');
  if(v>cap)flag(`${['长 L','宽 W','高 H'][i]} 超出 ${cap} mm 限值 ${exact(v-cap)} mm。`,'calc');
  return {v,margin:clean(edge-v),over:v>cap}
 });
 const count=F('cells'),V=F('volts'),mah=F('mah'),peak=F('peak'),wh=Number.isSafeInteger(count)&&count>0&&pos(V)&&pos(mah)?clean(count*V*mah/1000):NaN;
 const values=[['wh',wh,4,'飞机供电总容量','Wh'],['peak',peak,30,'飞机最高工作电压','V'],...['hl','hw','hh','el','ew','eh','hangN','hangWh','hangV'].map((id,i)=>[id,F(id),[300,300,200,600,300,400,4,300,30][i],'机库'+names[id],units[id]||'mm'])];
 const items=values.map(([id,v,max,label,unit])=>{
  let invalid=finite(v)&&(id==='hangN'?(!Number.isSafeInteger(v)||v<0):!pos(v)),over=v>max;
  if(invalid)flag(label+'输入无效。','energy');else if(over)flag(label+'超过 '+max+' '+unit+'。','energy');
  return {id,v,max,label,unit,invalid,over,status:invalid?'无效':over?'超限':finite(v)?'符合':'待填'}
 });
 const invalidBattery=['volts','mah','cells'].some(k=>finite(F(k))&&(!pos(F(k))||k==='cells'&&!Number.isSafeInteger(F(k))));
 if(invalidBattery)flag('请核对电池参数，数量须为正整数，电压与容量须为正数。','energy');
 let sizeBad=m>249||axes.some(v=>v.over)||has&&!measured||ds.some(v=>finite(v)&&!pos(v));
 let sizeStatus=sizeBad?'超限或无效':!geo||!finite(edge)?'待补数据':measured?'实测值符合':'BOM 估算符合';
 const target=F('target'),reserve=F('reserve'),budget=pos(target)&&nn(reserve)?clean(target-reserve-b.total):NaN;
 if(budget<0)flag('已填 BOM 与预留之和超过目标重量。','bom');
 if(finite(target)&&!pos(target)||finite(reserve)&&!nn(reserve))flag('目标重量须为正数，预留不得为负数。','bom');
 const okPower=items.slice(0,2).every(i=>i.status==='符合'),okHangar=items.slice(2).every(i=>i.status==='符合');
 const ts=state.tests.filter(t=>t.status==='通过').length,failed=state.tests.filter(t=>t.status==='失败'||t.status==='待复测').length;
 return {b,m,measured,source:measured?'实测':pos(m)?'BOM 估算':'重量待填',edge,ds,long,geo,limit,margin,space,axes,sizeBad,sizeStatus,wh,peak,items,alerts,budget,okPower,okHangar,ts,failed,invalidBattery}
}
const asObject=v=>v&&typeof v==='object'&&!Array.isArray(v);
function validate(s){
 if(!asObject(s)||![1,2].includes(s.version)||!Array.isArray(s.bom)||!Array.isArray(s.tests)||!asObject(s.fields)||!asObject(s.checks))throw Error('请选择 AirLab v1 或 v2 JSON 备份。');
 const o=defaults();
 const str=x=>{if(x==null)return '';if(typeof x!=='string'&&typeof x!=='number')throw Error('文本或数值格式错误。');return String(x)};
 for(const k of ['project',...Object.keys(names)])if(Object.hasOwn(s.fields,k)){
  let v=str(s.fields[k]);if(k!=='project'&&v!==''&&(!/^-?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(v)||!finite(+v)))throw Error(names[k]+' 格式错误。');o.fields[k]=v
 }
 o.notes=str(s.notes);o.calcMode=['mass','edge','volume'].includes(s.calcMode)?s.calcMode:'';
 for(let r of allRules){const v=s.checks[r.id];if(v==null)continue;if(!asObject(v)||['na','done'].some(k=>v[k]!=null&&typeof v[k]!=='boolean'))throw Error('检查项格式错误。');
  let na=r.type==='cond'&&v.na===true;o.checks[r.id]={na,done:!na&&v.done===true,note:str(v.note),owner:str(v.owner)}
 }
 const rows=(a,keys)=>a.map(r=>{if(!asObject(r)||!Object.hasOwn(r,'name'))throw Error('表格行格式错误。');return Object.fromEntries(keys.map(k=>[k,str(r[k])]))});
 o.bom=rows(s.bom,['name','qty','mass','note']);o.tests=rows(s.tests,['name','status','date','owner','note','change']);
 if(o.tests.some(t=>!testStates.includes(t.status)||t.date&&!/^\d{4}-\d\d-\d\d$/.test(t.date)))throw Error('测试状态或日期格式错误。');
 if(o.bom.some(r=>[r.qty,r.mass].some(v=>v!==''&&(!finite(n(v))||!/^-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(v)))))throw Error('BOM 数字格式错误。');
 return o
}
function storageUI(){
 if(sharedData&&shareStorageVolatile){
  $('saved').textContent='分享版 · 修改暂存';$('saved').classList.add('warn');$('storageWarning').hidden=false;
  $('storageWarning').textContent='浏览器本地存储不可用。内置模型仍可切换查看，修改仅保留当前窗口，关闭前请导出当前版本 JSON 备份。';return;
 }
 $('saved').textContent=persist&&!corrupt?'已本地保存':'请导出备份';$('saved').classList.toggle('warn',!persist||corrupt);
 $('storageWarning').hidden=persist&&!corrupt;$('storageWarning').textContent=corrupt?'发现无法解析的本地记录，已暂停覆盖。请先在数据管理中导出原始记录，再导入有效备份。':'本地存储不可用或空间不足。当前修改仅保留在此页面，关闭前请导出 JSON 备份。'
}
function save(){
 dirty=true;
 if(!corrupt)try{appStorage.setItem(key,JSON.stringify(state));persist=true}catch{persist=false}
 storageUI()
}
function readStorage(){
 let raw;
 try{raw=appStorage.getItem(key);if(raw==null&&!sharedData)raw=appStorage.getItem('gmaster.airlab.v1');if(raw!=null){state=validate(JSON.parse(raw))}else appStorage.setItem(key,JSON.stringify(state))}
 catch{if(raw!=null)corrupt=true;else persist=false}
 storageUI()
}
function field(k,label=names[k]){return `<label class="field"><span>${label}</span><div><input type="number" id="${k}" data-field="${k}" step="${['cells','hangN'].includes(k)?'1':'any'}" min="0" placeholder="待填" aria-label="${label}" value="${esc(state.fields[k])}"><em>${units[k]||'mm'}</em></div></label>`}
const fields=(ids,cls='cols3')=>`<div class="form ${cls}">${ids.split(' ').map(k=>field(k)).join('')}</div>`;
const button=(title,action,ic,cls='')=>`<button class="${cls}" data-action="${action}">${ic?icon(ic):''}${title}</button>`;
const goto=(k,title=pages[k][0])=>`<button class="link" data-go="${k}">${title} ${icon('arrow')}</button>`;
const result=(label,val,cl='')=>`<div class="result"><span>${label}</span><b class="${cl}">${val}</b></div>`;
const panel=(title,content,extra='',ic='')=>`<article class="panel"><div class="paneltitle"><h2>${ic?icon(ic):''}${title}</h2>${extra}</div>${content}</article>`;
const track=(pct,color='var(--a)')=>`<div class="track"><div style="width:${Math.max(0,Math.min(100,pct||0))}%;background:${color}"></div></div>`;
const tint=(v,max)=>!finite(v)?'muted':v>max?'bad':'good';
const remaining=(v,u)=>!finite(v)?'待补数据':(v<0?'超出 ':'余量 ')+exact(Math.abs(v))+' '+u;
const ref=r=>`${r.src==='制'?'制作规范':'比赛规则'} · ${r.ref} · 正文 p.${r.page}`;
function setProject(){let el=$('project');el.style.width=Math.max(95,Math.min(350,[...el.value].reduce((w,c)=>w+(c.charCodeAt(0)>256?15:9),17)))+'px'}
