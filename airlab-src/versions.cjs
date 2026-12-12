const {chromium}=require('playwright'),assert=require('assert');
(async()=>{let b=await chromium.launch({channel:'msedge'});try{
let p=await b.newPage({offline:true});p.setDefaultTimeout(4000);p.on('pageerror',console.error);p.on('dialog',d=>{console.log(d.message());d.accept(d.defaultValue())});
await p.goto(require('url').pathToFileURL(require('path').resolve('dist/RM2027_AirLab.html')).href);
await p.waitForFunction(()=>document.querySelector('#modelFiles').onchange!=null);
let go=k=>p.click('nav [data-go='+k+']'),mass=async v=>{await go('calc');if(v)await p.fill('#actualMass',v);let m=await p.inputValue('#actualMass');await go('overview');return m};
await mass('123');
for(let name of ['alpha.obj','beta.stl']){
let obj='o A\nv 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\no B\nv 0 0 2\nv 1 0 2\nv 0 1 2\nf 4 5 6';
let stl=[0,2].map(z=>'solid p\nfacet normal 0 0 1\nouter loop\nvertex 0 0 '+z+'\nvertex 1 0 '+z+'\nvertex 0 1 '+z+'\nendloop\nendfacet\nendsolid').join('\n');
await p.setInputFiles('#modelFiles',{name,mimeType:'text/plain',buffer:Buffer.from(name.endsWith('obj')?obj:stl)});
await p.waitForFunction(n=>document.querySelector('.modelName')?.textContent===n,name.split('.')[0]);assert(await p.isVisible('[data-mode=explode].active'));await mass(name.startsWith('a')?'111':'222')
}
await p.reload();await p.waitForSelector('.modelName');assert.equal(await mass(),'222');
for(let v of ['111','123']){await p.click('[data-step="-1"]');assert.equal(await mass(),v)}
await p.click('[data-step="1"]');assert.equal(await mass(),'111');console.log('PASS')
}finally{await b.close()}})()
