const {chromium}=require('playwright'),assert=require('assert');
(async()=>{let b=await chromium.launch({channel:'msedge'});try{
let p=await b.newPage({offline:true});let accept=true;p.on('dialog',d=>accept?d.accept(d.defaultValue()):d.dismiss());
await p.goto(require('url').pathToFileURL(require('path').resolve('dist/RM2027_AirLab.html')).href);await p.waitForFunction(()=>!!document.querySelector('#modelFiles').onchange);
const file=n=>({name:n+'.obj',mimeType:'text/plain',buffer:Buffer.from('o A\nv 0 0 0\nv 2 0 0\nv 0 1 0\nf 1 2 3')});
await p.setInputFiles('#modelFiles',file('first'));await p.waitForSelector('.modelName');
let id=await p.evaluate(()=>activeId);
await p.click('nav [data-go=calc]');await p.fill('#actualMass','185');await p.click('nav [data-go=overview]');
await p.click('#replaceVersion');await p.click('#replaceMesh');await p.setInputFiles('#modelFiles',file('second'));await p.waitForFunction(()=>document.querySelector('#toast').textContent.includes('替换'));
assert.equal(await p.evaluate(()=>activeId),id);assert.equal(await p.evaluate(()=>catalog.length),2);assert.equal(await p.evaluate(async()=>(await dbOp('get',activeId)).files[0].name),'second.obj');
await p.reload();await p.waitForSelector('.modelName');await p.click('nav [data-go=calc]');assert.equal(await p.inputValue('#actualMass'),'185');await p.click('nav [data-go=overview]');
accept=false;await p.click('#deleteVersion');assert.equal(await p.evaluate(()=>catalog.length),2);
accept=true;await p.click('#deleteVersion');await p.waitForFunction(()=>catalog.length===1);
assert.equal(await p.evaluate(id=>localStorage.getItem('airlab.version.'+id),id),null);assert.equal(await p.evaluate(id=>dbOp('get',id),id),undefined);
console.log('PASS replacement keeps version/data, reload, delete cancel and confirmed delete');
}finally{await b.close()}})()
