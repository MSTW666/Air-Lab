using System;
using System.IO;
using System.Web.Script.Serialization;
class CadEdgesCheck {
 [STAThread] static void Main(string[] args){
  try{
   var data=Cad.Read(args[0],args[1],s=>Console.WriteLine(s));
   File.WriteAllText(args[2],new JavaScriptSerializer{MaxJsonLength=Int32.MaxValue}.Serialize(data));
   Console.WriteLine("PASS native CAD extraction saved");
  }catch(Exception e){Console.WriteLine(e);Environment.ExitCode=1;}
 }
}
