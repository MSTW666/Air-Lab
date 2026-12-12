const {chromium}=require('playwright'),{pathToFileURL}=require('url'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const url=pathToFileURL(path.resolve('dist/RM2027_AirLab.html')).href,dir='tmp/airlab/',log=[];
const ok=(v,s)=>{assert.ok(v,s);console.log('OK',s);log.push(s)};
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 const errors=[],network=[];
 try{
 const ctx=await browser.newContext({viewport:{width:1440,height:960},offline:true,acceptDownloads:true});
 const p=await ctx.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>{errors.push(e.message);console.error(e)});p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
 let accept=true,dialogs=0;p.on('dialog',async d=>{dialogs++;if(typeof accept==='function'?accept(dialogs):accept)await d.accept();else await d.dismiss()});
 const val=id=>p.inputValue('#'+id),fill=(id,v)=>p.fill('#'+id,String(v)),go=k=>p.click('nav [data-go='+k+']'),text=sel=>p.locator(sel).innerText(),snap=name=>p.screenshot({path:dir+name+'.png',fullPage:true}),evaluate=s=>p.evaluate(s),click=a=>p.click('button[data-action='+a+']:visible');
 const download=async a=>{const [d]=await Promise.all([p.waitForEvent('download'),click(a)]);return fs.readFileSync(await d.path(),'utf8')};
 await p.goto(url);await p.waitForSelector('[data-ready]');console.log(browser.version());
 ok((await evaluate('parts.length'))===65 && await evaluate('document.querySelector("#stage").dataset.ready==="webgl"'),'3D assembly 65 instances, WebGL');
 await snap('home');await p.click('.cadNote');await p.waitForTimeout(530);ok((await p.locator('#leaders').textContent()).includes('158.0 mm'),'CAD envelope');await snap('measure');await p.click('.cadNote');await p.waitForTimeout(500);
 await p.click('[data-hot="1"]');ok((await text('#partInfo')).includes('双目'),'hotspot');await p.click('#partInfo [data-go=bom]');await go('overview');
 await p.click('[data-view=full]');await p.keyboard.press('Escape');ok(!await evaluate('document.getElementById("stage").classList.contains("large")'),'expand and Escape');
 await p.click('[data-view=camera]');await p.waitForTimeout(600);await p.click('[data-view=reset]');await p.waitForTimeout(470);
 let before=await evaluate('document.querySelector("#model").toDataURL().slice(-70000)');
 const rect=await p.locator('#model').boundingBox();await p.mouse.move(rect.x+rect.width*.52,rect.y+rect.height*.5);await p.mouse.down();await p.mouse.move(rect.x+rect.width*.7,rect.y+rect.height*.56,{steps:6});await p.mouse.up();await p.mouse.wheel(0,-110);await p.waitForTimeout(330);
 ok(before!==await evaluate('document.querySelector("#model").toDataURL().slice(-70000)'),'drag + zoom changes canvas');
 await go('calc');ok((await text('#geoResult')).includes('待补数据'),'empty not passed');
 for(const [m,y] of [[149.9,141],[150,141],[249,60],[249.1,''],[0,''],[-1,'']]){
  await fill('cmass',m);ok(await val('cedge')===String(y),'forward '+m+' -> '+y)
 }
 for(const [y,m] of [[141,150.3],[100,200.6],[60,249],[141.1,''],[100.01,199.3]]){
  await fill('cedge',y);ok(await val('cmass')===String(m),'inverse '+y+' -> '+m)
 }
 for(const [v,m] of [[2803.221,150.3],[1000,200.6],[216,249],[2803.222,''],[1000.001,199.3]]){
  await fill('cvolume',v);ok(await val('cmass')===String(m),'volume '+v+' -> '+m)
 }
 ok(await evaluate('Array.from({length:1410},(_,i)=>(i+1)/10).every(y=>{let m=maxMassFor(y);return edgeFor(m)>=y&&(m===249||edgeFor((Math.round(m*10)+1)/10)<y)})'),'all 1410 inverse boundaries');
 await fill('cmass',200);await fill('len',100);await fill('wid',70);await fill('hei',65);await fill('actualMass',200.6);
 ok((await text('#geoResult')).includes('实测值符合'),'100 x 70 x 65 at 200.6g');await snap('calc');
 await fill('len',100.01);ok(await evaluate('assess().sizeBad'),'oversize per axis');await fill('len',141.01);await fill('wid',1);await fill('hei',1);ok(await evaluate('assess().sizeBad'),'small cuboid volume cannot override long axis');await fill('actualMass','');
 await go('bom');ok(await evaluate('bomInfo().missing===16&&!bomInfo().complete'),'16 empty BOM items');
 const bf=(i,k,v)=>p.fill('[data-b="'+i+'"][data-k="'+k+'"]',String(v));
 await bf(0,'mass',18.75);await bf(0,'qty',4);await bf(1,'qty',0);await bf(2,'mass',0);
 ok(await evaluate('bomInfo().total===75&&bomInfo().missing===13&&!Number.isFinite(assess().m)'),'decimal, quantity, zero and incomplete BOM');
 await bf(1,'qty',1.5);ok(await evaluate('bomInfo().missing===14'),'fractional count invalid');await bf(1,'qty',0);
 for(let i=3;i<16;i++)await bf(i,'qty',0);
 ok(await evaluate('assess().m===75&&!assess().measured'),'complete BOM fallback');
 await fill('target',80);await fill('reserve',6);ok(await evaluate('assess().budget===-1'),'target reserve');
 await click('addRow');await bf(16,'qty',0);await p.click('[data-del="16"]');ok(await evaluate('state.bom.length===16'),'insert/delete BOM');await bf(0,'note','=SUM(1,2)"');
 let csv=await download('csv');ok(csv.includes("'\u003dSUM")&&csv.includes('75')&&csv.includes('""'),'safe CSV escaping and total');await snap('bom');
 await go('calc');await fill('actualMass',249);await fill('len',60);ok(await evaluate('assess().m===249&&assess().edge===60&&assess().measured'),'measured precedence');await fill('actualMass',249.1);ok(await evaluate('assess().sizeBad'),'measured overweight');await fill('actualMass',210);
 await go('energy');for(const [k,v] of Object.entries({cells:2,volts:4,mah:500,peak:30,hl:300,hw:300,hh:200,el:600,ew:300,eh:400,hangWh:300,hangV:30,hangN:4}))await fill(k,v);
 ok(await evaluate('assess().okPower&&assess().okHangar&&assess().wh===4'),'exact Wh, voltage and hangar limits');await snap('energy');
 await fill('mah',501);await fill('peak',30.1);await fill('hangN',4.1);await fill('hw',301);await fill('eh',401);await fill('hangV',30.01);await fill('hangWh',300.01);
 ok(await evaluate('assess().alerts.filter(a=>a.go==="energy").length===7'),'7 independent power/size/count warnings');await go('overview');await snap('alerts');
 await go('drone');const total=await evaluate('stats().total');await p.check('[data-check="drone-01"]');await p.check('[data-check="drone-15"]');await p.check('[data-na="drone-26"]');
 ok(await evaluate('stats().done===1&&stats().total==='+String(total-1)),'advice excluded, N/A denominator');
 await p.fill('[data-evidence="drone-01"][data-k=owner]','林工');await p.fill('[data-evidence="drone-01"][data-k=note]','证据 A <b>demo</b>');
 await fill('search-drone','林工');ok((await p.locator('#drone .checkrow').count())===1,'search owner');await fill('search-drone','');await p.selectOption('#filter-drone','done');ok((await p.locator('#drone .checkrow').count())===2,'checked filter');
 await p.selectOption('#filter-drone','todo');await p.selectOption('[data-type=drone]','advice');ok((await p.locator('#drone .checkrow').count())===1,'status + type combined');await p.click('[data-clear=drone]');await fill('search-drone','S80');await snap('checks');await go('hangar');await p.check('[data-check="hangar-01"]');await go('common');ok(await evaluate("stats('common').done===0&&stats('hangar').done===1"),'independent lists');
 await go('tests');await p.fill('[data-t="0"][data-k="date"]','2026-12-09');await p.selectOption('[data-t="0"][data-k="status"]','失败');
 for(let [k,v] of [['note','试验 A'],['owner','周工'],['change','版本 02']])await p.fill('[data-t="0"][data-k="'+k+'"]',v);
 await fill('notes','变更记录 <script>');await fill('project','离线验收 DEMO');ok(await evaluate('stats().done===2&&assess().failed===1'),'test independent from manual checks');await snap('tests');
 let backup=JSON.parse(await download('export'));ok(backup.tests[0].change==='版本 02'&&backup.checks['drone-01'].owner==='林工','JSON full export');
 await p.reload();await p.waitForSelector('[data-ready]');ok(await evaluate("state.fields.project==='离线验收 DEMO'&&state.tests[0].status==='失败'&&state.checks['drone-26'].na"),'file protocol persistence');
 await go('data');dialogs=0;accept=i=>i===1;await click('reset');ok(dialogs===2&&await val('project')==='离线验收 DEMO','second confirm cancel');accept=true;await click('reset');ok(await evaluate('stats().done===0&&bomInfo().missing===16'),'clear with two confirmations');
 const upload=async o=>{await p.setInputFiles('#file',{name:'offline.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(o))});await p.waitForTimeout(120)};
 await upload(backup);ok(await evaluate("state.tests[0].change==='版本 02'&&state.bom[0].mass==='18.75'&&state.checks['drone-26'].na&&state.checks['drone-01'].owner==='林工'"),'JSON import complete');
 let copy=await evaluate('JSON.stringify(state)');await upload({version:2,fields:[],checks:{},bom:[],tests:[]});ok(copy===await evaluate('JSON.stringify(state)'),'bad import atomic');
 await p.emulateMedia({media:'print'});await p.evaluate(()=>window.dispatchEvent(new Event('beforeprint')));ok((await text('#paper')).includes('周工')&&(await text('#paper')).includes('通用规范')&&(await text('#paper')).includes('S147'),'print includes all pages and evidence');
 await p.pdf({path:dir+'print.pdf',preferCSSPageSize:true,printBackground:true});await p.emulateMedia({media:'screen'});
 await upload({version:1,fields:{project:'旧版'},bom:[{name:'原件',mass:'11.1',qty:'2'}],checks:{'drone-01':{done:true,note:'旧证据'}},tests:[{name:'检录',status:'通过',date:'',note:'旧测试'}]});
 ok(await evaluate("state.version===2&&state.tests[0].note==='旧测试'&&state.checks['drone-01'].done&&assess().m===22.2"),'v1 migration');
 await go('data');await click('reset');await p.setViewportSize({width:390,height:844});
 for(let k of ['overview','calc','bom','energy','drone','hangar','common','tests','data']){
  await go(k);await p.waitForTimeout(130);let dim=await evaluate('[document.documentElement.scrollWidth,innerWidth]');ok(dim[0]===dim[1],'mobile width '+k+' '+dim);
  if(['overview','calc','energy','tests','bom','drone'].includes(k))await p.screenshot({path:dir+'mobile-'+k+'.png'})
 }
 ok(await evaluate('[...document.querySelectorAll(".tablebox")].length===2'),'standalone table scrollers');
 const p2=await ctx.newPage();await p2.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new Error('denied')}});const real=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl2'?null:real.call(this,k,...args)}});
 await p2.goto(url);await p2.waitForSelector('[data-ready]',{timeout:10000});ok(await p2.locator('#storageWarning').isVisible()&&await p2.locator('#stage').getAttribute('data-ready')==='cpu','storage denied and CPU renderer');
 await p2.screenshot({path:dir+'fallback.png'});await p2.close();
 ok(errors.length===0 && network.length===0,'no script errors or remote requests');
 fs.writeFileSync(dir+'passed.json',JSON.stringify({browser:browser.version(),log},null,2));console.log('DONE',log.length);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
