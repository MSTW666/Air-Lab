const fs=require('fs'),vm=require('vm'),assert=require('assert');
const events=[],animations=[];
function animate(frames,timing){const a={frames,timing,finished:Promise.resolve(),cancel(){events.push('cancel')}};animations.push(a);return a;}
const ghost={setAttribute(){},getContext:()=>({drawImage(){events.push('snapshot')}}),animate,remove(){events.push('remove')}};
const context=vm.createContext({Math,Promise,document:{createElement:()=>ghost}});
vm.runInContext(fs.readFileSync(__dirname+'/transition.js','utf8'),context);
assert.equal(context.modelSwipeDirection(-160,12,600,800),1);
assert.equal(context.modelSwipeDirection(160,12,600,800),-1);
assert.equal(context.modelSwipeDirection(15,2,100,800),0);
assert.equal(context.modelSwipeDirection(80,150,300,800),0);
assert.equal(context.modelSwipeDirection(-40,2,160,800),1);
for(const d of [-1,1]){const f=context.flightFrames(d,800,-60);assert(f.incoming[0].transform.includes(String(d*816)));assert(f.outgoing[1].transform.includes(String(-d*816)));assert.equal(f.incoming.at(-1).opacity,1);assert.equal(f.outgoing.at(-1).opacity,0)}
(async()=>{
 const canvas={style:{transform:'translateX(-60px)'},width:1600,height:900,animate};
 const stage={clientWidth:800,dataset:{},append(){events.push('append')},querySelector:()=>({animate})};
 const p=context.flyModelTransition(canvas,stage,()=>events.push('swap'),{animate:true,direction:1,dragOffset:-60});
 assert.deepEqual(events.slice(0,3),['snapshot','append','swap']);assert.equal(stage.dataset.transition,'flight');assert.equal(animations.length,3);
 assert.equal(animations[0].timing.duration,740);assert.equal(animations[1].timing.duration,740);
 await p;assert(!stage.dataset.transition);assert(events.includes('remove'));assert.equal(canvas.style.transform,'');
 events.length=0;animations.length=0;
 await context.flyModelTransition(canvas,stage,()=>events.push('swap'),{animate:true,direction:1},true);
 assert.deepEqual(events,['swap']);assert.equal(animations.length,0);
 console.log('PASS swipe direction and thresholds, concurrent outgoing/incoming layers, snapshot before swap, cleanup, reduced motion');
})().catch(e=>{console.error(e);process.exitCode=1});
