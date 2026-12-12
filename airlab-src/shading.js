// Build crease-preserving normals and short-range ambient occlusion in display space.
function prepareShading(meshes){
 const size=112,unit=160/size,origin=80,vox=new Uint8Array(size**3);
 const cell=(x,y,z)=>{
  x=Math.floor((x+origin)/unit);y=Math.floor((y+origin)/unit);z=Math.floor((z+origin)/unit);
  return x<0||y<0||z<0||x>=size||y>=size||z>=size?-1:x+size*(y+size*z)
 };
 const mark=(x,y,z)=>{const i=cell(x,y,z);if(i>=0)vox[i]=1};
 for(const m of meshes){
  const p=m.pos;
  for(let j=0;j<p.length;j+=9){
   const a=[p[j]/200,p[j+1]/200,p[j+2]/200],b=[p[j+3]/200,p[j+4]/200,p[j+5]/200],c=[p[j+6]/200,p[j+7]/200,p[j+8]/200];
   const steps=Math.min(150,Math.max(1,Math.ceil(Math.max(Math.hypot(...a.map((x,k)=>x-b[k])),Math.hypot(...a.map((x,k)=>x-c[k])),Math.hypot(...b.map((x,k)=>x-c[k])))/unit*1.5)));
   for(let u=0;u<=steps;u++)for(let v=0;v<=steps-u;v++){
    const s=u/steps,t=v/steps;
    mark(a[0]+(b[0]-a[0])*s+(c[0]-a[0])*t,a[1]+(b[1]-a[1])*s+(c[1]-a[1])*t,a[2]+(b[2]-a[2])*s+(c[2]-a[2])*t)
   }
  }
 }
 const dirs=Array.from({length:24},(_,i)=>{const z=1-2*(i+.5)/24,a=i*2.399963,s=Math.sqrt(1-z*z);return [Math.cos(a)*s,z,Math.sin(a)*s]});
 const aoCache=new Map();
 for(const m of meshes){
  const p=m.pos,n=m.nor,adj=new Map();
  for(let j=0;j<p.length;j+=3){
   const key=p[j]+','+p[j+1]+','+p[j+2],normal=[n[j/3*4]/127,n[j/3*4+1]/127,n[j/3*4+2]/127];
   if(!adj.has(key))adj.set(key,[]);
   const list=adj.get(key);
   if(!list.some(a=>a[0]*normal[0]+a[1]*normal[1]+a[2]*normal[2]>.9999))list.push(normal)
  }
  for(let j=0;j<p.length;j+=3){
   const q=j/3*4,base=[n[q]/127,n[q+1]/127,n[q+2]/127],sum=[0,0,0];
   const key=p[j]+','+p[j+1]+','+p[j+2];
   for(const v of adj.get(key))if(v[0]*base[0]+v[1]*base[1]+v[2]*base[2]>.7)for(let k=0;k<3;k++)sum[k]+=v[k];
   const len=Math.hypot(...sum)||1,normal=sum.map(x=>x/len);
   for(let k=0;k<3;k++)n[q+k]=Math.round(normal[k]*127);
   const cache=key+':'+normal.map(x=>Math.round(x*8)).join(',');
   let value=aoCache.get(cache);
   if(value==null){
    const point=[p[j]/200,p[j+1]/200,p[j+2]/200];let hit=0,weight=0;
    for(const d of dirs){
     const dot=d[0]*normal[0]+d[1]*normal[1]+d[2]*normal[2];if(dot<.15)continue;
     weight+=dot;
     for(const t of [2.4,3.5,5,7,10,14]){
      const at=cell(point[0]+normal[0]*unit*.8+d[0]*unit*t,point[1]+normal[1]*unit*.8+d[1]*unit*t,point[2]+normal[2]*unit*.8+d[2]*unit*t);
      if(at>=0&&vox[at]){hit+=dot*(1-t/22);break}
     }
    }
    value=Math.round(255*Math.max(.16,1-hit/Math.max(weight,.01)*1.15));aoCache.set(cache,value)
   }
   n[q+3]=value>127?value-256:value;
  }
 }
}
