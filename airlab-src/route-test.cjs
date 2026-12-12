const {chromium}=require('playwright'),assert=require('assert');
(async()=>{
const b=await chromium.launch({channel:'msedge'});
try{
for(const native of [false,true]){
 const p=await b.newPage({offline:true});p.setDefaultTimeout(5000);
 if(native)await p.addInitScript(()=>{window.calls=[];window.chrome.webview={addEventListener(){},postMessage(m){calls.push(m)},postMessageWithAdditionalObjects(m,a){calls.push([m,a[0].name])}}});
 await p.goto(require('url').pathToFileURL(require('path').resolve('dist/RM2027_AirLab.html')).href);
 await p.waitForFunction(()=>!!window.routeAssembly);
 await p.setInputFiles('#modelFiles','tmp/airlab/cad/小飞机总装.SLDASM');
 if(native){assert.deepEqual(await p.evaluate(()=>calls.at(-1)),['drop','小飞机总装.SLDASM']);await p.click('#openSW');assert.equal(await p.evaluate(()=>calls.at(-1)),'open')}
 else assert((await p.innerText('#modalContent')).includes('AirLab.exe'));
 console.log(native?'PASS mocked native file routing':'PASS browser EXE guidance')
}
}finally{await b.close()}
})()
