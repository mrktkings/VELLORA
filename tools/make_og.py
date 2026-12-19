#!/usr/bin/env python3
"""
Generate brand images for the Vellora site (needs Pillow: `pip install pillow`).

  python tools/make_og.py            # create anything missing or out of date
  python tools/make_og.py --force    # rebuild everything

Creates:
  src/assets/img/favicon.svg, favicon-32.png, apple-touch-icon.png, icon-192.png, icon-512.png, logo.png
  src/assets/img/og-default.jpg                      (1200x630 share image for general pages)
  src/assets/images/og/<product-slug>.jpg            (1200x630 share card per product)
  src/assets/images/og/collection-<slug>.jpg         (1200x630 share card per collection)

Share cards are used by WhatsApp, Facebook, LinkedIn etc. when a page link is shared.
Run it again after adding products, then `npm run build`.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
IMAGES = SRC / "assets" / "images"
IMG = SRC / "assets" / "img"
OG = IMAGES / "og"

IVORY = (246, 241, 233)
LINEN = (237, 229, 216)
ESPRESSO = (31, 26, 21)
UMBER = (94, 83, 72)
BRASS = (154, 118, 70)
BRASS_LIGHT = (201, 163, 107)
W, H = 1200, 630

FONT_DIRS = [
    Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts",
    Path.home() / "AppData/Local/Microsoft/Windows/Fonts",
    Path("/Library/Fonts"),
    Path("/System/Library/Fonts/Supplemental"),
    Path("/usr/share/fonts/truetype/dejavu"),
    Path("/usr/share/fonts/truetype/liberation"),
]
SERIF = ["GARA.TTF", "Garamond.ttf", "EBGaramond-Regular.ttf", "georgia.ttf", "Georgia.ttf", "DejaVuSerif.ttf", "LiberationSerif-Regular.ttf"]
SERIF_ITALIC = ["GARAIT.TTF", "EBGaramond-Italic.ttf", "georgiai.ttf", "Georgia Italic.ttf", "DejaVuSerif-Italic.ttf", "LiberationSerif-Italic.ttf"]
SANS = ["GIL_____.TTF", "GillSans.ttc", "corbel.ttf", "segoeui.ttf", "DejaVuSans.ttf", "LiberationSans-Regular.ttf"]


def font(candidates: list[str], size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for d in FONT_DIRS:
        for name in candidates:
            p = d / name
            if p.exists():
                return ImageFont.truetype(str(p), size)
    print(f"  ! none of {candidates[:2]}… found, using Pillow's default font", file=sys.stderr)
    return ImageFont.load_default(size)


# ---------------------------------------------------------------- monogram
def monogram_layer(height: int, color, stroke_units: float = 1.35) -> Image.Image:
    """Arch framing a V on a threshold line, drawn on a 40x48 grid, supersampled for smooth edges."""
    ss = 8
    scale = height / 48 * ss
    w, h = int(40 * scale) + ss * 2, int(48 * scale) + ss * 2
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    sw = max(1, round(stroke_units * scale))
    p = lambda x, y: (x * scale + ss, y * scale + ss)
    r = 14 * scale
    cx, cy = p(20, 20)
    d.arc([cx - r - sw / 2, cy - r - sw / 2, cx + r + sw / 2, cy + r + sw / 2], 180, 360, fill=color, width=sw)
    d.line([p(6, 20), p(6, 45)], fill=color, width=sw)
    d.line([p(34, 20), p(34, 45)], fill=color, width=sw)
    d.line([p(13, 16.5), p(20, 35), p(27, 16.5)], fill=color, width=sw, joint="curve")
    d.line([p(2, 45.5), p(38, 45.5)], fill=color, width=sw)
    return layer.resize((max(1, w // ss), max(1, h // ss)), Image.LANCZOS)


def paste_layer(base: Image.Image, layer: Image.Image, xy) -> None:
    base.alpha_composite(layer, (int(xy[0]), int(xy[1]))) if base.mode == "RGBA" else base.paste(layer, (int(xy[0]), int(xy[1])), layer)


def tracked(draw: ImageDraw.ImageDraw, xy, text: str, fnt, fill, tracking: float) -> float:
    """Draw letter-spaced text; returns the end x."""
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=fnt, fill=fill)
        x += draw.textlength(ch, font=fnt) + tracking
    return x


def tracked_width(draw, text, fnt, tracking) -> float:
    return sum(draw.textlength(ch, font=fnt) + tracking for ch in text) - tracking


def wrap(draw, text: str, fnt, max_w: int, max_lines: int) -> list[str]:
    words, lines, cur = text.split(), [], ""
    for w_ in words:
        t = f"{cur} {w_}".strip()
        if draw.textlength(t, font=fnt) <= max_w:
            cur = t
        else:
            lines.append(cur)
            cur = w_
    if cur:
        lines.append(cur)
    if len(lines) > max_lines:
        lines = lines[:max_lines]
        while draw.textlength(lines[-1] + "…", font=fnt) > max_w and " " in lines[-1]:
            lines[-1] = lines[-1].rsplit(" ", 1)[0]
        lines[-1] += "…"
    return lines


def cover(im: Image.Image, size: tuple[int, int]) -> Image.Image:
    iw, ih = im.size
    tw, th = size
    s = max(tw / iw, th / ih)
    im = im.resize((round(iw * s), round(ih * s)), Image.LANCZOS)
    l, t = (im.width - tw) // 2, (im.height - th) // 2
    return im.crop((l, t, l + tw, t + th))


def largest(prefix_dir: Path, stem: str) -> Path | None:
    best, bw = None, 0
    if not prefix_dir.exists():
        return None
    for f in prefix_dir.iterdir():
        m = re.fullmatch(re.escape(stem) + r"-(\d+)\.webp", f.name)
        if m and int(m.group(1)) > bw:
            best, bw = f, int(m.group(1))
    return best


def stale(out: Path, *sources: Path, force: bool) -> bool:
    if force or not out.exists():
        return True
    t = out.stat().st_mtime
    return any(s.exists() and s.stat().st_mtime > t for s in sources)


# ---------------------------------------------------------------- cards
FONTS = {}


def fonts():
    if not FONTS:
        FONTS.update(
            title=font(SERIF, 78),
            title_sm=font(SERIF, 64),
            italic=font(SERIF_ITALIC, 44),
            body=font(SANS, 25),
            label=font(SANS, 17),
            wordmark=font(SERIF, 30),
        )
    return FONTS


def card(photo_path: Path, title: str, kicker: str, subtitle: str, out: Path) -> None:
    f = fonts()
    canvas = Image.new("RGB", (W, H), IVORY)
    photo = cover(Image.open(photo_path).convert("RGB"), (H, H))
    canvas.paste(photo, (0, 0))
    d = ImageDraw.Draw(canvas)
    x0, right = H + 64, W - 60
    max_w = right - x0
    # brand line
    mark = monogram_layer(46, ESPRESSO)
    canvas.paste(mark, (x0, 58), mark)
    tracked(d, (x0 + mark.width + 16, 66), "VELLORA", f["wordmark"], ESPRESSO, 7)
    tracked(d, (x0 + mark.width + 18, 101), "LUXURY LIVING", f["label"], UMBER, 4.2)
    # title block, vertically centred in the remaining space
    tf = f["title"] if d.textlength(title, font=f["title"]) <= max_w else f["title_sm"]
    title_lines = wrap(d, title, tf, max_w, 2)
    sub_lines = wrap(d, subtitle, f["body"], max_w, 3) if subtitle else []
    lh_t, lh_k, lh_s = int(tf.size * 1.02), 54, 36
    block = len(title_lines) * lh_t + lh_k + 18 + len(sub_lines) * lh_s
    y = max(170, (H - block) // 2 + 30)
    for line in title_lines:
        d.text((x0 - 2, y), line, font=tf, fill=ESPRESSO)
        y += lh_t
    d.text((x0, y - 4), kicker, font=f["italic"], fill=BRASS)
    y += lh_k + 18
    d.line([(x0, y - 6), (x0 + 56, y - 6)], fill=BRASS, width=2)
    y += 14
    for line in sub_lines:
        d.text((x0, y), line, font=f["body"], fill=UMBER)
        y += lh_s
    tracked(d, (x0, H - 62), "VELLORALUXURYLIVING.COM", f["label"], UMBER, 3)
    out.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out, "JPEG", quality=84, optimize=True, progressive=True)


def default_og(hero: Path, out: Path) -> None:
    f = fonts()
    base = cover(Image.open(hero).convert("RGB"), (W, H)).convert("RGBA")
    shade = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shade)
    for x in range(W):
        a = int(215 * max(0.0, 1 - x / (W * 0.82)) ** 0.9)
        sd.line([(x, 0), (x, H)], fill=(15, 12, 10, a))
    for y in range(H):
        a = int(max(0, 150 * (y / H - 0.4) / 0.6)) if y > H * 0.4 else 0
        sd.line([(0, y), (W, y)], fill=(15, 12, 10, a))
    base = Image.alpha_composite(base, shade)
    d = ImageDraw.Draw(base)
    x0 = 76
    mark = monogram_layer(64, (255, 255, 255))
    base.alpha_composite(mark, (x0, 70))
    tracked(d, (x0 + mark.width + 22, 80), "VELLORA", font(SERIF, 42), (255, 255, 255), 10)
    tracked(d, (x0 + mark.width + 24, 130), "LUXURY LIVING", font(SANS, 19), (239, 231, 218), 5)
    d.text((x0 - 3, 300), "The art of", font=font(SERIF, 92), fill=(255, 255, 255))
    d.text((x0, 392), "open-air living.", font=font(SERIF_ITALIC, 92), fill=BRASS_LIGHT)
    tracked(d, (x0, H - 78), "HAND-WOVEN OUTDOOR FURNITURE  ·  MADE TO MEASURE  ·  INDIA", font(SANS, 17), (239, 231, 218), 3)
    out.parent.mkdir(parents=True, exist_ok=True)
    base.convert("RGB").save(out, "JPEG", quality=84, optimize=True, progressive=True)


# ---------------------------------------------------------------- icons
FAVICON_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#1F1A15"/><g transform="translate(12 8)" fill="none" stroke="#C9A36B" stroke-width="2.6"><path d="M6 45V20a14 14 0 0 1 28 0v25"/><path d="M13 16.5 20 35l7-18.5"/><path d="M2 45.5h36"/></g></svg>
"""


