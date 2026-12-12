const {chromium}=require('playwright'),assert=require('assert');
(async()=>{const b=await chromium.launch({channel:'msedge'});try{
const p=await b.newPage({offline:true});p.on('dialog',d=>d.accept(d.defaultValue()));
await p.goto(require('url').pathToFileURL(require('path').resolve('dist/RM2027_AirLab.html')).href);
await p.waitForFunction(()=>!!document.querySelector('#modelFiles').onchange);
await p.setInputFiles('#modelFiles',{name:'direction.obj',mimeType:'text/plain',buffer:Buffer.from('o A\nv 0 0 0\nv 3 0 0\nv 0 1 2\nf 1 2 3')});
await p.waitForSelector('.modelName');
await p.click('nav [data-go=calc]');await p.fill('#actualMass','166');await p.click('nav [data-go=overview]');
const before=await p.evaluate(async()=>Array.from(parseModel((await dbOp('get',activeId)).files).meshes[0].pos));
await p.click('[data-axis=flip]');await p.waitForFunction(()=>!busy);
assert.deepEqual(await p.evaluate(async()=>(await dbOp('get',activeId)).orientation),['x','x']);
const after=await p.evaluate(async()=>{let r=await dbOp('get',activeId);return Array.from(parseModel(r.files,r.orientation).meshes[0].pos)});
assert.notDeepEqual(before,after);await p.reload();await p.waitForSelector('.modelName');
assert.deepEqual(await p.evaluate(async()=>(await dbOp('get',activeId)).orientation),['x','x']);
await p.click('nav [data-go=calc]');assert.equal(await p.inputValue('#actualMass'),'166');await p.click('nav [data-go=overview]');
await p.click('[data-axis=reset]');await p.waitForFunction(()=>!busy);
assert.deepEqual(await p.evaluate(async()=>{let r=await dbOp('get',activeId);return Array.from(parseModel(r.files,r.orientation).meshes[0].pos)}),before);
console.log('PASS flip, persistence, weight preservation, reset');
}finally{await b.close()}})()
