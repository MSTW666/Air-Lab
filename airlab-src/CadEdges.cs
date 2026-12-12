using System;
using System.Collections.Generic;
using SolidWorks.Interop.sldworks;

// Topological body edges, sampled on their underlying trimmed CAD curves.
// Coordinates are part-local meters, like GetTessTriangles; never triangle edges.
class CadEdgeData {
 public int idx,count,failed;
 public double tolerance=0.00002;
}
class CadEdges {
 const double Tolerance=0.00002; // 0.02 mm chord error in part coordinates.
 static double[] Point(Curve curve,double t){
  var p=(double[])curve.Evaluate2(t,0);
  if(p==null||p.Length<3)throw new Exception("CAD 曲线求值失败");
  for(int i=0;i<3;i++)if(Double.IsNaN(p[i])||Double.IsInfinity(p[i]))throw new Exception("CAD 曲线坐标无效");
  return new[]{p[0],p[1],p[2]};
 }
 static double Distance(double[] p,double[] a,double[] b){
  double d=0,t=0;for(int k=0;k<3;k++){double v=b[k]-a[k];d+=v*v;t+=(p[k]-a[k])*v;}
  t=d==0?0:Math.Max(0,Math.Min(1,t/d));double result=0;
  for(int k=0;k<3;k++){double v=p[k]-a[k]-(b[k]-a[k])*t;result+=v*v;}
  return Math.Sqrt(result);
 }
 static void Segment(Curve curve,double u,double v,double[] a,double[] b,List<float> output,int depth){
  double mid=(u+v)/2;var p=Point(curve,mid);
  double deviation=Math.Max(Distance(p,a,b),Math.Max(Distance(Point(curve,(3*u+v)/4),a,b),Distance(Point(curve,(u+3*v)/4),a,b)));
  if(deviation>Tolerance){
   if(depth>=16)throw new Exception("CAD 曲线采样未收敛");
   Segment(curve,u,mid,a,p,output,depth+1);Segment(curve,mid,v,p,b,output,depth+1);return;
  }
  if(output.Count>=6000000)throw new Exception("CAD 边线超过 100 万线段");
  for(int k=0;k<3;k++)output.Add((float)a[k]);for(int k=0;k<3;k++)output.Add((float)b[k]);
 }
 static void Sample(Curve curve,double u,double v,double[] a,double[] b,List<float> output){
  var points=curve.GetTessPts(Tolerance,0.00000001,a,b) as double[];
  if(points==null||points.Length<6||points.Length%3!=0){Segment(curve,u,v,a,b,output,0);return;}
  if(output.Count+points.Length*2>6000000)throw new Exception("CAD 边线超过 100 万线段");
  for(int j=3;j<points.Length;j+=3)for(int k=j-3;k<j+3;k++){
   if(Double.IsNaN(points[k])||Double.IsInfinity(points[k]))throw new Exception("CAD 边线坐标无效");
   output.Add((float)points[k]);
  }
 }
 public static CadEdgeData Read(IPartDoc part,List<string> geometry,Action<int> progress=null){
  var output=new List<float>();int count=0,failed=0;
  var bodies=part.GetBodies2(0,true) as object[];
  if(bodies==null||bodies.Length==0)throw new Exception("零件没有可读取的 CAD 实体，保留网格特征边");
  if(bodies!=null)foreach(IBody2 body in bodies){
   var edges=body.GetEdges() as object[];if(edges==null)continue;
   foreach(IEdge edge in edges){
    if(progress!=null&&(count+failed)%200==0)progress(count+failed);
    int start=output.Count;
    try{
     var curve=(Curve)edge.GetCurve();var data=(double[])edge.GetCurveParams2();
     if(curve==null||data==null||data.Length<8)throw new Exception("无 CAD 曲线参数");
     double u=data[6],v=data[7];
     if(Double.IsNaN(u)||Double.IsInfinity(u)||Double.IsNaN(v)||Double.IsInfinity(v)||u==v)throw new Exception("CAD 参数区间无效");
     var first=new[]{data[0],data[1],data[2]};var last=new[]{data[3],data[4],data[5]};
     if(curve.IsLine()){
      for(int k=0;k<3;k++)output.Add((float)first[k]);for(int k=0;k<3;k++)output.Add((float)last[k]);
     }else if(Distance(first,last,last)>0.00000001){Sample(curve,u,v,first,last,output);}
     else for(int i=0;i<4;i++){
      // Closed periodic edges have identical endpoints. Sample four sub-arcs.
      double a=u+(v-u)*i/4,b=u+(v-u)*(i+1)/4;
      Sample(curve,a,b,Point(curve,a),Point(curve,b),output);
     }
     count++;
    }catch{output.RemoveRange(start,output.Count-start);failed++;}
   }
  }
  float[] values=output.ToArray();byte[] bytes=new byte[values.Length*4];Buffer.BlockCopy(values,0,bytes,0,bytes.Length);
  var result=new CadEdgeData{idx=geometry.Count,count=count,failed=failed};geometry.Add(Convert.ToBase64String(bytes));return result;
 }
}
