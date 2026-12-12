const {chromium}=require('playwright'),assert=require('assert');
(async()=>{const b=await chromium.launch({channel:'msedge'});try{
const p=await b.newPage({offline:true,viewport:{width:1440,height:1100}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto(require('url').pathToFileURL(require('path').resolve('dist/RM2027_AirLab.html')).href);await p.waitForSelector('#stage[data-ready]');
await p.evaluate(async()=>{
let a=new Float32Array([-0.07,0,-0.07,0.07,0,-0.07,0.07,0,0.07,-0.07,0,-0.07,0.07,0,0.07,-0.07,0,0.07]);
let files=[{name:'Carbon plate',bytes:a.buffer,matrix:[1,0,0,0,1,0,0,0,1,0,0,0,1],appearance:[1,1,1,.3,1,1,.1],material:'carbon fiber eproxy 2d.p2m'}],m=parseModel(files);
if(m.meshes[0].carbon!==1)throw Error('carbon classification');
replaceModel(m,{name:'碳纤维原贴图',files});
});
await p.waitForTimeout(900);assert.equal(errors.length,0);await p.screenshot({path:'tmp/airlab/carbon-proof.png'});console.log('PASS texture render and carbon identification');
}finally{await b.close()}})()
