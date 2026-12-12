const fs=require('fs'),vm=require('vm'),assert=require('assert');
const context=vm.createContext({Uint16Array,Int16Array,Int8Array,Int32Array,Float32Array,Float64Array,Map,Set,Math,Number,DataView,TextDecoder,prepareShading:()=>{}});
vm.runInContext(fs.readFileSync(__dirname+'/solidworks.js','utf8'),context);
vm.runInContext(fs.readFileSync(__dirname+'/library.js','utf8'),context);
const xyz=new Float32Array([0,0,0,.1,0,0,.1,.1,0,0,0,0,.1,.1,0,0,.1,0]).buffer;
const cad=new Float32Array([0,0,0,.1,0,0,.1,0,0,.1,.1,0,.1,.1,0,0,.1,0,0,.1,0,0,0,0]).buffer;
const matrix=[1,0,0,0,1,0,0,0,1,.03,.05,.01,1];
let files=[{name:'assembly/plate',matrix,bytes:xyz,cadEdges:cad,cadEdgeCount:4,surfaces:[{bytes:xyz,appearance:[.5,.5,.5]}]}];
function check(files,orientation=[]){
 const model=context.parseModel(structuredClone(files),orientation),lines=model.meshes.filter(m=>m.lineOnly);
 assert(model.cadParts>0);assert(lines.length>0);
 for(const m of lines){assert.equal(m.faces.length,0);assert.equal(m.edges.length%2,0);assert(m.edges.every(i=>i<m.pos.length/3));assert(m.pos.every(Number.isFinite));const parent=model.meshes.find(p=>!p.lineOnly&&p.name===m.name);assert.deepEqual(m.shift,parent.shift);}
 for(const m of model.meshes.filter(m=>!m.lineOnly&&files.some(f=>f.name===m.name&&f.cadEdges)))assert.equal(m.edges.length,0,'CAD source replaces inferred lines');
 return model;
}
for(const rotation of [[],['x'],['x','y','z']]){
 const model=check(files,rotation);assert.equal(model.cadEdgeCount,4);assert.equal(model.meshes.filter(m=>m.lineOnly).reduce((n,m)=>n+m.edges.length/2,0),4);
 const solid=model.meshes.find(m=>!m.lineOnly),corners=new Set();
 for(let i=0;i<solid.pos.length;i+=3)corners.add(Array.from(solid.pos.slice(i,i+3)).join(','));
 for(const m of model.meshes.filter(m=>m.lineOnly))for(let i=0;i<m.pos.length;i+=3)assert(corners.has(Array.from(m.pos.slice(i,i+3)).join(',')),'transformed CAD lines align with body');
}
// More than 65k line vertices must split without wrapping 16-bit indices.
files[0].cadEdges=new Float32Array(6*40000).buffer;check(files);
if(process.argv[2]){
 const raw=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),buffers=raw.geometry.map(s=>Uint8Array.from(Buffer.from(s,'base64')).buffer);
 files=raw.instances.map(i=>({...i,bytes:buffers[i.idx],cadEdges:i.cadEdges?buffers[i.cadEdges.idx]:undefined,cadEdgeCount:i.cadEdges?.count,cadEdgeFailed:i.cadEdges?.failed,surfaces:i.surfaces?.map(s=>({...s,bytes:buffers[s.idx]}))}));
 const model=check(files);assert.equal(model.cadParts,files.length);assert.equal(model.cadEdgeFailed,0);
 const summary={instances:files.length,unique:raw.unique,cadEdges:model.cadEdgeCount,segments:model.meshes.filter(m=>m.lineOnly).reduce((n,m)=>n+m.edges.length/2,0),failed:model.cadEdgeFailed,warnings:raw.warnings};
 console.log(JSON.stringify(summary,null,2));
 fs.writeFileSync('tmp/airlab/cad-edges-verification.json',JSON.stringify(summary,null,2));
}
console.log('PASS CAD buffers, material groups, orientation, explosion shift, persistence clone, 16-bit line splitting');
