from pathlib import Path
import re,base64,mimetypes
tools=Path(__file__).resolve().parent
root=tools.parent
out=root/'preview'/'Cepa-Cards-3D.html'
out.parent.mkdir(exist_ok=True)
s=(root/'index.html').read_text().replace('<form id="card-waitlist"', '<form data-preview-only id="card-waitlist"')
s=re.sub(r'<link rel="stylesheet" href="(.*?)">',lambda m:'<style>\n'+(root/m[1]).read_text()+'\n</style>',s)
s=s.replace('</head>','<style>\n'+(tools/'editor.css').read_text()+'\n</style>\n</head>')
parts=re.findall(r'<script src="(.*?)"></script>',s)
s=re.sub(r'<script src="(.*?)"></script>\s*','',s)
js="""const pilotTemplate='<!doctype html>\\n'+document.documentElement.outerHTML;
const pilotState=JSON.parse(document.getElementById('card-art').textContent);
if(pilotState.language)document.documentElement.dataset.initialLanguage=pilotState.language;
for(const slider of document.querySelectorAll('#flow-tuner input')){
  const value=pilotState.flow?.[slider.id];
  if(Number.isFinite(value))slider.defaultValue=String(value);
}
"""
for part in parts:
 snippet=(root/part).read_text()
 if part=='cards.js':snippet=snippet.replace('  resize();choose(0);','  resize();choose(0);\n'+(tools/'editor.js').read_text())
 js+='\n;\n'+snippet+'\n'
s=s.replace('    <!-- Standalone card editor -->\n',(tools/'editor.html').read_text())
s=s.replace('</body>','<script type="application/json" id="card-art">{"kind":"physical"}</script>\n<script>\n'+js+'</script>\n</body>')
def embed(m):
 p=root/m[0]
 return 'data:'+mimetypes.guess_type(str(p))[0]+';base64,'+base64.b64encode(p.read_bytes()).decode()
s=re.sub(r'assets/[\w./-]+\.(?:svg|png|ttf)',embed,s)
out.write_text(s)
print(out, out.stat().st_size,len(re.findall('assets/',s)))
