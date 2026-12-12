const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(__dirname+'/library.js','utf8');
const context=vm.createContext({Uint16Array,Map,Math});
vm.runInContext(src.slice(src.indexOf('function prepareFeatureEdges'),src.indexOf('function parseModel')),context);
const mesh=(name,xyz)=>({name,pos:Int16Array.from(xyz),faces:Uint16Array.from({length:xyz.length/3},(_,i)=>i)});
const tri1=[0,0,0,100,0,0,100,100,0],tri2=[0,0,0,100,100,0,0,100,0];
let m=[mesh('plate',[...tri1,...tri2])];context.prepareFeatureEdges(m);assert.equal(m[0].edges.length,8,'quad must have four edges');
m=[mesh('plate',tri1),mesh('plate',tri2)];context.prepareFeatureEdges(m);assert.equal(m.reduce((n,x)=>n+x.edges.length,0),8,'material/chunk seam must disappear');
m=[mesh('part A',tri1),mesh('part B',tri2)];context.prepareFeatureEdges(m);assert.equal(m.reduce((n,x)=>n+x.edges.length,0),12,'separate parts retain boundaries');
m=[mesh('fold',[...tri1,0,0,0,100,100,0,0,0,100])];context.prepareFeatureEdges(m);assert.equal(m[0].edges.length,10,'fold must retain crease');
m=[mesh('degenerate',[0,0,0,0,0,0,0,0,0])];context.prepareFeatureEdges(m);assert.equal(m[0].edges.length,0);
console.log('PASS planar diagonals, material/chunk seams, separate parts, crease, degenerate triangles');
const app=vm.createContext({Uint16Array,Int16Array,Int8Array,Int32Array,Map,Set,Math,Number,DataView,TextDecoder,prepareShading:()=>{}});
vm.runInContext(src,app);
const cube='o Cube\nv -50 -40 -50\nv 50 -40 -50\nv 50 40 -50\nv -50 40 -50\nv -50 -40 50\nv 50 -40 50\nv 50 40 50\nv -50 40 50\nf 1 4 3 2\nf 5 6 7 8\nf 1 2 6 5\nf 4 8 7 3\nf 1 5 8 4\nf 2 3 7 6';
for(const orientation of [[],['x'],['x','y','z']]){
 const parsed=app.parseModel([{name:'cube.obj',bytes:new TextEncoder().encode(cube).buffer}],orientation);
 assert.equal(parsed.meshes.reduce((n,m)=>n+m.edges.length/2,0),12,'imported cube has 12 structural edges');
}
const cylinder=[];for(let i=0;i<32;i++){
 const a=i*Math.PI/16,b=(i+1)*Math.PI/16,p=[Math.round(1000*Math.cos(a)),Math.round(1000*Math.sin(a))],q=[Math.round(1000*Math.cos(b)),Math.round(1000*Math.sin(b))];
 cylinder.push(...p,0,...q,0,...q,100,...p,0,...q,100,...p,100);
}
m=[mesh('cylinder',cylinder)];context.prepareFeatureEdges(m);assert.equal(m[0].edges.length/2,64,'smooth cylindrical wall keeps two boundary rings only');
console.log('PASS OBJ parser cube 12 edges, orientation preservation, smooth cylinder without tessellation strips');
