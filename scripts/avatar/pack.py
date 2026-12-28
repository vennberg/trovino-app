import json
m=open('motor.js').read().replace('export ','')
m=m.replace("i.src = BASE + n + '.webp';","AVATAR_LOTE(n).then(s => { i.src = s; }, i.onerror);")
L='''const AV_P = {}; const AVATAR_LOTE = n => { const q = /^b?([mf][012])/.exec(n), g = q ? q[1] : 'cabeca-' + (n[1] === 'm' ? 'm' : 'f'); return (AV_P[g] ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lotes/' + g + '.js'; s.onload = ok; s.onerror = () => { delete AV_P[g]; no(new Error('lote')); }; document.head.append(s); })).then(() => 'data:image/webp;base64,' + self.AV_LOTE[g][n]); };\n'''
u=open('ui.js').read().replace("import { monta, W, H } from './motor.js';\n",'')
j='self.PECAS='+json.dumps(json.load(open('pecas.json')),separators=(',',':'))+';\n'
open('index.html','w').write(open('shell.html').read().replace('/*CODE*/',j+L+m+u))
