using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Reflection;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Win32;
using System.Runtime.InteropServices;
[assembly: AssemblyTitle("GMASTER AirLab")]
[assembly: AssemblyProduct("GMASTER AirLab")]
[assembly: AssemblyDescription("空中系统设计与检录工作台")]
[assembly: AssemblyVersion("1.3.0.0")]
class Desktop : Form {
 [DllImport("user32.dll")] static extern uint GetDpiForWindow(IntPtr w);
 [DllImport("user32.dll")] static extern IntPtr GetWindowDpiAwarenessContext(IntPtr w);
 [DllImport("user32.dll")] static extern bool AreDpiAwarenessContextsEqual(IntPtr a,IntPtr b);
 static bool dpiTest;
 static bool lookTest;
 static bool shareExport;
 static bool mobilePreview;static int previewWidth=390;
 int dpi=96;
 int Px(int value){return (int)Math.Round(value*dpi/96.0);}
 Font toolbarFont;
 void FitDpi(int value){
  dpi=value>0?value:96;
  var area=Screen.FromHandle(Handle).WorkingArea;
  MinimumSize=mobilePreview?new Size(Px(320),Px(600)):new Size(Math.Min(Px(850),area.Width),Math.Min(Px(610),area.Height));
  zone.Height=Px(44);
  var old=toolbarFont;
  toolbarFont=new Font("Microsoft YaHei UI",dpi*10f/72f,GraphicsUnit.Pixel);
  zone.Font=toolbarFont;
  if(old!=null)old.Dispose();
 }
 protected override void WndProc(ref Message m){
  if(m.Msg==0x02E0 && zone!=null && m.LParam!=IntPtr.Zero){
   var p=m.LParam;
   var bounds=Rectangle.FromLTRB(Marshal.ReadInt32(p),Marshal.ReadInt32(p,4),Marshal.ReadInt32(p,8),Marshal.ReadInt32(p,12));
   FitDpi((int)(m.WParam.ToInt64()&65535));
   if(WindowState==FormWindowState.Normal)Bounds=bounds;
   PerformLayout();Invalidate(true);m.Result=IntPtr.Zero;return;
  }
  base.WndProc(ref m);
 }
 static string dir=AppDomain.CurrentDomain.BaseDirectory, swPath,swDir,webDir;
 static bool audit;
 static string[] args;
 static void Report(string msg){if(audit)File.AppendAllText(Path.Combine(dir,"verify.log"),msg+"\r\n");else MessageBox.Show(msg,"AirLab");}
 [STAThread] static void Main(string[] argv){
  args=argv;lookTest=argv.Length==1&&argv[0]=="--verify-look";dpiTest=argv.Length==1&&argv[0]=="--verify-dpi";shareExport=argv.Length==2&&argv[0]=="--export-share";audit=shareExport||lookTest||dpiTest||(argv.Length==2&&argv[0]=="--verify");
  mobilePreview=argv.Length==2&&argv[0]=="--mobile-preview";if(mobilePreview){int width;if(Int32.TryParse(argv[1],out width))previewWidth=Math.Max(320,Math.Min(900,width));}
#if MOBILE_PREVIEW
  mobilePreview=true;
#endif
  try{
   string cls=(string)Registry.GetValue(@"HKEY_CLASSES_ROOT\SldWorks.Application\CLSID","","");
   string raw=(string)Registry.GetValue(@"HKEY_CLASSES_ROOT\CLSID\"+cls+@"\LocalServer32","","");
   swPath=raw.Substring(0,raw.IndexOf(".exe",StringComparison.OrdinalIgnoreCase)+4).Trim().Trim('"');
   swDir=Path.GetDirectoryName(swPath);
   webDir=Path.Combine(Path.GetDirectoryName(swDir),"eDrawings");
   if(!File.Exists(Path.Combine(webDir,"WebView2Loader.dll")))throw new Exception("请安装 SOLIDWORKS 对应的 eDrawings 和 Edge WebView2 运行时。");
   System.Environment.SetEnvironmentVariable("PATH",webDir+";"+System.Environment.GetEnvironmentVariable("PATH"));
   AppDomain.CurrentDomain.AssemblyResolve+=(o,e)=>{
    string n=new AssemblyName(e.Name).Name;
    if(n=="SolidWorks.Interop.sldworks")return Assembly.LoadFrom(Path.Combine(swDir,@"api\redist\SolidWorks.Interop.sldworks.dll"));
    if(n=="Microsoft.Web.WebView2.Core"||n=="Microsoft.Web.WebView2.WinForms")return Assembly.LoadFrom(Path.Combine(webDir,n+".dll"));
    return null;
   };
   Application.EnableVisualStyles();Application.Run(new Desktop());
  }catch(Exception e){Report(e.ToString());}
 }
 WebView2 view; Label zone; bool working;string page;
 public Desktop(){
  AutoScaleMode=AutoScaleMode.None;
  Text="GMASTER AirLab";Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);BackColor=Color.FromArgb(11,16,24);
  if(audit){ShowInTaskbar=false;Opacity=0;}
  zone=new Label{Text="  SOLIDWORKS    /    拖放总装 .SLDASM 或整个装配文件夹到此处     ·     点击选择总装",Dock=DockStyle.Top,Height=44,TextAlign=ContentAlignment.MiddleCenter,ForeColor=Color.FromArgb(121,229,242),BackColor=Color.FromArgb(19,45,55),AllowDrop=true,Cursor=Cursors.Hand,Font=new Font("Microsoft YaHei UI",10)};
  zone.DragEnter+=(o,e)=>{if(!working&&e.Data.GetDataPresent(DataFormats.FileDrop))e.Effect=DragDropEffects.Copy;};
  zone.DragDrop+=(o,e)=>Begin(((string[])e.Data.GetData(DataFormats.FileDrop))[0]);zone.Click+=(o,e)=>Pick(false);
  view=new WebView2{Dock=DockStyle.Fill};Controls.Add(view);Controls.Add(zone);zone.Enabled=false;
  Load+=(o,e)=>{
   FitDpi((int)GetDpiForWindow(Handle));
   var area=Screen.FromHandle(Handle).WorkingArea;
   if(mobilePreview)ClientSize=new Size(Px(previewWidth),Math.Min(area.Height-Px(40),Px(844)));
   else Size=new Size(Math.Min(area.Width,Px(1480)),Math.Min(area.Height,Px(960)));
   Location=new Point(area.Left+(area.Width-Width)/2,area.Top+(area.Height-Height)/2);
  };
  FormClosing+=(o,e)=>{if(working&&!audit){e.Cancel=true;zone.Text="请等待只读导入结束后关闭。";}};
  Shown+=async(o,e)=>{
   try{
    string store=Path.Combine(System.Environment.GetFolderPath(System.Environment.SpecialFolder.LocalApplicationData),"GmasterAirLab",lookTest||shareExport?"Library":dpiTest?"DpiCheck":audit?"Verification":"Library");
    var env=await CoreWebView2Environment.CreateAsync(null,store,null);
    await view.EnsureCoreWebView2Async(env);
    var core=view.CoreWebView2;
    page=new Uri(Path.Combine(dir,"RM2027_AirLab.html")).AbsoluteUri;
    core.NavigationStarting+=(s,n)=>{if(!n.Uri.Equals(page,StringComparison.OrdinalIgnoreCase))n.Cancel=true;};
    core.NewWindowRequested+=(s,n)=>n.Handled=true;
    core.WebMessageReceived+=(s,m)=>{
     if(!String.Equals(page,m.Source,StringComparison.OrdinalIgnoreCase))return;
     string msg=m.TryGetWebMessageAsString();
     if(msg.StartsWith("share:",StringComparison.Ordinal)){ExportShare(msg.Substring(6));return;}
     if(msg.StartsWith("shareError:",StringComparison.Ordinal)){Report(msg);if(shareExport)Close();return;}
     if(msg=="ready"){zone.Enabled=true;if(shareExport){core.ExecuteScriptAsync("buildSharePayload().then(r=>chrome.webview.postMessage('share:'+JSON.stringify(r))).catch(e=>chrome.webview.postMessage('shareError:'+e.message))");}else if(mobilePreview){}else if(args.Length==1&&args[0]=="--show-demo"){view.CoreWebView2.ExecuteScriptAsync("choose('demo').then(()=>switchTab('overview'))");}else if(lookTest)CheckLook();else if(dpiTest)CheckDpi();else if(args.Length>0){
      if(args[0]=="--refresh-appearance"){
       view.CoreWebView2.ExecuteScriptAsync("window.refreshAppearance=true;replacementId=activeId==='demo'?null:activeId").ContinueWith(t=>BeginInvoke((Action)(()=>Begin(args.Last()))));
      }else Begin(args.Last());
     }}
     if(msg=="open")Pick(false);if(msg=="folder")Pick(true);
     if(msg.StartsWith("reload:",StringComparison.Ordinal))Begin(msg.Substring(7));
     if(msg=="drop"){var f=m.AdditionalObjects.OfType<CoreWebView2File>().FirstOrDefault();if(f!=null)Begin(f.Path);}
     if(msg.StartsWith("result:"))Finish(msg.Substring(7));
    };
    core.Navigate(page);
   }catch(Exception ex){Report(ex.ToString());Close();}
  };
 }
 void ExportShare(string json){
  try{
   var info=new JavaScriptSerializer{MaxJsonLength=Int32.MaxValue}.Deserialize<Dictionary<string,object>>(json);
   string payload=(string)info["payload"];Convert.FromBase64String(payload);
   string source=File.ReadAllText(Path.Combine(dir,"RM2027_AirLab.html"));
   const string marker="<script id=\"airlab-bundle\" type=\"application/octet-stream\"></script>";
   if(source.IndexOf(marker,StringComparison.Ordinal)<0)throw new Exception("网页文件版本不匹配，请使用配套的新版 HTML。");
   string destination;
   if(shareExport)destination=Path.GetFullPath(args[1]);
   else using(var dialog=new SaveFileDialog{Filter="离线分享版 (*.html)|*.html",FileName="GMASTER AirLab - "+info["count"]+" 个版本.html",OverwritePrompt=true}){
    if(dialog.ShowDialog(this)!=DialogResult.OK)return;destination=dialog.FileName;
   }
   if(Path.GetFullPath(destination).Equals(Path.GetFullPath(Path.Combine(dir,"RM2027_AirLab.html")),StringComparison.OrdinalIgnoreCase))throw new Exception("请另存分享版，保留桌面程序的原网页文件。");
   source=source.Replace(marker,"<script id=\"airlab-bundle\" type=\"application/octet-stream\">"+payload+"</script>");
   File.WriteAllText(destination,source,new System.Text.UTF8Encoding(false));
   if(shareExport){Report("Share generated: "+info["count"]+" versions | "+destination);Close();}
   else MessageBox.Show(this,"分享版已生成，包含 "+info["count"]+" 个版本。\r\n把此 HTML 发给对方，用新版 Edge 或 Chrome 直接打开即可，无需安装 SW。\r\n\r\n"+destination,"GMASTER AirLab");
  }catch(Exception error){Report("分享版生成失败："+error.Message);if(shareExport)Close();}
 }
 async void CheckLook(){
  try{
   await System.Threading.Tasks.Task.Delay(1300);
   Report("Look "+await view.CoreWebView2.ExecuteScriptAsync("JSON.stringify({id:activeId,model:document.querySelector('.modelName')?.textContent,engine:document.querySelector('#stage').dataset.ready})"));
   using(var s=File.Create(Path.Combine(dir,"look-preview.png")))await view.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,s);
  }catch(Exception ex){Report(ex.Message);}finally{Close();}
 }
 async void CheckDpi(){
  try{
   int i=0;
   foreach(var monitor in Screen.AllScreens.OrderByDescending(s=>s.Primary)){
    var area=monitor.WorkingArea;
    Location=new Point(area.Left+15,area.Top+15);
    await System.Threading.Tasks.Task.Delay(400);
    Size=new Size(Math.Min(area.Width-30,Px(1480)),Math.Min(area.Height-30,Px(960)));
    await System.Threading.Tasks.Task.Delay(1600);
    string data=await view.CoreWebView2.ExecuteScriptAsync("(()=>{const c=document.querySelector('#model'),r=c.getBoundingClientRect();return {dpr:devicePixelRatio,css:[innerWidth,innerHeight],canvas:[r.width,r.height],pixels:[c.width,c.height],engine:document.querySelector('#stage').dataset.ready}})()");
    Report("DPI="+GetDpiForWindow(Handle)+" PMv2="+AreDpiAwarenessContextsEqual(GetWindowDpiAwarenessContext(Handle),new IntPtr(-4))+" toolbar="+zone.Height+" view="+view.ClientSize+" "+data);
    using(var s=File.Create(Path.Combine(dir,"dpi-"+i+".png")))await view.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,s);
    i++;
   }
  }catch(Exception ex){Report(ex.Message);}finally{Close();}
 }
 void Pick(bool folder){
  if(working)return;
  if(folder){using(var f=new FolderBrowserDialog()){f.ShowNewFolderButton=false;if(f.ShowDialog()==DialogResult.OK)Begin(f.SelectedPath);}}
  else using(var f=new OpenFileDialog()){f.Filter="SOLIDWORKS 总装 (*.SLDASM)|*.sldasm";if(f.ShowDialog()==DialogResult.OK)Begin(f.FileName);}
 }
 static IEnumerable<string> Assemblies(string root){
  var stack=new Stack<string>();stack.Push(root);
  while(stack.Count>0){
   string d=stack.Pop();
   foreach(string f in Directory.GetFiles(d,"*.sldasm"))if(!Path.GetFileName(f).StartsWith("~")&&Path.GetExtension(f).Equals(".sldasm",StringComparison.OrdinalIgnoreCase))yield return f;
   foreach(string sub in Directory.GetDirectories(d))if((File.GetAttributes(sub)&FileAttributes.ReparsePoint)==0)stack.Push(sub);
  }
 }
 string Resolve(string path){
  path=Path.GetFullPath(path);
  if(File.Exists(path)&&path.EndsWith(".sldasm",StringComparison.OrdinalIgnoreCase))return path;
  if(!Directory.Exists(path))throw new Exception("请选择 .SLDASM 总装或其装配文件夹。");
  string[] list=Assemblies(path).OrderByDescending(x=>Path.GetFileName(x).Contains("总装")).ThenBy(x=>x.Count(c=>c=='\\')).ThenByDescending(x=>new FileInfo(x).Length).ToArray();
  if(list.Length==0)throw new Exception("文件夹内未发现 .SLDASM。");
  if(list.Length==1||audit)return list[0];
  using(var f=new Form{Text="发现多个装配体，请选择要导入的顶层总装",Font=zone.Font,Width=Px(680),Height=Px(360),StartPosition=FormStartPosition.CenterParent}){
   var l=new ListBox{Dock=DockStyle.Fill,Font=zone.Font,HorizontalScrollbar=true};foreach(var file in list)l.Items.Add(file.Substring(path.Length).TrimStart('\\'));l.SelectedIndex=0;
   var b=new Button{Text="导入所选总装",Dock=DockStyle.Bottom,Height=Px(40),DialogResult=DialogResult.OK};f.Controls.Add(l);f.Controls.Add(b);f.AcceptButton=b;
   return f.ShowDialog(this)==DialogResult.OK?list[l.SelectedIndex]:null;
  }
 }
 async void Finish(string text){
  working=false;zone.Text="  "+text+"    ·    拖入下一个总装或文件夹，或点击选择";
  if(view.CoreWebView2!=null)view.CoreWebView2.PostWebMessageAsJson("{\"type\":\"swBusy\",\"value\":false}");
  if(text.StartsWith("导入失败",StringComparison.Ordinal)&&view.CoreWebView2!=null)view.CoreWebView2.PostWebMessageAsJson("{\"type\":\"swError\"}");
  if(audit){
   try{
    await System.Threading.Tasks.Task.Delay(1450);
    var core=view.CoreWebView2;
    Report(text+" | "+await core.ExecuteScriptAsync("JSON.stringify([document.querySelector('#versions').length, document.querySelector('[data-mode=explode]').classList.contains('active'),document.querySelector('#stage').dataset.ready])"));
    using(var stream=File.Create(Path.Combine(dir,"assembly-preview.png")))await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,stream);
    Report(await core.ExecuteScriptAsync("document.querySelector('#details')?.click(); document.querySelector('#modalContent').innerText.slice(0,360)"));
   }catch(Exception error){Report(error.Message);}Close();
  }
 }
 void Begin(string input){
  if(working||!zone.Enabled)return;
  try{
   string path=Resolve(input);if(path==null)return;
   working=true;zone.Text="正在启动独立的 SOLIDWORKS 会话并读取 "+Path.GetFileName(path)+"    ·    请稍候";
   view.CoreWebView2.PostWebMessageAsJson("{\"type\":\"swBusy\",\"value\":true}");
   Thread t=new Thread(()=>{
    try{
     string json=new JavaScriptSerializer{MaxJsonLength=Int32.MaxValue}.Serialize(Cad.Read(path,swPath,msg=>{
      if(!IsDisposed)BeginInvoke((Action)(()=>zone.Text=msg));
     }));
     BeginInvoke((Action)(()=>{try{view.CoreWebView2.PostWebMessageAsJson(json);}catch(Exception e){Finish(e.Message);}}));
    }catch(Exception e){string error=e.Message;BeginInvoke((Action)(()=>Finish("导入失败 · "+error)));}
   });t.SetApartmentState(ApartmentState.STA);t.Start();
  }catch(Exception ex){Finish("导入失败 · "+ex.Message);}
 }
}