def icon_png(size: int, out: Path, rounded: bool = True) -> None:
    ss = 4
    S = size * ss
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if rounded:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.19), fill=ESPRESSO)
    else:
        d.rectangle([0, 0, S, S], fill=ESPRESSO)
    mark = monogram_layer(int(S * 0.62), BRASS_LIGHT, stroke_units=2.2 if size <= 64 else 1.7)
    im.alpha_composite(mark, ((S - mark.width) // 2, int(S * 0.17)))
    im = im.resize((size, size), Image.LANCZOS)
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out, "PNG", optimize=True)


# ---------------------------------------------------------------- main
def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--force", action="store_true", help="rebuild every image")
    args = ap.parse_args()

    made = 0
    IMG.mkdir(parents=True, exist_ok=True)
    svg = IMG / "favicon.svg"
    if args.force or not svg.exists():
        svg.write_text(FAVICON_SVG, encoding="utf-8")
        made += 1
    for name, size, rounded in [("favicon-32.png", 32, True), ("apple-touch-icon.png", 180, False), ("icon-192.png", 192, True), ("icon-512.png", 512, True), ("logo.png", 512, False)]:
        out = IMG / name
        if args.force or not out.exists():
            icon_png(size, out, rounded)
            made += 1

    hero = largest(IMAGES / "hero", "rooftop-evening")
    og_default = IMG / "og-default.jpg"
    if hero and stale(og_default, hero, force=args.force):
        default_og(hero, og_default)
        made += 1

    products = json.loads((SRC / "data" / "products.json").read_text(encoding="utf-8"))
    categories = json.loads((SRC / "data" / "categories.json").read_text(encoding="utf-8"))
    for p in products:
        slug_dir, stem = p["images"][0]["src"].split("/")
        src = largest(IMAGES / "products" / slug_dir, stem)
        out = OG / f"{p['slug']}.jpg"
        if src and stale(out, src, force=args.force):
            card(src, p["name"], p["type"], p["subtitle"], out)
            made += 1
    for c in categories:
        slug_dir, stem = c["cover"].split("/")
        src = largest(IMAGES / "products" / slug_dir, stem)
        out = OG / f"collection-{c['slug']}.jpg"
        if src and stale(out, src, force=args.force):
            card(src, c["name"], "The collection", c["short"], out)
            made += 1
    print(f"Brand images: {made} created or updated.")


if __name__ == "__main__":
    main()
