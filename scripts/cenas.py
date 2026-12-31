"""Converte as ilustrações paradas da Jornada em WebP e acerta as cores dos cartões.
Uso: python3 scripts/cenas.py <pasta com aprender-1.png ... caderno-5.png>
Gera public/img/cenas/<porta>-<jogo>.webp e grava em src/screens/Home.jsx (SETS) a cor do fundo de cada cena."""
import re, sys
from pathlib import Path
from PIL import Image

SRC = Path(sys.argv[1])
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public/img/cenas'
SIZE = {'aprender': (1200, 900), 'adega': (800, 600), 'rotulo': (800, 600), 'caderno': (400, 300)}


def mean(im, box):
    w, h = im.size
    return im.crop([round(v * n) for v, n in zip(box, (w, h, w, h))]).resize((1, 1), Image.BOX).getpixel((0, 0))


def wall(im, porta):
    """Cor do fundo na faixa em que a cena se funde com o cartão: no alto e, na porta grande, também à esquerda;
    no Caderno, que é uma linha, à direita."""
    if porta == 'caderno':
        return mean(im, (.9, .1, 1, .9))
    top = mean(im, (0, 0, 1, .1))
    return tuple((a + b) // 2 for a, b in zip(top, mean(im, (0, .1, .1, .9)))) if porta == 'aprender' else top


def clean(im):
    """Clareia por igual até o fundo ficar no tom pastel do app."""
    r, v, b = mean(im, (0, 0, 1, .1))
    g = min(1.08, max(1, 214 / (.3 * r + .59 * v + .11 * b)))
    return im.point(lambda c: min(255, round(c * g)))


OUT.mkdir(parents=True, exist_ok=True)
rows, total = [], 0
for k in range(1, 6):
    cores = []
    for porta, size in SIZE.items():
        im = Image.open(SRC / f'{porta}-{k}.png').convert('RGB')
        if porta == 'caderno':  # miniatura: fecha o quadro no mascote
            im = im.crop([round(v * n) for v, n in zip((.07, .09, .93, .95), im.size * 2)])
        im = clean(im.resize(size, Image.LANCZOS))
        out = OUT / f'{porta}-{k}.webp'
        im.save(out, quality=80, method=6)
        total += out.stat().st_size
        cores.append(f"{porta}: '{'#%02X%02X%02X' % wall(im, porta)}'")
    rows.append('  { ' + ', '.join(cores) + ' }')
home = ROOT / 'src/screens/Home.jsx'
home.write_text(re.sub(r'const SETS = \[.*?\n\];', lambda _: 'const SETS = [\n' + ',\n'.join(rows) + '\n];', home.read_text(), flags=re.S))
print('\n'.join(rows), f'\n{total // 1024} KB no total')
