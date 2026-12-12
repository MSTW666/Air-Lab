from pathlib import Path
import base64
p=Path(__file__).parent
def read(f):return (p/f).read_text(encoding='utf8')
s=read('index.html')
for tag,file in [('STYLE','style.css'),('BASE','base.js'),('RULES','rules.js'),('VIEWER','viewer.js'),('PARTS','parts.json')]:
 s=s.replace('/*'+tag+'*/',read(file))
app='\n'.join(read(f) for f in ['app.js','dashboard.js','tools.js','records.js','solidworks.js','shading.js','library.js','share.js','transition.js','orbit.js','main.js'] if (p/f).exists())
s=s.replace('/*APP*/',app).replace('/*CAD*/',base64.b64encode((p/'assembly.gz').read_bytes()).decode())
texture=Path('D:/Software/SolidWorks 2025/SOLIDWORKS/data/Images/textures/plastic/composite/carbon fiber eproxy.jpg')
s=s.replace('/*CARBON_TEXTURE*/',base64.b64encode(texture.read_bytes()).decode() if texture.exists() else '')
out=p.parent/'dist/RM2027_AirLab.html'
out.parent.mkdir(exist_ok=True,parents=True)
out.write_text(s,encoding='utf8')
print(out.name,out.stat().st_size)
