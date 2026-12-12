const filters={};
const blankFilter=()=>({q:'',status:'all',type:'all'});
function renderChecks(k){
 const f=filters[k]??=blankFilter();
 $(k).innerHTML=`<article class="panel"><div class="between fieldrow"><h2>${modules[k]}检查表</h2><div id="prog-${k}"></div></div>
 <div class="note">进度仅统计强制、比赛规则与适用的条件项。建议及 N/A 不计入。页码为手册正文页，PDF 文件页码加 1。</div>
 <div class="filters padtop"><input id="search-${k}" data-search="${k}" type="search" placeholder="搜索条款、关键词、负责人或证据" value="${esc(f.q)}" aria-label="搜索${modules[k]}条款">
 <select data-filter="${k}" id="filter-${k}" aria-label="核对状态">${Object.entries({all:'全部状态',todo:'待核对',done:'已核对',na:'N/A 不适用'}).map(([v,t])=>`<option value="${v}" ${f.status===v?'selected':''}>${t}</option>`).join('')}</select>
 <select data-type="${k}" aria-label="条款类型">${Object.entries({all:'全部类型',...kinds}).map(([v,t])=>`<option value="${v}" ${f.type===v?'selected':''}>${t}</option>`).join('')}</select>
 <button data-clear="${k}">重置筛选</button><button data-copy="${k}" title="复制整张检查表">${icon('copy')}复制</button><button data-listcsv="${k}" title="导出整张检查表">${icon('download')}CSV</button></div></article><div id="list-${k}"></div>`;
 showChecks(k)
}
function showChecks(k){
 const f=filters[k],q=f.q.trim().toLowerCase(),s=stats(k);
 const show=lists[k].filter(r=>{
  const c=state.checks[r.id]||{},t=c.na?'na':c.done?'done':'todo';
  return (f.status==='all'||f.status===t)&&(f.type==='all'||r.type===f.type)&&[r.text,ref(r),r.group,kinds[r.type],c.note,c.owner].join(' ').toLowerCase().includes(q)
 });
 $('prog-'+k).innerHTML=`<span class="small">显示 ${show.length} 项　核对进度 </span><b class="mono accent">${s.done} / ${s.total} · ${s.pct}%</b>`;
 $('list-'+k).innerHTML=[...new Set(show.map(r=>r.group))].map(group=>{
  let arr=show.filter(r=>r.group===group);
  return `<article class="checkgroup"><div class="grouphead"><h3>${group}</h3><small>${arr.length} 项</small></div>${arr.map(r=>{
   const c=state.checks[r.id]||{};
   return `<div class="checkrow ${c.na?'na':c.done?'done':''}"><label><input type="checkbox" data-check="${r.id}" ${c.done?'checked':''} ${c.na?'disabled':''}><span>${esc(r.text)}<span class="ref"><span class="chip ${r.type}">${kinds[r.type]}</span>${ref(r)}</span></span></label><div class="evidence"><input data-evidence="${r.id}" data-k="note" value="${esc(c.note)}" placeholder="证据 / 备注" aria-label="${r.ref} 证据"><input data-evidence="${r.id}" data-k="owner" value="${esc(c.owner)}" class="owner" placeholder="负责人" aria-label="${r.ref} 负责人">${r.type==='cond'?`<label><input type="checkbox" data-na="${r.id}" ${c.na?'checked':''}>N/A</label>`:''}</div></div>`
  }).join('')}</article>`
 }).join('')||'<div class="empty">没有符合筛选条件的条款。</div>'
}
function download(name,data,type){
 const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function csv(name,rows){
 const quote=v=>'"'+String(v??'').replace(/^(?=[\s\u0000-\u001f]*[=+@-])/,"'").replaceAll('"','""')+'"';
 download('RM2027-'+name+'.csv','\ufeff'+rows.map(r=>r.map(quote).join(',')).join('\r\n'),'text/csv;charset=utf-8')
}
function bomRows(){
 const b=bomInfo();return [['部件','数量','单件质量 (g)','小计 (g)','备注'],...state.bom.map((r,i)=>[r.name,r.qty,r.mass,b.rows[i].valid?exact(b.rows[i].sum):'',r.note]),['已填总计','','',exact(b.total),'缺项 '+b.missing]]
}
function testRows(){return [['测试项目','日期','状态','证据 / 结果','负责人','设计变更'],...state.tests.map(t=>[t.name,t.date,t.status,t.note,t.owner,t.change])]}
function listRows(k){
 return [['分组','出处','性质','核对项','状态','证据','负责人'],...lists[k].map(r=>{let c=state.checks[r.id]||{};return [r.group,ref(r),kinds[r.type],r.text,c.na?'N/A':c.done?'已核对':'待核对',c.note||'',c.owner||'']})]
}
function updateData(a){
 $('data').innerHTML=`<div class="stack">
 ${panel('项目备份',`<div class="summary"><div><small>BOM 部件</small><strong>${state.bom.length}</strong></div><div><small>已核对 / 计入进度</small><strong>${stats().done} / ${stats().total}</strong></div><div><small>测试记录</small><strong>${state.tests.length}</strong></div></div>
 <p class="note">记录保存在本机当前浏览器。移动文件、更换浏览器或清理站点数据后，原记录可能无法读取。请定期导出 JSON，在其他电脑上打开同一 HTML 后导入。</p>
 <div class="actions">${button('导出 JSON 备份','export','download','primary')}${button('导入 JSON','import','upload')}${button('打印完整报告','print','print')}${corrupt?button('导出原始记录','raw','download'):''}</div>`,'','data')}
 ${panel('表格导出',`<p>CSV 供查看和统计。跨版本恢复请使用 JSON，包含项目字段、BOM、检查状态、证据、负责人、测试与变更记录。</p><div class="actions">${button('BOM 清单','csv','download')}${button('测试记录','testCSV','download')}${Object.entries(modules).map(([k,v])=>`<button data-listcsv="${k}">${icon('download')}${v}</button>`).join('')}</div>`)}
 ${panel('规则与模型',`<p>按两份 2026-10-15 发布的 V1.0.0 手册整理。模型仅用于观察装配，不参与自动判定。无外部资源请求。</p><div class="actions">${button('查看规则说明','about','book')}${button('查看模型来源','modelInfo','cube')}</div>`)}
 ${panel('清空当前项目',`<p>将重置输入、勾选、证据和测试记录，保留内置模型及清单模板。建议先导出备份。</p><div class="actions">${button('清空项目数据','reset','trash','bad')}</div>`)}</div>`
}
function printTable(rows){
 const row=(r,tag)=>'<tr>'+r.map(x=>`<${tag}>${esc(x)}</${tag}>`).join('')+'</tr>';
 return '<table><thead>'+row(rows[0],'th')+'</thead><tbody>'+rows.slice(1).map(r=>row(r,'td')).join('')+'</tbody></table>'
}
function preparePrint(){
 const a=assess(),s=stats();
 const fieldsLine=ids=>ids.split(' ').map(k=>names[k]+' '+(esc(state.fields[k])||'—')+' '+(units[k]||'mm')).join('　');
 $('paper').innerHTML=`<h1>${esc(state.fields.project)||'未命名项目'}</h1><p>GMASTER AirLab · RMUC 2027 · V1.0.0 · ${new Date().toLocaleDateString('zh-CN')}</p><p>设计自查 ${s.done} / ${s.total}（排除建议和不适用项）　测试通过 ${a.ts} / ${state.tests.length}</p><p>仅供设计自查，以官方检录为准。正文页码加 1 对应 PDF 页码。</p>
 <h2>实测与限值 · S76</h2><p>${fieldsLine('actualMass len wid hei')}</p><p>${a.source}　判定重量 ${exact(a.m)} g　单轴上限 ${fmt(a.edge)} mm　${a.sizeStatus}</p><p>各轴余量 L / W / H　${a.axes.map(x=>exact(x.margin)).join(' / ')} mm　按三轴反算重量上限 ${fmt(a.limit)} g　重量余量 ${exact(a.margin)} g</p><p>模拟换算（不参与判定）　${fieldsLine('cmass cedge cvolume')}</p>
 <h2>供电与机库</h2><p>${fieldsLine('cells volts mah peak')}</p>${printTable([['参数','录入 / 计算','上限','状态'],...a.items.map(i=>[i.label,exact(i.v)+' '+i.unit,i.max+' '+i.unit,i.status])])}
 ${a.alerts.length?'<h2>参数预警</h2>'+a.alerts.map(i=>'<p>'+esc(i.msg)+'</p>').join(''):''}
 <h2 class="new">BOM 清单</h2><p>${fieldsLine('target reserve')}　${remaining(a.budget,'g')}</p>${printTable(bomRows())}
 <h2 class="new">测试记录</h2><p>内部测试与条款核对独立。航行外观灯自测要求待官方更新。</p>${printTable(testRows())}<h3>项目变更日志</h3><p>${esc(state.notes)||'—'}</p>
 ${Object.entries(modules).map(([k,v])=>{let last='';return `<h2 class="new">${v} · 已核对 ${stats(k).done} / ${stats(k).total}</h2>`+listRows(k).slice(1).map(([g,r,t,x,st,n,o])=>{let heading=g!==last?'<h3>'+g+'</h3>':'';last=g;return heading+`<div class="pr"><b>[${st}]</b> ${esc(x)}<br><small>${r}　${t}　负责人：${esc(o)||'—'}　证据：${esc(n)||'—'}</small></div>`}).join('')}).join('')}`
}
function modal(title,content){$('modalTitle').textContent=title;$('modalContent').innerHTML=content;$('modal').showModal()}
let toastTimer;function toast(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3500)}
function loadUI(){
 $('project').value=state.fields.project;setProject();drawCalc();drawEnergy();drawBOM();drawTests();for(const k in lists){filters[k]=blankFilter();renderChecks(k)}
 update()
}
function setup(){
 loadUI();
 document.addEventListener('input',e=>{
  const t=e.target,d=t.dataset;
  if(d.search){filters[d.search].q=t.value;showChecks(d.search);return}
  if(d.field){
   state.fields[d.field]=t.value;
   if(d.field==='project')setProject();
   if(modes[d.field])simulate(d.field)
  }else if(d.b!==undefined)state.bom[+d.b][d.k]=t.value;
  else if(d.t!==undefined)state.tests[+d.t][d.k]=t.value;
  else if(d.evidence){(state.checks[d.evidence]??={})[d.k]=t.value;save();return}
  else if(t.id==='notes'){state.notes=t.value;save();return}
  else return;
  save();if(d.field!=='project')update()
 });
 document.addEventListener('change',e=>{
  let t=e.target,d=t.dataset;
  if(d.filter||d.type){let k=d.filter||d.type;filters[k][d.type?'type':'status']=t.value;showChecks(k)}
  if(d.check||d.na){
   let id=d.check||d.na,k=id.split('-')[0],v=state.checks[id]??={};
   if(d.na){v.na=t.checked;if(v.na)v.done=false}else v.done=t.checked;
   save();showChecks(k);
   document.querySelector('[data-'+(d.na?'na':'check')+'="'+id+'"]')?.focus({preventScroll:true})
  }
 });
 $('file').onchange=async()=>{
  const f=$('file').files[0];if(!f)return;
  try{
   const src=JSON.parse((await f.text()).replace(/^\ufeff/,'')),next=validate(src);
   if(confirm(`导入 “${next.fields.project||'未命名项目'}” 将替换当前记录。${src.version===1?'旧版复合条款拆分后请复核新增项。':''}确认导入？`)){
    state=next;corrupt=false;save();loadUI();toast(src.version===1?'旧版备份已导入，请复核新增条款。':'已导入项目备份。')
   }
  }catch(e){alert('导入失败，当前记录未更改。'+e.message)}finally{$('file').value=''}
 };
 document.addEventListener('click',async e=>{
  const t=e.target.closest('button');if(!t)return;const d=t.dataset;
  if(d.go)return switchTab(d.go,d.query);
  if(d.clear){filters[d.clear]=blankFilter();renderChecks(d.clear);return}
  if(d.copy){
   const content=listRows(d.copy).map(r=>r.join('  ')).join('\n');
   try{await navigator.clipboard.writeText(content);toast('已复制完整检查表。')}catch{download(modules[d.copy]+'.txt',content,'text/plain;charset=utf-8')}return
  }
  if(d.listcsv)return csv(modules[d.listcsv],listRows(d.listcsv));
  if(d.del!==undefined||d.tdel!==undefined){
   const isB=d.del!==undefined;if(!confirm('确认删除此'+(isB?'部件':'测试记录')+'？'))return;
   (isB?state.bom:state.tests).splice(+(d.del??d.tdel),1);(isB?drawBOM:drawTests)();save();update();return
  }
  switch(d.action){
   case 'close':$('modal').close();break;
   case 'about':modal('规则与版本',`<p>RoboMaster 2027 机甲大师高校系列赛机器人制作规范手册 V1.0.0（2026-10-15）</p><p>RoboMaster 2027 机甲大师超级对抗赛比赛规则手册 V1.0.0（2026-10-15）</p><p>检查项按空中系统相关条款摘要整理。正文 p.32 对应 PDF 第 33 页。未标 S 的安装指导与建议不计入进度，比赛表格和 R 条款另列。条件项仅在明确不适用时选择 N/A。</p><p>自动返航、充电、回收及换电未作为强制项。航行外观灯自测要求待官方后续更新。</p><div class="notice info">本工具离线运行，不自动追踪手册更新。设计自查与测试记录不能代替官方检录。</div>`);break;
   case 'modelInfo':modal('小飞机总装 · Demo',`<p>从所提供的 SOLIDWORKS 总装提取 45 种显示网格，共 65 个零件实例。材料、光照和展开位移仅为可视化效果。拖动旋转，滚轮或双指缩放，右下角切换视角。</p><p>当前装配坐标下，网格外廓约为 <b class="mono">157.0 × 158.0 × 82.5 mm</b>（两水平轴 × 高）。</p><div class="notice">两水平轴估算值超过 S76 的 141 mm 绝对上限，建议优先复测机体外廓与任意伸展状态。网格精度及方向仅供参考，未用作实测输入。</div><p>此 Demo 含模拟件，不证明结构、灯组或实体防护符合检录要求。</p>`);break;
   case 'addRow':case 'addTest':{
    let b=d.action==='addRow';if(b){state.bom.push({name:'',qty:'1',mass:'',note:''});drawBOM()}else{state.tests.push(freshTest(''));drawTests()}
    save();update();document.querySelector((b?'#bomRows':'#testRows')+' tr:last-child input')?.focus();break}
   case 'useBom':{
    const b=bomInfo();if(!pos(b.total))return toast('请先填写有效的 BOM 重量。');
    if(!b.complete&&!confirm('BOM 尚未完整，只代入已填部分进行模拟，继续？'))return;
    state.fields.cmass=$('cmass').value=String(b.total);simulate('cmass');save();update();break}
   case 'clearCalc':for(let id in modes)state.fields[id]=$(id).value='';state.calcMode='';save();update();break;
   case 'export':download('RM2027-AirLab-backup.json',JSON.stringify(state,null,2),'application/json');dirty=false;break;
   case 'raw':download('AirLab-original.txt',appStorage.getItem(key)??appStorage.getItem('gmaster.airlab.v1'),'text/plain');break;
   case 'import':$('file').click();break;
   case 'csv':csv('BOM',bomRows());break;
   case 'testCSV':csv('测试记录',testRows());break;
   case 'print':preparePrint();window.print();break;
   case 'reset':if(confirm('将清空本项目全部输入、勾选和测试记录。是否继续？')&&confirm('最后确认，清空后只能从已导出的 JSON 恢复。现在清空？')){
    state=defaults();corrupt=false;save();loadUI();toast('项目已重置。')
   }break
  }
 });
 window.addEventListener('beforeprint',preparePrint);
 window.addEventListener('beforeunload',e=>{if(dirty&&(!persist||corrupt)){e.preventDefault();e.returnValue=''}})
}
