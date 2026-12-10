import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

// trovino.io/admin/: painel de cadastro dos vinhos e links de afiliado. Página própria (sem React),
// montada por scripts/build-site.mjs dentro de dist/admin. Usa as fontes e o logo do site (/fonts, /img).
export default defineConfig({
  root: fileURLToPath(new URL('./admin', import.meta.url)),
  base: '/admin/',
  publicDir: false,
  logLevel: 'warn',
  build: { target: 'es2020', outDir: fileURLToPath(new URL('./dist/admin', import.meta.url)), emptyOutDir: true }
});
