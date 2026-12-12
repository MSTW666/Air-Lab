const fs=require('fs'),vm=require('vm'),assert=require('assert');
let time=0;const classes=new Set();
const canvas={style:{}},stage={clientWidth:1000,clientHeight:600,dataset:{},classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)}};
const items=['a','b','c'].map(id=>({id,image:{style:{},src:'data:preview'},label:{style:{}}}));
const context=vm.createContext({console,Math,Promise,Map,Set,canvas,stage,items,activeId:'a',catalog:items.map(i=>({id:i.id})),busy:false,frames:[],performance:{now:()=>time},requestAnimationFrame:cb=>setImmediate(()=>{time+=16;cb(time)}),flyModelTransition:()=>{throw Error('unexpected fallback')}});
vm.runInContext(fs.readFileSync(__dirname+'/orbit.js','utf8'),context);
vm.runInContext("captureModelPreview=()=> 'data:current';orbit={canvas,stage,scene:{style:{setProperty(){}}},items,turn:0,blend:0,browsing:false,focusId:'a'};const paint=paintOrbit;paintOrbit=(...args)=>{paint(...args);frames.push({blend:orbit.blend,focus:orbit.focusId,turn:orbit.turn})};",context);
(async()=>{
 context.restoreOrbitLive();assert.equal(canvas.style.transform,'');assert.equal(canvas.style.opacity,'');assert(!classes.has('orbitBrowsing'));assert(items.every(i=>i.image.hidden&&i.label.hidden));
 context.orbitDrag(30);assert(classes.has('orbitBrowsing'));assert.equal(canvas.style.opacity,'0');assert.equal(vm.runInContext('orbit.blend',context),1/3);assert(items[0].image.style.transform.includes('scale(0.'));
 await context.settleOrbit();assert.equal(canvas.style.transform,'');assert(!classes.has('orbitBrowsing'));assert.equal(context.busy,false);
 context.activeId='b';let swaps=0;context.frames.length=0;
 await context.orbitTransition(canvas,stage,()=>swaps++,{animate:true,direction:1});
 assert.equal(swaps,1);assert.equal(context.frames[0].blend,0);assert(context.frames.some(f=>f.blend===1));assert.equal(context.frames.at(-1).blend,0);assert.equal(context.frames.at(-1).focus,'b');
 assert.equal(canvas.style.transform,'');assert.equal(canvas.style.opacity,'');assert(!stage.dataset.transition);assert(items.every(i=>i.image.hidden&&i.label.hidden));
 context.activeId='c';context.frames.length=0;await context.orbitTransition(canvas,stage,()=>swaps++,{animate:true},true);assert.equal(context.frames.length,1);assert(!classes.has('orbitBrowsing'));
 console.log('PASS single-model rest, gradual drag scale, cancelled drag return, shrink/rotate/enlarge phases, exact-size handoff, reduced motion');
})().catch(e=>{console.error(e);process.exitCode=1});
