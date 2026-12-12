const {chromium}=require('playwright'),assert=require('assert');
(async()=>{let b=await chromium.launch({channel:'msedge'});try{
let p=await b.newPage({offline:true,viewport:{width:1440,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto(require('url').pathToFileURL(require('path').resolve('dist/RM2027_AirLab.html')).href);await p.waitForSelector('#stage[data-ready]');
let result=await p.evaluate(()=>{
const base={name:'PCB with chips',matrix:[1,0,0,0,1,0,0,0,1,0,0,0,1],surfaces:[]};
for(const [x,color] of [[-.05,[.05,.36,.08]],[.02,[.03,.03,.03]],[.06,[.8,.8,.8]]]){
const xyz=new Float32Array([x,0,-.04,x+.025,0,-.04,x+.025,0,.04,x,0,-.04,x+.025,0,.04,x,0,.04]);
base.surfaces.push({bytes:xyz.buffer,appearance:[...color,.3,1,.5,.4],material:x>.05?'aluminum':'color'});
}
const m=parseModel([base]);replaceModel(m,{name:'PCB 面级外观',files:[base]});
return {count:m.count,colors:m.meshes.map(x=>x.color),shifts:m.meshes.map(x=>x.shift)}
});
assert.equal(result.count,1);assert.equal(result.colors.length,3);assert.deepEqual(result.shifts[0],result.shifts[1]);
assert.notDeepEqual(result.colors[0],result.colors[1]);await p.waitForTimeout(500);assert.equal(errors.length,0);
console.log('PASS surface RGB separation, component grouping, shared explosion shift, shader');
await p.screenshot({path:'tmp/airlab/surface-proof.png'});
}finally{await b.close()}})()
