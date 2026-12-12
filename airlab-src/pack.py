from pathlib import Path
import numpy as np, json, gzip, struct, sys
import re
p=Path('tmp/airlab')
data=[]
for l in (p/'mesh.tsv').read_text(encoding='utf8').splitlines():
 i,name,t,b=l.split('\t');i=int(i)
 a=np.fromstring(t,sep=','); m=a[:9].reshape(3,3)
 src=np.fromfile(p/f'part{i}.dat',dtype='<f4')
 k=src[:1].view('<i4')[0]
 pos=(src[1:k+1].reshape(-1,3)@m*a[12]+a[9:12])*1000
 norm=src[k+1:].reshape(-1,3)@m
 data.append((i,name,pos,norm))
allpos=np.concatenate([x[2] for x in data])
center=(allpos.min(0)+allpos.max(0))*.5
old=Path('tmp/demo-before-update/parts.json')
previous=json.loads(old.read_text(encoding='utf8')) if old.exists() else []
stem=lambda n:re.sub(r'-\d+$','',n)
stable={stem(x[1]):x[0] for x in previous}
stable['H743V2_AIO45A']=9
next_id=max(stable.values(),default=44)+1
for i,name,_,_ in data:
 if stem(name) not in stable:
  stable[stem(name)]=next_id
  next_id+=1
print('CAD envelope',np.ptp(allpos,axis=0),len(allpos)//3)
stuff=[];V=[];F=[];E=[]
for i,name,pos,norm in data:
 pos=(pos-center)*[-1,-1,1];norm=norm*[-1,-1,1]
 # Geometry retains split normals at hard edges. Only feature edges go to the wireframe.
 v,face=np.unique(np.round(np.c_[pos*200,norm*127]).astype('<i2'),axis=0,return_inverse=True)
 face=face.reshape(-1,3); assert len(v)<65536
 pi,remap=np.unique(v[:,:3],axis=0,return_inverse=True);remap=remap.ravel()
 pts=v[face,:3].astype(float);no=np.cross(pts[:,1]-pts[:,0],pts[:,2]-pts[:,0]);no/=np.maximum(np.linalg.norm(no,axis=1,keepdims=True),.00001)
 edges={}; crease=[]
 for f,nn in zip(face.tolist(),no):
  for u,w in ((f[0],f[1]),(f[1],f[2]),(f[2],f[0])):
   x,y=remap[u],remap[w];key=(min(x,y),max(x,y))
   if key in edges:
    if nn@edges.pop(key)[2]<.87:crease.extend((u,w))
   else:edges[key]=(u,w,nn)
 for u,w,_ in edges.values():crease.extend((u,w))
 offset=sum(len(a) for a in V)
 V.append(v);F.append(face.ravel().astype('<u4')+offset);E.append(np.array(crease,dtype='<u4')+offset)
 stuff.append([stable[stem(name)],name,len(v),face.size,len(crease),*np.round((pos.max(0)+pos.min(0))/2,2).tolist()])
v=np.concatenate(V);f=np.concatenate(F);e=np.concatenate(E)
print(len(v),len(f),len(e))
if '--bake' in sys.argv:
 with (p/'ao.in').open('wb') as out:
  out.write(struct.pack('<ii',len(v),len(f)));out.write((v/[200,200,200,127,127,127]).astype('<f4').tobytes());out.write(f.tobytes())
else:
 ao=np.fromfile(p/'ao.dat',dtype=np.uint8)
 assert len(ao)==len(v)
 raw=bytearray()
 offs=0;fi=0;ei=0
 for _,_,nv,nf,ne,*_ in stuff:
  raw+=v[offs:offs+nv,:3].tobytes()+np.c_[v[offs:offs+nv,3:],ao[offs:offs+nv]].astype('u1').tobytes()
  raw+=(f[fi:fi+nf]-offs).astype('<u2').tobytes()+(e[ei:ei+ne]-offs).astype('<u2').tobytes()
  offs+=nv;fi+=nf;ei+=ne
 Path('airlab-src/parts.json').write_text(json.dumps(stuff,ensure_ascii=False,separators=(',',':')),encoding='utf8')
 Path('airlab-src/assembly.gz').write_bytes(gzip.compress(raw,compresslevel=7,mtime=0))
 Path('airlab-src/demo-info.json').write_text(json.dumps({'instances':len(stuff),'unique':len(set(x[0] for x in stuff)),'size':np.round(np.ptp(allpos,axis=0)[[0,2,1]],2).tolist()},ensure_ascii=False),encoding='utf8')
