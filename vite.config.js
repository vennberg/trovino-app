import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';

// Fontes: o app usa as cópias locais em public/fonts (funciona offline, no iPhone sem internet).
// Se um ícone novo entrou em src/ui/icons.jsx e as fontes não foram baixadas de novo
// (node scripts/vendor-fonts.mjs), cai para o Google Fonts e avisa no build.
const fonts = () => ({
  name: 'fonts',
  transformIndexHtml(html) {
    const src = fs.readFileSync(new URL('./src/ui/icons.jsx', import.meta.url), 'utf8');
    const block = src.slice(src.indexOf('ICON_NAMES = {'), src.indexOf('};'));
    const names = [...new Set([...block.matchAll(/: '([a-z0-9_]+)'/g)].map(m => m[1]))].sort();
    let local = '';
    try { local = fs.readFileSync(new URL('./public/fonts/icons.txt', import.meta.url), 'utf8').trim(); } catch {}
    if (local === names.join(',')) return html.replace(/<!--FONTS[^>]*-->/, '<link href="./fonts/fonts.css" rel="stylesheet" />');
    console.warn('\n[trovino] Ícones novos: rode `node scripts/vendor-fonts.mjs` para o app funcionar offline. Usando Google Fonts por enquanto.\n');
    const icons = `https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400..500,0..1,0&icon_names=${names.join(',')}&display=block`;
    return html.replace(/<!--FONTS[^>]*-->/, `<link href="./fonts/fonts.css" rel="stylesheet" /><link href="https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet" /><link href="${icons}" rel="stylesheet" />`);
  }
});

export default defineConfig({
  base: './',
  plugins: [react(), fonts()],
  // O jogo só vai para o app do iPhone: `npm run build:app` gera dist/jogar, que é copiado para Sources/Trovino/web.
  // O site trovino.io (`npm run build`) publica só a página de apresentação e os documentos legais.
  build: { target: 'es2020', chunkSizeWarningLimit: 1400, outDir: 'dist/jogar', emptyOutDir: true },
  server: { host: true, port: 5173 }
});
