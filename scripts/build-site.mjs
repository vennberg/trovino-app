// Monta a raiz do site (trovino.io): a página de apresentação em site/ vai para dist/,
// o jogo já foi gerado pelo Vite em dist/jogar/. Os documentos legais ficam também na raiz,
// porque esses endereços estão cadastrados no App Store Connect (trovino.io/privacidade.html etc.).
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.join(root, 'dist');
if (!fs.existsSync(path.join(out, 'jogar', 'index.html'))) throw new Error('Rode o vite build antes (dist/jogar).');

fs.cpSync(path.join(root, 'site'), out, { recursive: true });
for (const f of ['privacidade.html', 'termos.html', 'suporte.html', 'legal.css', 'favicon.svg'])
  fs.copyFileSync(path.join(root, 'public', f), path.join(out, f));
console.log('[trovino] site montado: dist/ (apresentação) + dist/jogar/ (jogo)');
