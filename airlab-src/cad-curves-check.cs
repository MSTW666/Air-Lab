using System;
using System.IO;
using System.Reflection;
using System.Diagnostics;
using System.Threading;
using System.Collections.Generic;
using System.Web.Script.Serialization;
using SolidWorks.Interop.sldworks;
class CadCurvesCheck {
 [STAThread] static void Main(string[] args){
  ISldWorks sw=null;
  try{
   var process=Process.Start(new ProcessStartInfo(args[0],"/r /embed"){UseShellExecute=false,WindowStyle=ProcessWindowStyle.Hidden,CreateNoWindow=true});
   var attach=typeof(Cad).GetMethod("Attach",BindingFlags.NonPublic|BindingFlags.Static);
   for(int i=0;i<150&&!process.HasExited;i++){Thread.Sleep(1000);sw=(ISldWorks)attach.Invoke(null,new object[]{process.Id});if(sw!=null)break;}
   if(sw==null||sw.GetProcessID()!=process.Id||sw.GetDocumentCount()!=0)throw new Exception("独立测试会话不可用");
   sw.CommandInProgress=true;var results=new List<object>();
   for(int i=2;i<args.Length;i++){
    int err=0,warn=0;var doc=sw.OpenDoc6(Path.GetFullPath(args[i]),1,67,"",ref err,ref warn);
    if(doc==null)throw new Exception("零件打开失败："+err);
    var part=(IPartDoc)doc;var geometry=new List<string>();var edges=CadEdges.Read(part,geometry,n=>Console.WriteLine(Path.GetFileName(args[i])+" "+n));
    var xyz=(float[])part.GetTessTriangles(true);double[] lo={Double.PositiveInfinity,Double.PositiveInfinity,Double.PositiveInfinity},hi={Double.NegativeInfinity,Double.NegativeInfinity,Double.NegativeInfinity};
    for(int j=0;j<xyz.Length;j++){lo[j%3]=Math.Min(lo[j%3],xyz[j]);hi[j%3]=Math.Max(hi[j%3],xyz[j]);}
    var bytes=Convert.FromBase64String(geometry[edges.idx]);var lines=new float[bytes.Length/4];Buffer.BlockCopy(bytes,0,lines,0,bytes.Length);
    for(int j=0;j<lines.Length;j++)if(lines[j]<lo[j%3]-.0001||lines[j]>hi[j%3]+.0001)throw new Exception("CAD 边线超出实体范围");
    if(edges.count==0||edges.failed!=0)throw new Exception("CAD 边线未完整读取："+edges.count+" / "+edges.failed);
    results.Add(new{name=Path.GetFileName(args[i]),edges=edges.count,failed=edges.failed,segments=lines.Length/6,geometry,bytes=Convert.ToBase64String(ToBytes(xyz)),matrix=new double[]{1,0,0,0,1,0,0,0,1,0,0,0,1},cadEdges=edges});
    Console.WriteLine("PASS "+Path.GetFileName(args[i])+" edges="+edges.count+" segments="+lines.Length/6);
   }
   File.WriteAllText(args[1],new JavaScriptSerializer{MaxJsonLength=Int32.MaxValue}.Serialize(results));
  }catch(Exception e){Console.WriteLine(e);System.Environment.ExitCode=1;}
  finally{if(sw!=null){try{sw.CommandInProgress=false;sw.ExitApp();}catch{}}}
 }
 static byte[] ToBytes(float[] xyz){var b=new byte[xyz.Length*4];Buffer.BlockCopy(xyz,0,b,0,b.Length);return b;}
}
