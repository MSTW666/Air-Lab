using System;
using System.IO;
using System.Text;
using System.Linq;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;
using System.Threading;
using SolidWorks.Interop.sldworks;
class Extract {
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
 static string ListD(object a) { return a==null?"":string.Join(",",((double[])a).Select(v=>v.ToString("R"))); }
 [STAThread]
 static void Main() {
  try {Run();}catch(Exception ex){Console.WriteLine(ex.GetType().Name+" "+ex.HResult+" "+ex.Message+" "+ex.StackTrace); System.Environment.ExitCode=1;}
 }
 static void Run(){
  Console.WriteLine("Starting CAD reader");
  string dir=Path.GetFullPath("tmp/airlab"), path=Path.Combine(dir,@"cad\小飞机总装.SLDASM");
  var proc=Process.Start(new ProcessStartInfo(@"D:\Software\SolidWorks 2025\SOLIDWORKS\SLDWORKS.exe","/r /embed"){UseShellExecute=false,WindowStyle=ProcessWindowStyle.Hidden,CreateNoWindow=true});
  int pid=proc.Id; Console.WriteLine("Starting "+pid); ISldWorks sw=null;
  for(int i=0;i<150 && !proc.HasExited;i++){Thread.Sleep(1000);sw=Attach(pid);if(sw!=null)break;}
  if(sw==null || sw.GetProcessID()!=pid || sw.GetDocumentCount()>0) throw new Exception("No isolated session");
  try {
   Console.WriteLine("Private SW "+pid);
   int er=0,w=0;
   var doc=sw.OpenDoc6(path,2,1|2|64,"",ref er,ref w);
   Console.WriteLine("Read-only open "+er+" warnings "+w);
   if(doc==null)return;
   var asm=(IAssemblyDoc)doc;
   asm.ResolveAllLightWeightComponents(false);
   object[] comps=(object[])asm.GetComponents(false);
   Console.WriteLine("Found "+comps.Length);
   var files=new Dictionary<string,int>();
   using(var log=new StreamWriter(Path.Combine(dir,"mesh.tsv"),false,new UTF8Encoding(false))) {
    log.AutoFlush=true;
    foreach(IComponent2 c in comps) {
     try {
      var name=c.Name2;
      if(c.IsHidden(true)||c.IsSuppressed()){Console.WriteLine("hidden "+name);continue;}
      var part=c.GetModelDoc2() as IPartDoc;
      if(part==null){Console.WriteLine("group/unresolved "+name);continue;}
      var trans=(double[])c.Transform2.ArrayData;
      string key=c.GetPathName()+"|"+c.ReferencedConfiguration;
      int file;
      if(!files.TryGetValue(key,out file)){
       var xyz=(float[])part.GetTessTriangles(true);
       var normals=(float[])part.GetTessNorms();
       if(xyz==null){Console.WriteLine("no mesh "+name);continue;}
       file=files.Count; files[key]=file;
       using(var stream=new BinaryWriter(File.Create(Path.Combine(dir,"part"+file+".dat")))){
        stream.Write(xyz.Length);foreach(float f in xyz)stream.Write(f);
        if(normals!=null)foreach(float f in normals)stream.Write(f);
       }
       Console.WriteLine(file+" "+name+" "+(xyz.Length/9));
      }
      log.WriteLine(file+"\t"+name+"\t"+ListD(trans)+"\t"+ListD(c.GetBox(false,false)));
     }catch(Exception e){Console.WriteLine("warning "+e.Message);}
    }
   }
   sw.CloseDoc(doc.GetTitle());
  }finally{if(sw.GetDocumentCount()==0)sw.ExitApp();}
 }
}

