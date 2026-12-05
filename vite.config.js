import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';

// Carrega a Material Symbols só com os glifos usados (lista em src/ui/icons.jsx).
const iconFont = () => ({
  name: 'icon-font',
  transformIndexHtml(html) {
    const src = fs.readFileSync(new URL('./src/ui/icons.jsx', import.meta.url), 'utf8');
    const block = src.slice(src.indexOf('ICON_NAMES = {'), src.indexOf('};'));
    const names = [...new Set([...block.matchAll(/: '([a-z0-9_]+)'/g)].map(m => m[1]))].sort();
    const url = `https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400..500,0..1,0&icon_names=${names.join(',')}&display=block`;
    return html.replace('<!--ICON_FONT-->', `<link href="${url}" rel="stylesheet" />`);
  }
});

export default defineConfig({
  base: './',
  plugins: [react(), iconFont()],
  build: { target: 'es2020', chunkSizeWarningLimit: 1400 },
  server: { host: true, port: 5173 }
});
