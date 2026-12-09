# Gera os ícones do PWA a partir de assets/icon-source.png.
# Uso: python3 scripts/generate-icons.py
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "assets" / "icon-source.png"

# Cores do degradê do ícone original (canto superior esquerdo -> inferior direito).
GRADIENT_START = np.array([250, 162, 11])
GRADIENT_END = np.array([234, 124, 0])


def load_tile(src: Image.Image) -> Image.Image:
    """Recorta o quadrado arredondado (sem a margem transparente)."""
    alpha = np.array(src)[..., 3]
    ys, xs = np.where(alpha > 200)
    return src.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def extract_glyph(tile: Image.Image) -> Image.Image:
    """Isola o desenho branco (relógio + ônibus) como camada branca com alpha.
    O laranja tem azul ~0-30 e o branco ~255, então o canal azul vira o alpha."""
    arr = np.array(tile).astype(float)
    inset = int(tile.width * 0.06)  # ignora a borda arredondada
    blue = arr[..., 2]
    alpha = np.clip((blue - 40) / 200, 0, 1)
    mask = np.zeros_like(alpha)
    mask[inset:-inset, inset:-inset] = 1
    out = np.zeros((*alpha.shape, 4), dtype=np.uint8)
    out[..., :3] = 255
    out[..., 3] = (alpha * mask * 255).astype(np.uint8)
    glyph = Image.fromarray(out, "RGBA")
    return glyph.crop(glyph.getbbox())


def gradient(size: int) -> Image.Image:
    """Fundo quadrado com o degradê diagonal do ícone."""
    t = np.add.outer(np.arange(size), np.arange(size)) / (2 * (size - 1))
    rgb = GRADIENT_START + (GRADIENT_END - GRADIENT_START) * t[..., None]
    return Image.fromarray(rgb.astype(np.uint8), "RGB").convert("RGBA")


def full_bleed(glyph: Image.Image, size: int, glyph_ratio: float) -> Image.Image:
    """Ícone sem cantos transparentes: degradê inteiro + desenho centralizado.
    glyph_ratio = fração do lado ocupada pelo maior lado do desenho."""
    canvas = gradient(size)
    scale = size * glyph_ratio / max(glyph.size)
    g = glyph.resize((round(glyph.width * scale), round(glyph.height * scale)), Image.LANCZOS)
    canvas.alpha_composite(g, ((size - g.width) // 2, (size - g.height) // 2))
    return canvas


def main() -> None:
    src = Image.open(SOURCE).convert("RGBA")
    tile = load_tile(src)
    glyph = extract_glyph(tile)

    # Ícone "any": o quadrado arredondado original, com cantos transparentes.
    for size in (192, 512):
        tile.resize((size, size), Image.LANCZOS).save(ROOT / "public" / "icons" / f"icon-{size}.png")

    # Ícone "maskable": o launcher do Android recorta no formato dele;
    # o desenho fica dentro da zona segura (círculo de 80% do lado).
    for size in (192, 512):
        full_bleed(glyph, size, 0.62).save(ROOT / "public" / "icons" / f"maskable-{size}.png")

    # Favicon e ícone da Apple (o iOS arredonda sozinho, então vai sem transparência).
    tile.resize((64, 64), Image.LANCZOS).save(ROOT / "src" / "app" / "icon.png")
    full_bleed(glyph, 180, 0.68).convert("RGB").save(ROOT / "src" / "app" / "apple-icon.png")


if __name__ == "__main__":
    main()
