// Monta o site trovino.io em dist/: a página de apresentação (site/), os documentos legais
// (endereços cadastrados no App Store Connect: /privacidade.html, /termos.html, /suporte.html)
// só as imagens e fontes do jogo que a página usa e o painel de administração em /admin/ (vite.admin.config.js). O jogo em si não vai para o site:
// por enquanto ele roda só no app do iPhone (`npm run build:app`).
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'vite';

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
fs.mkdirSync(path.join(out, 'img', 'maps'), { recursive: true });
fs.copyFileSync(path.join(pub, 'img', 'maps', 'world.webp'), path.join(out, 'img', 'maps', 'world.webp'));

// confere que todo arquivo local citado na página existe
const missing = [];
for (const page of ['index.html', 'pitch/index.html']) {
  const dir = path.dirname(path.join(out, page));
  const html = fs.readFileSync(path.join(out, page), 'utf8');
  for (const m of html.matchAll(/(?:src|href)="(\.\.?\/[^"#?]+)"/g))
    if (!fs.existsSync(path.join(dir, m[1]))) missing.push(page + ' → ' + m[1]);
}
if (missing.length) throw new Error('Arquivos faltando no site: ' + missing.join(', '));
// painel /admin/ (login com a conta do app; só administradores, pelas regras do Supabase)
await build({ configFile: path.join(root, 'vite.admin.config.js') });
fs.writeFileSync(path.join(out, 'robots.txt'), fs.existsSync(path.join(out, 'robots.txt'))
  ? fs.readFileSync(path.join(out, 'robots.txt'), 'utf8').trimEnd() + '\nDisallow: /admin/\n'
  : 'User-agent: *\nDisallow: /admin/\n');

console.log('[trovino] site montado em dist/ (apresentação + documentos legais + /admin/)');
