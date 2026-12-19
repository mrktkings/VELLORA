"""Make every logo file the site uses from one source image.

    python tools/make_logo.py [content/brand/logo-original.webp]

The source is the gold logo on a white (or transparent) background. The white is
turned into transparency with smooth edges, the logo is trimmed, and these are
written to src/assets/img/:

    logo-mark.png         header and footer mark (transparent, 192 px tall)
    logo.png              logo for search engines (transparent, 512 px tall)
    favicon.svg           browser tab icon (gold logo on a dark rounded tile)
    favicon-32.png        fallback tab icon
    apple-touch-icon.png  iPhone home-screen icon (180 px)
    icon-192.png          Android / install icons
    icon-512.png

Then run `npm run build`.
"""
import base64
import io
import statistics
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "content" / "brand" / "logo-original.webp"
OUT = ROOT / "src" / "assets" / "img"
TILE = (31, 26, 21, 255)  # --espresso, the site's dark colour


def extract(path):
    """Return the logo as a single-colour image with an alpha channel."""
    src = Image.open(path).convert("RGBA")
    flat = Image.new("RGBA", src.size, (255, 255, 255, 255))
    flat.alpha_composite(src)
    rgb = flat.convert("RGB")
    pixels = list(rgb.get_flattened_data() if hasattr(rgb, "get_flattened_data") else rgb.getdata())
    # The ink colour: the median of clearly coloured pixels.
    ink = [p for p in pixels if sum(p) < 560]
    if not ink:
        raise SystemExit("Could not find the logo colour: is the background white?")
    colour = tuple(int(statistics.median(ch)) for ch in zip(*ink))
    depth = sum(255 - c for c in colour)
    out = Image.new("RGBA", rgb.size)
    out.putdata([
        (*colour, alpha(max(0.0, min(1.0, (765 - r - g - b) / depth))))
        for r, g, b in pixels
    ])
    return out.crop(out.getbbox()), colour


def alpha(a):
    """0-1 coverage to 0-255, dropping faint specks left by compression."""
    v = round(a * 255)
    return 0 if v < 10 else v


def fit(img, height):
    w = round(img.width * height / img.height)
    return img.resize((w, height), Image.LANCZOS)


def strengthen(img, factor):
    """Thicken thin lines a little for very small icons."""
    r, g, b, a = img.split()
    return Image.merge("RGBA", (r, g, b, a.point(lambda v: min(255, round(v * factor)))))


def tile(mark, size, radius=0, fill=0.74, factor=1.0):
    """The logo centred on a dark square tile."""
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    bg = Image.new("RGBA", (size, size), TILE)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=255)
    canvas.paste(bg, (0, 0), mask)
    m = fit(mark, round(size * fill))
    if factor != 1.0:
        m = strengthen(m, factor)
    canvas.alpha_composite(m, ((size - m.width) // 2, (size - m.height) // 2))
    return canvas


def save(img, name):
    path = OUT / name
    img.save(path, optimize=True)
    print(f"  {name:22} {img.width}x{img.height}  {path.stat().st_size / 1024:.1f} KB")


def main():
    if not SRC.exists():
        raise SystemExit(f"Source logo not found: {SRC}")
    mark, colour = extract(SRC)
    print(f"Logo colour #{colour[0]:02X}{colour[1]:02X}{colour[2]:02X}, trimmed to {mark.width}x{mark.height}")
    save(fit(mark, 192), "logo-mark.png")
    save(fit(mark, 512), "logo.png")
    save(tile(mark, 32, radius=6, fill=0.84, factor=1.5), "favicon-32.png")
    save(tile(mark, 180, fill=0.70), "apple-touch-icon.png")
    save(tile(mark, 192, fill=0.70), "icon-192.png")
    save(tile(mark, 512, fill=0.70), "icon-512.png")

    # SVG favicon: the dark rounded tile with the logo embedded as a PNG.
    icon = tile(mark, 128, radius=24, fill=0.80, factor=1.25)
    buf = io.BytesIO()
    icon.save(buf, "PNG", optimize=True)
    data = base64.b64encode(buf.getvalue()).decode("ascii")
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">'
        f'<image width="128" height="128" href="data:image/png;base64,{data}"/></svg>'
    )
    (OUT / "favicon.svg").write_text(svg, encoding="utf-8")
    print(f"  {'favicon.svg':22} 128x128  {len(svg) / 1024:.1f} KB")


if __name__ == "__main__":
    main()
