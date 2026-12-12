using System;
using System.IO;
using System.Threading.Tasks;
class Bake{
 const int S=1120,T=88;
 static void Main(){
  int n,k;float[] v;int[] f;
  using(var r=new BinaryReader(File.OpenRead("tmp/airlab/ao.in"))){
   n=r.ReadInt32();k=r.ReadInt32();v=new float[n*6];f=new int[k];
   Buffer.BlockCopy(r.ReadBytes(n*24),0,v,0,n*24);Buffer.BlockCopy(r.ReadBytes(k*4),0,f,0,k*4);
  }
  double[] sum=new double[n], weight=new double[n];
  Parallel.For(0,T,new ParallelOptions{MaxDegreeOfParallelism=5},t=>{
   double a=t*2.399963, b=Math.Asin(2*(t+.5)/T-1);float co=(float)Math.Cos(a),si=(float)Math.Sin(a),cb=(float)Math.Cos(b),sb=(float)Math.Sin(b);
   float[] x=new float[n],y=new float[n],z=new float[n],d=new float[n],buf=new float[S*S];
   for(int j=0;j<n;j++){
    int i=j*6;float h=v[i]*si+v[i+2]*co;
    x[j]=(v[i]*co-v[i+2]*si)*4.8f+S/2;y[j]=(v[i+1]*cb-h*sb)*4.8f+S/2;z[j]=v[i+1]*sb+h*cb+150;
    d[j]=Math.Max(0,v[i+4]*sb+(v[i+3]*si+v[i+5]*co)*cb);
   }
   for(int i=0;i<k;i+=3){
    int p=f[i],q=f[i+1],r=f[i+2];float ax=x[p],ay=y[p],az=z[p],bx=x[q]-ax,by=y[q]-ay,bz=z[q]-az,cx=x[r]-ax,cy=y[r]-ay,cz=z[r]-az;
    float det=bx*cy-cx*by;if(det<.0001f)continue;float inv=1/det;
    int minx=(int)Math.Min(ax,Math.Min(x[q],x[r])),maxx=(int)Math.Max(ax,Math.Max(x[q],x[r]));
    int miny=(int)Math.Min(ay,Math.Min(y[q],y[r])),maxy=(int)Math.Max(ay,Math.Max(y[q],y[r]));
    for(int yy=miny;yy<=maxy;yy++)for(int xx=minx;xx<=maxx;xx++){
     float u=((xx-ax)*cy-(yy-ay)*cx)*inv,w=((yy-ay)*bx-(xx-ax)*by)*inv;
     if(u<0||w<0||u+w>1)continue;
     int at=yy*S+xx;buf[at]=Math.Max(buf[at],az+bz*u+cz*w);
    }
   }
   lock(sum){
    for(int j=0;j<n;j++)if(d[j]>0){
     int ix=(int)Math.Round(x[j]),iy=(int)Math.Round(y[j]);float depth=buf[iy*S+ix]-z[j];
     weight[j]+=d[j];sum[j]+=d[j]*(depth<.26/Math.Max(.2,d[j])?1:Math.Min(0.36,depth*.004));
    }
   }
  });
  byte[] ao=new byte[n];for(int j=0;j<n;j++)ao[j]=(byte)Math.Round(255*sum[j]/Math.Max(1,weight[j]));
  File.WriteAllBytes("tmp/airlab/ao.dat",ao);
 }
}
