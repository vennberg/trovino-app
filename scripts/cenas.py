"""Converte os clipes (mp4, primeiro quadro = último) das portas da Jornada em WebP animado.
Uso: python3 scripts/cenas.py <pasta com provar.mp4, cor.mp4...>
A ilustração de origem é a do guia de mesmo nome ou um <id>.png ao lado do clipe.
Gera public/img/cenas/<id>.webp (laço, 12 qps) e <id>-0.webp (primeiro quadro, parado),
e mostra a cor média da borda de cada cena, para o campo bg em src/screens/Home.jsx."""
import subprocess, sys
from multiprocessing import Pool
from pathlib import Path
from PIL import Image

SRC = Path(sys.argv[1])
IMG = Path(__file__).resolve().parent.parent / 'public/img'
OUT = IMG / 'cenas'
BIG = {'provar', 'cor', 'churrasco', 'fermentacao', 'estrutura'}  # porta grande


def wall(im):
    """Cor do fundo: canto superior esquerdo da cena."""
    return im.crop((0, 0, im.width // 12, im.height // 2)).resize((1, 1), Image.BOX).getpixel((0, 0))


def convert(mp4):
    w, h = (720, 540) if mp4.stem in BIG else (560, 420)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', mp4, '-vf', f'fps=12,scale={w}:{h}:flags=lanczos,hqdn3d=3:3:8:8',
                          '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], stdout=subprocess.PIPE, check=True).stdout
    n = w * h * 3
    frames = [Image.frombytes('RGB', (w, h), raw[i:i + n]) for i in range(0, len(raw) - n + 1, n)][:-1]
    art = mp4.with_suffix('.png') if mp4.with_suffix('.png').exists() else IMG / f'guias/{mp4.stem}.webp'
    # o clipe sai um pouco mais escuro que a ilustração original: devolve a cor dela
    gain = [a / b for a, b in zip(wall(Image.open(art).convert('RGB')), wall(frames[0]))]
    lut = [min(255, round(v * g)) for g in gain for v in range(256)]
    frames = [f.point(lut) for f in frames]
    out = OUT / f'{mp4.stem}.webp'
    frames[0].save(out, save_all=True, append_images=frames[1:], duration=83, loop=0, quality=52, method=4)
    frames[0].save(OUT / f'{mp4.stem}-0.webp', quality=78, method=6)
    return f'{mp4.stem}: #%02X%02X%02X  {out.stat().st_size // 1024} KB' % wall(frames[0])


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    with Pool() as p:
        print('\n'.join(p.map(convert, sorted(SRC.glob('*.mp4')))))
