const modes={cmass:'mass',cedge:'edge',cvolume:'volume'};
function simulate(id){
 const v=F(id);state.calcMode=modes[id];let y=NaN,m=NaN,volume=NaN;
 if(id==='cmass'){m=v;y=edgeFor(m);volume=y**3/1000}
 if(id==='cedge'){y=v;m=maxMassFor(y);if(pos(y))volume=clean(y**3/1000)}
 if(id==='cvolume'){volume=v;m=fromVolume(v);if(pos(v))y=Math.cbrt(v*1000)}
 for(const [k,x] of Object.entries({cmass:m,cedge:y,cvolume:volume})){
  if(k===id)continue;
  let val=finite(x)?String(clean(x)):'';
  $(k).value=val;state.fields[k]=val
 }
}
function drawCalc(){
 $('calc').innerHTML=`<div class="stack">
 ${panel('重量与尺寸换算',fields('cmass cedge cvolume')+`<div class="between padtop fieldrow"><div id="simHint" class="small"></div><div class="actions">${button('代入 BOM','useBom','layers')}${button('清空换算','clearCalc','reset')}</div></div>`,'<span class="pill">S76 · 表 2-9</span>','calc')}
 <div class="two">${panel('实测核对',fields('actualMass len wid hei','')+'<div class="results" id="geoResult"></div><p class="note">优先采用实测重量。未填时仅在 BOM 完整且总重为正时估算。实测尺寸按每轴单独比较，不使用长方体体积判定。</p>',goto('bom','查看 BOM'),'ruler')}
 ${panel('重量与边长限制',`<div id="curve"></div><div class="results" id="geoSummary"></div><p class="note">m &lt; 150 g 时，y = 141 mm。150 ≤ m ≤ 249 g 时，y = round((322.5 − m) / 1.225) mm。超过 249 g 不符合限制。</p><p class="note">等效立方体体积 = y³ ÷ 1000 cm³，仅用于换算。反算在 0.1 g 网格上找满足四舍五入后边长的最大重量。检录以实测重量及刚性容器为准。</p>`,'<span class="pill">S76 / S77</span>')}
 </div></div>`
}
function chart(m){
 const X=v=>42+(v-100)*3.02,Y=e=>22+(150-e)*1.74;
 let path='M42 '+Y(141);
 for(let i=1500;i<=2490;i++)path+=`H${X(i/10).toFixed(2)}V${Y(edgeFor(i/10)).toFixed(2)}`;
 return `<svg class="chart" viewBox="0 0 530 229" role="img" aria-label="S76 最大允许边长随重量增加逐步降低"><defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#69ddea" stop-opacity=".24"/><stop offset="1" stop-color="#69ddea" stop-opacity=".01"/></linearGradient></defs><g font-family="Consolas, monospace" font-size="12" fill="#a1b6cc"><text x="12" y="12">mm</text><text x="510" y="215">g</text>${[60,80,100,120,141].map(y=>`<path d="M42 ${Y(y)}H492" stroke="#2a3a4c"/><text x="34" y="${Y(y)+4}" text-anchor="end">${y}</text>`).join('')}${[100,125,150,175,200,225,249].map(x=>`<text x="${X(x)}" y="212" text-anchor="middle">${x}</text>`).join('')}</g><path d="${path}V190H42Z" fill="url(#shade)"/><path d="${path}" stroke="#79e5f2" fill="none" stroke-width="2.2"/>${pos(m)&&m<=249?`<path stroke-dasharray="4 4" stroke="#f5ca78" d="M${X(Math.max(100,m))} 190V${Y(edgeFor(m))}"/><circle cx="${X(Math.max(100,m))}" cy="${Y(edgeFor(m))}" r="5" fill="#f5ca78"/>`:''}</svg>`
}
function updateCalc(a){
 const k=Object.keys(modes).find(k=>modes[k]===state.calcMode),v=F(k),cm=F('cmass'),y=F('cedge');
 const invalid=finite(v)&&(!pos(v)||!finite(cm)||cm>249||!finite(y)||y>141);
 $('simHint').className='small '+(invalid?'bad':'');
 $('simHint').textContent=!finite(v)?'任选一项输入即可联算。换算结果不会覆盖实测值。':invalid?'输入须为正，重量上限 249 g、边长上限 141 mm。':k==='cmass'?'按输入重量计算各轴上限，结果四舍五入至整数毫米。':'按'+names[k]+'反算，允许重量最多 '+fmt(cm)+' g。';
 $('geoResult').innerHTML=result('判定重量 · '+a.source,exact(a.m)+' g',a.m>249?'bad':'')+result('三轴各自上限',finite(a.edge)?a.edge+' mm':a.m>249?'超重，无适用值':'待填',a.m>249?'bad':'')+axisResults(a)+result('核对结果',a.sizeStatus,a.sizeBad?'bad':a.geo&&pos(a.m)?'good':'muted');
 $('geoSummary').innerHTML=result('按实测三轴反算上限',a.geo?pos(a.limit)?fmt(a.limit)+' g':'无可行重量':'待填',a.long>141?'bad':'')+result('重量余量',remaining(a.margin,'g'),a.margin<0?'bad':'')+result('实测最长轴余量',remaining(a.space,'mm'),a.space<0?'bad':'');
 $('curve').innerHTML=chart(finite(v)?cm:a.m)
}
function drawEnergy(){
 $('energy').innerHTML=`<div class="stack">${panel('小飞机电池预算',`<div class="two"><div>${fields('cells volts mah peak','')}<p class="note">同规格电池数量 × 标称电压 × 单块 mAh ÷ 1000。工作电压按任意时刻、任一点相对电池负极的最高实际值单独核验。</p></div><div id="batteryResult"></div></div>`,'<span class="pill">S76 · 4 Wh / 30 V</span>','energy')}
 ${panel('机库参数核验',`<div class="two"><div class="stack"><div>${fields('hl hw hh')}<div class="results" id="folded"></div></div><div>${fields('el ew eh')}<div class="results" id="extended"></div></div></div><div>${fields('hangN hangWh hangV')}<div class="results" id="hangStatus"></div><p class="note">按 L × W × H 独立核对。收纳上限 300 × 300 × 200 mm，伸展上限 600 × 300 × 400 mm。机库自身重量不限。电池类型另依 S4 核查。</p><div class="actions padtop">${goto('hangar','打开机库检查表')}</div></div></div>`,'<span class="pill">S82–S83 · 表 2-10</span>','hangar')}</div>`
}
function updateEnergy(a){
 $('batteryResult').innerHTML=`<div class="results">${powerLines(a.items.slice(0,2))}${result('容量余量',remaining(4-a.wh,'Wh'),a.wh>4?'bad':'')}${result('电压余量',remaining(30-a.peak,'V'),a.peak>30?'bad':'')}</div>${a.invalidBattery?'<div class="notice bad">数量须为正整数，电压和容量须大于零。</div>':''}`;
 $('folded').innerHTML=powerLines(a.items.slice(2,5));$('extended').innerHTML=powerLines(a.items.slice(5,8));$('hangStatus').innerHTML=powerLines(a.items.slice(8))
}
function cell(type,i,k,v,label,css='',kind='text'){
 return `<input class="${css}" type="${kind}" ${kind==='number'?'min="0" step="'+(k==='qty'?'1':'any')+'"':''} data-${type}="${i}" data-k="${k}" value="${esc(v)}" aria-label="第 ${i+1} 行${label}" placeholder="${esc(label)}">`
}
const delBtn=(i,k)=>`<button data-${k}="${i}" aria-label="删除第 ${i+1} 行" title="删除">${icon('trash')}</button>`;
function drawBOM(){
 $('bom').innerHTML=`<div class="stack"><div class="two">${panel('重量构成','<div id="bomSummary" class="summary"></div><div id="bar" class="padtop"></div><div id="breakdown"></div>',goto('calc','尺寸核对'),'layers')}${panel('目标与预留',fields('target reserve','')+'<div class="results" id="remaining"></div>','<small>内部设计目标</small>')}</div>
 ${panel('部件明细',`<p>数量填 0 表示不使用，单件质量留空表示未知。数量应为非负整数，质量可填小数。预留不计入 BOM 总重。</p><div class="tablebox padtop"><table><thead><tr><th>#</th><th>部件名称</th><th>数量</th><th>单件质量 / g</th><th>小计 / g</th><th>备注</th><th>操作</th></tr></thead><tbody id="bomRows"></tbody></table></div><div class="actions">${button('添加部件','addRow','plus')}</div>`,button('导出 CSV','csv','download'),'bom')}</div>`;
 $('bomRows').innerHTML=state.bom.map((r,i)=>`<tr><td class="muted mono">${String(i+1).padStart(2,'0')}</td><td>${cell('b',i,'name',r.name,'部件名称','name')}</td><td>${cell('b',i,'qty',r.qty,'数量','','number')}</td><td>${cell('b',i,'mass',r.mass,'未知','','number')}</td><td class="mono" id="sum${i}"></td><td>${cell('b',i,'note',r.note,'备注','noteinput')}</td><td>${delBtn(i,'del')}</td></tr>`).join('')
}
function updateBOM(a){
 const b=a.b;
 $('bomSummary').innerHTML=`<div><small>已填总重</small><strong class="${b.total>249?'bad':'accent'}">${exact(b.total)} <small>g</small></strong></div><div><small>未填或无效</small><strong class="${b.missing?'warn':''}">${b.missing} <small>项</small></strong></div><div><small>已填 / 使用中</small><strong>${b.filled} <small>/ ${b.used}</small></strong></div>`;
 $('remaining').innerHTML=result('扣除预留后 · '+(b.complete?'完整 BOM':'仅已填部分'),remaining(a.budget,'g'),a.budget<0?'bad':'')+result('距 249 g 绝对上限',remaining(249-b.total,'g'),b.total>249?'bad':'');
 const pieces=[];
 b.rows.forEach(({valid,sum,off},i)=>{
  const td=$('sum'+i),tr=td.parentNode;tr.classList.toggle('unused',off);tr.children[3].classList.toggle('missing',!valid);
  td.textContent=off?'不使用':valid?exact(sum):state.bom[i].qty===''||state.bom[i].mass===''?'未填':'无效';td.className='mono '+(!valid?'warn':off?'muted':'');
  if(sum>0)pieces.push({name:state.bom[i].name||'部件 '+(i+1),sum,color:`hsl(${(183+i*47)%360} 63% 68%)`})
 });
 pieces.sort((a,b)=>b.sum-a.sum);
 $('bar').innerHTML=`<div class="track" style="height:10px">${pieces.map(r=>`<div style="background:${r.color};width:${r.sum/b.total*100}%;border-radius:0"></div>`).join('')}</div>`;
 $('breakdown').innerHTML=pieces.length?pieces.map(r=>`<span><em style="background:${r.color}"></em>${esc(r.name)} · ${fmt(r.sum/b.total*100,1)}% · ${exact(r.sum)} g</span>`).join(''):'<small>录入单件质量后显示各部件占比。</small>'
}
function drawTests(){
 $('tests').innerHTML=`<div class="stack">${panel('安全测试',`<div class="summary" id="testSummary"></div><p class="note">测试记录独立保存，不会更改规则勾选。航行外观灯自测要求待官方更新，此处仅记录内部验证。</p>`,button('导出 CSV','testCSV','download'),'tests')}
 ${panel('测试明细',`<div class="tablebox"><table><thead><tr><th>测试项目</th><th>测试日期</th><th>状态</th><th>证据 / 结果</th><th>负责人</th><th>设计变更</th><th>操作</th></tr></thead><tbody id="testRows">${state.tests.map((r,i)=>`<tr><td>${cell('t',i,'name',r.name,'测试项目','name')}</td><td>${cell('t',i,'date',r.date,'测试日期','date','date')}</td><td><select data-t="${i}" data-k="status" aria-label="第 ${i+1} 行测试状态">${testStates.map(v=>`<option ${r.status===v?'selected':''}>${v}</option>`).join('')}</select></td><td>${cell('t',i,'note',r.note,'证据或结果','noteinput')}</td><td>${cell('t',i,'owner',r.owner,'负责人','owner')}</td><td>${cell('t',i,'change',r.change,'设计变更','noteinput')}</td><td>${delBtn(i,'tdel')}</td></tr>`).join('')}</tbody></table></div><div class="actions">${button('添加测试','addTest','plus')}</div>`,'<small>可横向滚动查看全部字段</small>')}
 ${panel('项目变更日志',`<textarea id="notes" placeholder="记录版本、原因、影响与后续复测…" aria-label="项目变更日志">${esc(state.notes)}</textarea>`)}</div>`
}
function updateTests(){
 $('testSummary').innerHTML=testStates.map((s,i)=>`<div><small>${s}</small><strong class="${['muted','good','bad','warn'][i]}">${state.tests.filter(t=>t.status===s).length}</strong></div>`).join('');
 $$('select[data-t]').forEach(el=>el.className=['','good','bad','warn'][testStates.indexOf(el.value)])
}
