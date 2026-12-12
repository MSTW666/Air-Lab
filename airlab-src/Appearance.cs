using System;
using System.IO;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using SolidWorks.Interop.sldworks;
class SurfaceStyle {
 public double[] appearance;
 public string material="";
 public string source="";
 public double metallic=-1;
}
class SurfaceMesh {
 public int idx;
 public double[] appearance;
 public string material;
 public string source;
 public double metallic;
}
class AppearanceReader {
 static bool Valid(double[] a){return a!=null&&a.Length>=7&&a[0]>=0&&a[1]>=0&&a[2]>=0;}
 static long Identity(object o){
  if(o==null)return 0;
  IntPtr p=Marshal.GetIUnknownForObject(o);try{return p.ToInt64();}finally{Marshal.Release(p);}
 }
 static void AddRenders(object raw,Dictionary<long,SurfaceStyle> target){
  var all=raw as object[];if(all==null)return;
  foreach(RenderMaterial r in all)try{
   int rgb=r.PrimaryColor;
   var style=new SurfaceStyle{appearance=new double[]{(rgb&255)/255.0,((rgb>>8)&255)/255.0,((rgb>>16)&255)/255.0,.3,r.Diffuse,r.Specular,r.Glossy,r.Transparency,r.Emission},material=r.FileName??"",source="render entity",metallic=r.MetallicMix};
   var entities=r.GetEntities() as object[];
   if(entities!=null)foreach(var entity in entities){
    target[Identity(entity)]=style;
    var feature=entity as IFeature;
    if(feature!=null)try{
     var faces=feature.GetFaces() as object[];
     if(faces!=null)foreach(var face in faces)target[Identity(face)]=style;
    }catch{}
   }
  }catch{}
 }
 static SurfaceStyle Pick(Dictionary<long,SurfaceStyle> map,object entity){
  SurfaceStyle a;return map.TryGetValue(Identity(entity),out a)?a:null;
 }
 static SurfaceStyle Legacy(object raw,string source,string material){
  var a=raw as double[];return Valid(a)?new SurfaceStyle{appearance=a,source=source,material=material}:null;
 }
 public static SurfaceMesh[] Read(IComponent2 component,IModelDoc2 doc,IPartDoc part,string conf,List<string> geometry,string physical){
  var map=new Dictionary<long,SurfaceStyle>();
  try{AddRenders(doc.Extension.GetRenderMaterials2(1,null),map);}catch{}
  try{AddRenders(component.GetRenderMaterials2(1,null),map);}catch{}
  SurfaceStyle global=Pick(map,component);
  if(global==null)try{global=Legacy(component.GetMaterialPropertyValues2(1,null),"component RGB",physical);}catch{}
  var defaultStyle=Pick(map,doc);
  if(defaultStyle==null)try{defaultStyle=Legacy(doc.MaterialPropertyValues,"part RGB",physical);}catch{}
  if(defaultStyle==null)defaultStyle=new SurfaceStyle{appearance=new double[]{.55,.56,.58,.3,.8,.25,.4,0,0},source="default",material=physical};
  var groups=new Dictionary<string,List<float>>();
  var styles=new Dictionary<string,SurfaceStyle>();
  var bodies=part.GetBodies2(0,true) as object[];
  if(bodies==null)throw new Exception("No visible solid bodies");
  foreach(IBody2 body in bodies){
   SurfaceStyle bodyStyle=Pick(map,body);
   if(bodyStyle==null)try{bodyStyle=Legacy(body.MaterialPropertyValues2,"body RGB",physical);}catch{}
   var faces=body.GetFaces() as object[];
   if(faces==null)continue;
   foreach(IFace2 face in faces){
    var style=global??Pick(map,face);
    if(style==null)try{style=Legacy(face.GetMaterialPropertyValues2(1,null),"face RGB",physical);}catch{}
    style=style??bodyStyle??defaultStyle;
    float[] xyz=face.GetTessTriangles(true) as float[];
    if(xyz==null||xyz.Length==0)continue;
    string key=String.Join(",",style.appearance)+"|"+style.material+"|"+style.metallic;
    if(!groups.ContainsKey(key)){groups[key]=new List<float>();styles[key]=style;}
    groups[key].AddRange(xyz);
   }
  }
  var result=new List<SurfaceMesh>();
  foreach(var entry in groups){
   var floats=entry.Value.ToArray();byte[] bytes=new byte[floats.Length*4];Buffer.BlockCopy(floats,0,bytes,0,bytes.Length);
   var style=styles[entry.Key];int idx=geometry.Count;geometry.Add(Convert.ToBase64String(bytes));
   result.Add(new SurfaceMesh{idx=idx,appearance=style.appearance,material=style.material+" "+physical,source=style.source,metallic=style.metallic});
  }
  if(result.Count==0)throw new Exception("No face tessellation");
  return result.ToArray();
 }
}
