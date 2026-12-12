const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
const b=await chromium.launch({channel:'msedge',headless:true});
try{
const p=await b.newPage({viewport:{width:1440,height:960},offline:true});
p.on('pageerror',e=>console.error(e.message,e.stack));p.on('console',m=>{if(m.type()==='error')console.log(m.text())});
await p.goto(pathToFileURL(path.resolve('dist/RM2027_AirLab.html')).href);
await p.waitForSelector('#stage[data-ready]',{timeout:10000});await p.waitForTimeout(450);
async function snap(name){await p.screenshot({path:'tmp/airlab/'+name+'.png'})}
await snap('desktop');await p.click('[data-mode=wire]');await p.waitForTimeout(250);await snap('wire');
await p.click('[data-mode=explode]');await p.waitForTimeout(1100);await snap('explode');
await p.click('[data-mode=solid]');await p.setViewportSize({width:390,height:844});await p.waitForTimeout(1000);await snap('mobile');
console.log('Rendered',b.version(),await p.locator('#stage').getAttribute('data-ready'));
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
