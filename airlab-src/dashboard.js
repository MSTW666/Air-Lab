function drawing(k){
 let body={
 weight:`<path d="m11 57 42-22 44 21-43 23zM11 57v7l43 22 43-22v-8M54 79v7" fill="#1a3849"/><path d="M33 51 40 24q14-9 28 0l7 27q-18 14-42 0Z" fill="#214555"/><ellipse cx="54" cy="24" rx="14" ry="5"/><path d="M48 24c-7-23 19-23 12 0M51 22c-3-15 9-15 6 0M40 26l-5 24m30-23 5 25"/><path opacity=".5" d="M15 59 54 80l42-22M28 53l26 13 26-13"/>`,
 cube:`<path d="M16 30 52 11l38 19v40L53 89 16 70z" fill="#1b3e50" fill-opacity=".48"/><path d="m16 30 37 19 37-19M53 49v40M10 24 52 3l45 23M97 33v38M94 36l3-4 3 5M94 68l3 4 3-5"/><path stroke-dasharray="3 3" d="M52 11v39L16 70m36-20 38 20"/><path opacity=".4" d="M28 24l37 19v39M40 17l37 19v40M28 36l37-19M40 43l37-19M16 43l37 19 37-19M16 56l37 19 37-19"/>`,
 energy:`<path d="M14 41 64 15l28 14v33L42 88 14 74z" fill="#1c4151"/><path d="m14 41 28 14 50-26M42 55v33M23 36l28 14v33M31 32l28 14v33M41 27l28 14v33M50 23l28 14v33M59 18l28 14v33"/><path d="m27 49-6 10 6 2-1 9 8-13-6-2 1-6z" fill="#73e6f3"/><path d="M19 41Q4 22 29 19L46 8m-21 30Q11 26 37 21l14-10"/>`,
 layers:[0,16,32].reverse().map(i=>`<g transform="translate(0 ${i})"><path d="m11 31 41-21 43 21v6L53 59 11 37z" fill="#132f40"/><path d="m11 31 42 22 42-22M53 53v6"/><path d="m21 31 31-16 33 16-32 17zM29 32l24-12 23 11-23 12z" opacity=".53" stroke-dasharray="3 2"/></g>`).join('')
 }[k];
 return `<svg aria-hidden="true" class="drawing" viewBox="0 0 108 96" fill="none" stroke="#61b9ca" stroke-width="1.15" stroke-linejoin="round">${body}</svg>`
}
function home(a){
 const s=stats(),b=a.b;
 const stateName=a.alerts.length?'存在风险':a.failed?'测试待处理':s.left||!a.measured||!a.geo||!a.okHangar||!a.okPower||!b.complete||!state.tests.length||a.ts!==state.tests.length?'待核对':'已完成自查';
 $('progress').innerHTML=`<div class="paneltitle"><h2>设计自查</h2><span class="chip ${a.alerts.length?'bad':stateName==='待核对'?'cond':a.failed?'warn':'good'}">${stateName}</span></div>
 <div class="ringrow"><div class="ring"><svg viewBox="0 0 120 120"><circle fill="none" stroke="#273949" cx="60" cy="60" r="50" stroke-width="8"/><circle fill="none" stroke="#79e5f2" cx="60" cy="60" r="50" stroke-width="8" stroke-linecap="${s.done?'round':'butt'}" stroke-dasharray="${314.159*s.done/s.total} 315" transform="rotate(-90 60 60)"/><circle cx="60" cy="60" r="58" fill="none" stroke="#648798" stroke-dasharray="1.02 5.054" stroke-width="2"/></svg><strong>${s.pct}<small>%</small></strong></div>
 <div class="ringcopy"><b>${s.done} <small>/ ${s.total}</small></b><small>已核对条款</small><div class="small padtop">待核对 <span class="accent mono">${s.left}</span> 项</div></div></div>
 <div class="modlist">${Object.entries(modules).map(([k,name])=>{let q=stats(k);return `<button class="modrow" data-go="${k}"><div class="between"><span class="row">${icon(k)}${name}</span><span class="mono">${q.done} <span class="muted">/ ${q.total}</span></span></div>${track(100*q.done/q.total)}</button>`}).join('')}</div>
 <button class="testlink" data-go="tests"><span class="row">${icon('tests')}测试记录</span><span class="row ${a.failed?'bad':''}">${a.failed?a.failed+' 项待处理':a.ts+' / '+state.tests.length+' 通过'} ${icon('next')}</span></button>`;
 function tile(k,go,title,value,unit,foot,v,limit,bad){
  return `<button class="metric" data-go="${go}"><span class="row">${icon(k)}${title}</span>${drawing(k)}<span class="value ${bad?'bad':''}">${value} <small>${unit}</small></span><small class="${bad?'bad':''}">${foot}</small>${track(v/limit*100,bad?'var(--red)':'var(--a)')}</button>`
 }
 const edgeCaption=finite(a.edge)?'限值 '+a.edge+' mm · '+remaining(a.space,'mm'):'绝对上限 141 mm · S76';
 $('metrics').innerHTML=tile('weight','calc','整机重量',mass(a.m),'g',a.source+' · 上限 249 g',a.m,249,a.m>249||a.margin<0)+tile('cube','calc','实测最大边长',fmt(a.long),'mm',edgeCaption,a.long,a.edge||141,a.axes.some(i=>i.over))+tile('energy','energy','供电总容量',fmt(a.wh,5),'Wh',pos(a.wh)?remaining(4-a.wh,'Wh'):'上限 4 Wh · S76',a.wh,4,a.wh>4||a.invalidBattery)+tile('layers','bom','BOM 已填重量',mass(b.total),'g',b.missing?'缺 '+b.missing+' 项 · 已填 '+b.filled+' 项':b.complete?'已完整填写':'暂无有效用量',b.filled,b.used||1,b.total>249);
 let warnings=a.alerts.map(t=>`<div class="between"><span>${t.msg}</span>${goto(t.go,'核对')}</div>`);
 if(a.failed)warnings.push(`<div class="between">${a.failed} 项测试失败或待复测 ${goto('tests','查看')}</div>`);
 $('overviewDetail').innerHTML=`${warnings.length?`<div class="notice bad">${warnings.join('')}</div>`:''}<div class="two padtop">${panel('尺寸与重量余量',`<div class="results">${axisResults(a)}${result('按实测三轴反算重量',remaining(a.margin,'g'),a.margin<0?'bad':'')}${result(a.source+' · S76',a.sizeStatus,a.sizeBad?'bad':pos(a.m)&&a.geo?'good':'muted')}</div>`,goto('calc','录入实测'))}${panel('供电与机库',`<div class="results">${powerLines(a.items.slice(0,2))}${result('机库参数核验',a.items.slice(2).filter(i=>i.status==='符合').length+' / 9 项符合',a.items.slice(2).some(i=>i.over||i.invalid)?'bad':'')}${result('机库装载量',fmt(F('hangN'))+' / 4 台',F('hangN')>4?'bad':'')}${result('机库供电',fmt(F('hangWh'))+' Wh · '+fmt(F('hangV'))+' V')}</div>`,goto('energy','核对预算'))}</div>`
}
const axisResults=a=>a.axes.map(({v,margin,over},i)=>result(['长 L','宽 W','高 H'][i]+' · '+exact(v)+' mm',!pos(v)?finite(v)?'无效':'待填':over&&!finite(margin)?'超出 141 mm':remaining(margin,'mm'),over||finite(v)&&!pos(v)?'bad':finite(margin)?'good':'muted')).join('');
const powerLines=items=>items.map(i=>result(i.label.replace('机库','')+' · 上限 '+i.max+' '+i.unit,exact(i.v)+' '+i.unit+' · '+i.status,i.over||i.invalid?'bad':i.status==='符合'?'good':'muted')).join('');
function drawHeader(){
 $('title').textContent=pages[current][0];$('en').textContent=pages[current][1];
 let a=assess();$('headRight').innerHTML=current==='overview'&&a.alerts.length?`<button class="flat bad" data-go="${a.alerts[0].go}">${icon('info')} ${a.alerts.length} 项参数预警</button>`:`<button class="flat" data-action="about">${icon('book')} RMUC 2027 · V1.0.0</button>`
}
function switchTab(k,q){
 if(!pages[k])return;current=k;
 $$('main section').forEach(el=>el.classList.toggle('active',el.id===k));$$('nav button').forEach(el=>el.classList.toggle('active',el.dataset.go===k));
 if(lists[k]&&q){filters[k]={q,status:'all',type:'all'};renderChecks(k)}
 const more=$('navMore');if(more){more.classList.toggle('active',!['overview','calc','bom'].includes(k));more.setAttribute('aria-label',!['overview','calc','bom'].includes(k)?'更多，当前：'+pages[k][0]:'更多功能')}
 update();window.scrollTo(0,0);
}
function update(){
 const a=assess();drawHeader();
 if(current==='overview')home(a);
 if(current==='calc')updateCalc(a);
 if(current==='energy')updateEnergy(a);
 if(current==='bom')updateBOM(a);
 if(current==='tests')updateTests(a);
 if(current==='data')updateData(a)
}
