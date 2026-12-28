// Monta o site trovino.io em dist/: a página de apresentação (site/), os documentos legais
// (endereços cadastrados no App Store Connect: /privacidade.html, /termos.html, /suporte.html)
// e só as imagens e fontes do jogo que a página usa. O jogo em si não vai para o site:
// por enquanto ele roda só no app do iPhone (`npm run build:app`).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const pub = path.join(root, 'public');
const out = path.join(root, 'dist');

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.cpSync(path.join(root, 'site'), out, { recursive: true });
for (const f of ['privacidade.html', 'termos.html', 'suporte.html', 'legal.css', 'favicon.svg'])
  fs.copyFileSync(path.join(pub, f), path.join(out, f));
fs.cpSync(path.join(pub, 'fonts'), path.join(out, 'fonts'), { recursive: true });
for (const d of ['mascots', 'stamps', 'seals', 'chests'])
  fs.cpSync(path.join(pub, 'img', d), path.join(out, 'img', d), { recursive: true });

// confere que todo arquivo local citado na página existe
const missing = [];
for (const page of ['index.html', 'pitch/index.html']) {
  const dir = path.dirname(path.join(out, page));
  const html = fs.readFileSync(path.join(out, page), 'utf8');
  for (const m of html.matchAll(/(?:src|href)="(\.\.?\/[^"#?]+)"/g))
    if (!fs.existsSync(path.join(dir, m[1]))) missing.push(page + ' → ' + m[1]);
}
if (missing.length) throw new Error('Arquivos faltando no site: ' + missing.join(', '));
// Cada imagem, estilo e script citado nas páginas ganha uma cópia com o conteúdo no nome (site.1a2b3c4d.css).
// Arquivo que muda tem endereço novo, e nem o navegador nem a CDN mostram a versão antiga que guardaram.
const versioned = new Map();
const version = file => {
  if (!versioned.has(file)) {
    const { dir, name, ext } = path.parse(file);
    const hash = createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 8);
    fs.copyFileSync(file, path.join(dir, `${name}.${hash}${ext}`));
    versioned.set(file, hash);
  }
  return versioned.get(file);
};
for (const page of ['index.html', 'pitch/index.html', '404.html']) {
  const file = path.join(out, page);
  const html = fs.readFileSync(file, 'utf8').replace(/((?:src|href|srcset|poster)=")((?:\.\.?)?\/[^"#?]+)\.(css|js|webp|svg|jpg|png)"/g, (all, attr, ref, ext) => {
    const target = ref.startsWith('/') ? path.join(out, ref) : path.join(path.dirname(file), ref);
    return `${attr}${ref}.${version(`${target}.${ext}`)}.${ext}"`;
  });
  fs.writeFileSync(file, html);
}
console.log('[trovino] site montado em dist/ (apresentação + documentos legais)');
