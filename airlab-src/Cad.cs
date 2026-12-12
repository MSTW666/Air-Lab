using System;
using System.IO;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;
using System.Threading;
using SolidWorks.Interop.sldworks;
class Cad {
 static bool Valid(double[] a){return a!=null&&a.Length>=7&&a[0]>=0&&a[1]>=0&&a[2]>=0;}
 static double[] Color(object value){return value as double[];}
 static RenderMaterial Render(object list){
  var items=list as object[];return items==null||items.Length==0?null:items[0] as RenderMaterial;
 }
 [DllImport("ole32.dll")] static extern int CreateBindCtx(uint r,out IBindCtx b);
 static ISldWorks Attach(int pid){
  IBindCtx ctx; CreateBindCtx(0,out ctx); IRunningObjectTable tab; ctx.GetRunningObjectTable(out tab);
  IEnumMoniker all; tab.EnumRunning(out all); IMoniker[] mon=new IMoniker[1];
  while(all.Next(1,mon,IntPtr.Zero)==0){
   try{string name; mon[0].GetDisplayName(ctx,null,out name);
    if(name.Equals("SolidWorks_PID_"+pid,StringComparison.OrdinalIgnoreCase)){
     object app;tab.GetObject(mon[0],out app);return (ISldWorks)app;
    }
   }catch(COMException){}
  }
  return null;
 }
 public static object Read(string path,string exe,Action<string> progress=null){
  using(var proc=Process.Start(new ProcessStartInfo(exe,"/r /embed"){WorkingDirectory=Path.GetDirectoryName(path),UseShellExecute=false,WindowStyle=ProcessWindowStyle.Hidden,CreateNoWindow=true})){
   ISldWorks sw=null;
   for(int i=0;i<150&&!proc.HasExited;i++){Thread.Sleep(1000);sw=Attach(proc.Id);if(sw!=null)break;}
   if(sw==null||sw.GetProcessID()!=proc.Id||sw.GetDocumentCount()!=0)throw new Exception("无法建立独立会话，请检查 SOLIDWORKS 许可及启动提示。");
   IModelDoc2 doc=null;
   try{
    sw.CommandInProgress=true;
    int err=0,warn=0;
    sw.SetCurrentWorkingDirectory(Path.GetDirectoryName(path));
    doc=sw.OpenDoc6(path,2,67,"",ref err,ref warn);
    if(doc==null)throw new Exception("无法打开总装，错误码 "+err+"。请检查版本与引用。");
    var asm=(IAssemblyDoc)doc;asm.ResolveAllLightWeightComponents(false);
    var instances=new List<object>();var warnings=new List<string>();var geometry=new List<string>();
    var ids=new Dictionary<string,int>(StringComparer.OrdinalIgnoreCase);
    var surfaceCache=new Dictionary<string,SurfaceMesh[]>(StringComparer.OrdinalIgnoreCase);
    var edgeCache=new Dictionary<string,CadEdgeData>(StringComparer.OrdinalIgnoreCase);
    int skipped=0;long total=0;
    foreach(IComponent2 c in (object[])asm.GetComponents(false)){
     string name="未知实例";
     try{
      name=c.Name2;
      if(progress!=null)progress("读取零件外观："+name);
      if(c.IsSuppressed()||c.IsHidden(true)){skipped++;continue;}
      object model=c.GetModelDoc2();
      if(model is IAssemblyDoc)continue;
      var part=model as IPartDoc;
      if(part==null){warnings.Add(name+" · 引用未解析");continue;}
      string conf=c.ReferencedConfiguration;
      string pathKey=c.GetPathName();
      string key=(String.IsNullOrEmpty(pathKey)?name:pathKey)+"|"+conf;
      int idx;
      if(!ids.TryGetValue(key,out idx)){
       var pd=(IModelDoc2)model;
       if(!String.IsNullOrEmpty(conf)&&pd.ConfigurationManager.ActiveConfiguration.Name!=conf&&!pd.ShowConfiguration2(conf)){warnings.Add(name+" · 无法读取配置 "+conf);continue;}
       float[] xyz=(float[])part.GetTessTriangles(true);
       if(xyz==null||xyz.Length==0){warnings.Add(name+" · 无显示网格");continue;}
       byte[] bytes=new byte[xyz.Length*4];Buffer.BlockCopy(xyz,0,bytes,0,bytes.Length);
       idx=geometry.Count;geometry.Add(Convert.ToBase64String(bytes));ids[key]=idx;
      }
      double[] matrix=(double[])c.Transform2.ArrayData;
      total+=geometry[idx].Length/48;
      double[] appearance=null;string material="",database="";
      string appearanceSource="unavailable";
      try{appearance=Color(c.GetMaterialPropertyValues2(1,null));if(Valid(appearance))appearanceSource="component";}catch{}
      RenderMaterial render=null;
      try{render=Render(c.GetRenderMaterials2(1,null));}catch{}
      if(render==null)try{render=Render(((IModelDoc2)model).Extension.GetRenderMaterials2(1,null));}catch{}
      if(render!=null)try{
       int rgb=render.PrimaryColor;
       appearance=new double[]{(rgb&255)/255.0,((rgb>>8)&255)/255.0,((rgb>>16)&255)/255.0,.3,render.Diffuse,render.Specular,render.Glossy,0,0};
       material=render.FileName??"";appearanceSource="render";
      }catch{}
      if(!Valid(appearance))try{appearance=Color(c.GetModelMaterialPropertyValues(conf));if(Valid(appearance))appearanceSource="model";}catch{}
      if(!Valid(appearance))try{appearance=Color(((IModelDoc2)model).MaterialPropertyValues);if(Valid(appearance))appearanceSource="part";}catch{}
      try{string physical=part.GetMaterialPropertyName2(conf,out database)??"";material+=" "+physical;}catch{}
      File.AppendAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"appearance-report.txt"),name+" | "+appearanceSource+" | "+material+" | "+(appearance==null?"null":String.Join(",",appearance))+"\r\n");
      SurfaceMesh[] surfaces=null;
      try{
       string surfaceKey=key+"|"+material+"|"+(appearance==null?"":String.Join(",",appearance));
       if(!surfaceCache.TryGetValue(surfaceKey,out surfaces)){
        surfaces=AppearanceReader.Read(c,(IModelDoc2)model,part,conf,geometry,material);
        surfaceCache[surfaceKey]=surfaces;
       }
       File.AppendAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"appearance-report.txt"),name+" | surface groups="+surfaces.Length+"\r\n");
      }catch(Exception error){warnings.Add(name+" · 面级外观回退："+error.Message);File.AppendAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"appearance-report.txt"),name+" | surface error="+error.ToString()+"\r\n");}
      CadEdgeData cadEdges;
      if(!edgeCache.TryGetValue(key,out cadEdges)){
       try{cadEdges=CadEdges.Read(part,geometry,n=>{if(progress!=null)progress("读取 CAD 边线："+name+" · "+n+" 条");});edgeCache[key]=cadEdges;}
       catch(Exception error){cadEdges=null;warnings.Add(name+" · CAD 边线读取失败："+error.Message);}
      }
      if(cadEdges!=null&&cadEdges.failed>0)warnings.Add(name+" · "+cadEdges.failed+" 条 CAD 边线未能读取");
      instances.Add(new {name,conf,idx,matrix,appearance,material,surfaces,cadEdges});
     }catch(Exception e){warnings.Add(name+" · "+e.Message);}
     if(total>1000000)throw new Exception("总装超过 100 万三角面，请选择简化配置或子装配体。");
    }
    if(instances.Count==0)throw new Exception("未读取到可见零件。请确认所有引用文件可用，必要时使用 Pack and Go 整理引用。");
    return new {type="sw",unique=ids.Count,sourcePath=path,name=Path.GetFileNameWithoutExtension(path),instances,geometry,warnings,skipped,err,warn};
   }finally{
    // A private /embed instance may exit when its last document closes.
    // Cleanup must not discard a successfully extracted payload in that case.
    try{sw.CommandInProgress=false;}catch(COMException){}
    try{if(doc!=null)sw.CloseDoc(doc.GetTitle());}catch(COMException){}
    try{sw.ExitApp();}catch(COMException){}
   }
  }
 }
}
