// Baixa as fontes (Outfit, Caveat e os ícones Material Symbols só com os glifos usados) para public/fonts,
// para o app funcionar sem internet. Rode de novo sempre que um ícone novo entrar em src/ui/icons.jsx:
//   node scripts/vendor-fonts.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const out = path.join(root, 'public/fonts');
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';

export const iconNames = () => {
  const src = fs.readFileSync(path.join(root, 'src/ui/icons.jsx'), 'utf8');
  const block = src.slice(src.indexOf('ICON_NAMES = {'), src.indexOf('};'));
  return [...new Set([...block.matchAll(/: '([a-z0-9_]+)'/g)].map(m => m[1]))].sort();
};

const SHEETS = () => [
  'https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Outfit:wght@400;500;600;700;800&display=swap',
  `https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400..500,0..1,0&icon_names=${iconNames().join(',')}&display=block`
];

async function main() {
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  let css = '/* gerado por scripts/vendor-fonts.mjs — não editar à mão */\n';
  let n = 0;
  for (const url of SHEETS()) {
    const r = await fetch(url, { headers: { 'User-Agent': UA } });
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    let text = await r.text();
    const files = [...new Set([...text.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]))];
    for (const f of files) {
      const name = `f${++n}.woff2`; // o Google entrega woff2 para Safari
      const b = await fetch(f, { headers: { 'User-Agent': UA } });
      if (!b.ok) throw new Error(`${b.status} ${f}`);
      fs.writeFileSync(path.join(out, name), Buffer.from(await b.arrayBuffer()));
      text = text.split(f).join(`./${name}`);
    }
    css += text + '\n';
  }
  fs.writeFileSync(path.join(out, 'fonts.css'), css);
  fs.writeFileSync(path.join(out, 'icons.txt'), iconNames().join(',') + '\n');
  console.log(`fontes salvas em public/fonts (${n} arquivos)`);
}
if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e); process.exit(1); });
