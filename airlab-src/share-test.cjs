const fs=require('fs'),vm=require('vm'),assert=require('assert');
const path=process.argv[2]||'dist/GMASTER AirLab - 三版分享.html';
const html=fs.readFileSync(path,'utf8'),payload=html.match(/<script id="airlab-bundle" type="application\/octet-stream">([^<]+)<\/script>/)[1];
async function test(blocked){
 const saved=new Map([['gmaster.airlab.v2','host sentinel'],['airlab.current','host-version']]);
 const context=vm.createContext({console,assert,Uint8Array,Uint16Array,Int8Array,Int16Array,Int32Array,Float32Array,Float64Array,ArrayBuffer,Map,Set,Math,Number,DataView,TextDecoder,TextEncoder,Blob,Response,CompressionStream,DecompressionStream,crypto:require('crypto').webcrypto,atob,btoa,document:{getElementById:id=>id==='airlab-bundle'?{textContent:payload}:null},localStorage:{getItem:k=>{if(blocked)throw Error('storage blocked');return saved.get(k)??null},setItem:(k,v)=>{if(blocked)throw Error('storage blocked');saved.set(k,v)},removeItem:k=>saved.delete(k)},prepareShading:()=>{},alert:msg=>{throw Error(msg)}});
 for(const name of ['base.js','rules.js','app.js','solidworks.js','library.js','share.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+name,'utf8'),context);
 await vm.runInContext('loadShareBundle()',context);
 vm.runInContext("catalog=sharedData.catalog;storageUI=()=>{};loadUI=()=>{};libUI=()=>{};replaceModel=(model)=>{if(model)assert(model.meshes.length>0)};readStorage();",context);
 const catalog=vm.runInContext('catalog',context);
 assert.equal(catalog.length,3);
 for(const c of catalog){await context.choose(c.id);assert.equal(vm.runInContext('activeId',context),c.id);assert.equal(vm.runInContext('JSON.stringify(state)',context),vm.runInContext('JSON.stringify(validate(sharedData.records[activeId]))',context));}
 assert.equal(saved.get('gmaster.airlab.v2'),'host sentinel');assert.equal(saved.get('airlab.current'),'host-version');
 const packed=await context.buildSharePayload();assert.equal(packed.count,3);
 const json=JSON.parse(require('zlib').gunzipSync(Buffer.from(packed.payload,'base64')));assert(!JSON.stringify(json).includes('sourcePath'));
 console.log('PASS share: 3 models, per-version records, full buffer round trip, isolated storage, blocked storage='+blocked);
}
(async()=>{await test(false);await test(true)})().catch(e=>{console.error(e);process.exitCode=1});
