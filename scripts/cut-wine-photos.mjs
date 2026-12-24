// Fotos das cartas de vinho: recorta a garrafa (fundo liso fora) e grava em public/img/wines/<slug>.webp.
// Uso: node scripts/cut-wine-photos.mjs <pasta-com-fotos>
// Cada foto se chama <slug do vinho no game.json>.<jpg|png|webp>. Use foto de produto: garrafa inteira, em pé, fundo branco/liso.
// Gera também src/data/wine-photos.json (lista dos slugs com foto), que o app usa para mostrar a foto na carta.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { cutoutPixels } from '../src/game/cutout.js';

const dir = process.argv[2];
if (!dir) { console.error('uso: node scripts/cut-wine-photos.mjs <pasta>'); process.exit(1); }
const game = JSON.parse(fs.readFileSync('src/data/game.json', 'utf8'));
const slugs = new Set(game.wines.map(w => w.slug));
const OUT = 'public/img/wines';
fs.mkdirSync(OUT, { recursive: true });
const ok = [], bad = [];
for (const f of fs.readdirSync(dir).sort()) {
  const slug = f.replace(/\.(jpe?g|png|webp|avif)$/i, '');
  if (slug === f) continue;
  if (!slugs.has(slug)) { bad.push(`${f}: nome não bate com nenhum vinho do game.json`); continue; }
  const meta = await sharp(path.join(dir, f)).metadata();
  const s = Math.min(1, 900 / meta.height);
  const { data, info } = await sharp(path.join(dir, f)).ensureAlpha().resize(Math.round(meta.width * s), Math.round(meta.height * s)).raw().toBuffer({ resolveWithObject: true });
  const d = new Uint8ClampedArray(data.buffer, data.byteOffset, data.length);
  const box = cutoutPixels(d, info.width, info.height);
  if (!box) { bad.push(`${f}: fundo não é liso (foto com cenário?)`); continue; }
  if (!box.bottle) { bad.push(`${f}: não parece uma garrafa inteira em pé (proporção ${(box.w / box.h).toFixed(2)})`); continue; }
  await sharp(Buffer.from(d.buffer, d.byteOffset, d.length), { raw: { width: info.width, height: info.height, channels: 4 } })
    .extract({ left: box.x, top: box.y, width: box.w, height: box.h })
    .resize({ height: 480 })
    .webp({ quality: 86, alphaQuality: 90 })
    .toFile(path.join(OUT, slug + '.webp'));
  ok.push(slug);
}
const all = fs.readdirSync(OUT).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)).filter(s => slugs.has(s)).sort();
fs.writeFileSync('src/data/wine-photos.json', JSON.stringify(all) + '\n');
console.log(`recortadas agora: ${ok.length}; total com foto: ${all.length} de ${slugs.size}`);
if (bad.length) console.log('problemas:\n- ' + bad.join('\n- '));
const missing = [...slugs].filter(s => !all.includes(s));
if (missing.length) console.log('sem foto ainda:\n- ' + missing.join('\n- '));
