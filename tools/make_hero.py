"""
Vellora hero image maker
------------------------
Turns a large landscape photo into the full set of hero / banner files the
site uses: a 16:9 desktop crop and a 2:3 portrait crop for phones.

    content/hero/rooftop-dinner.jpg  ->  src/assets/images/hero/rooftop-dinner-800.webp
                                         ... -1280, -1600, -1920.webp   (desktop, 16:9)
                                         rooftop-dinner-m720.webp, -m1080.webp  (mobile, 2:3)

Use photos at least 1920 px wide. Smaller photos still work but are never
upscaled, so they may look soft on large screens.

Usage
    python tools/make_hero.py [INPUT ...] [--out DIR] [--focus-x 0.5] [--focus-y 0.55] [--force]

    INPUT      image files or folders (default: content/hero)
    --focus-x  where the phone crop is centred horizontally, 0 = left edge, 1 = right edge
    --focus-y  where the desktop crop is centred vertically, 0 = top, 1 = bottom
    --force    rebuild images that are already up to date

Then use the file name (without extension) as `image` in a slide in
src/templates/pages/home.mjs (or in a page banner) and run `npm run build`.

Requires Pillow:  pip install pillow
"""
import argparse
import os
import re
import sys

from PIL import Image, ImageOps

EXTS = {".jpg", ".jpeg", ".png", ".webp"}
DESKTOP = {1920: 66, 1600: 70, 1280: 74, 800: 78}  # width -> WebP quality
MOBILE = {1080: 72, 720: 76}


def crop(im, ratio, fx, fy):
    """Crop `im` to the aspect `ratio` (w/h), centred as close to (fx, fy) as the frame allows."""
    W, H = im.size
    if W / H > ratio:
        w, h = round(H * ratio), H
    else:
        w, h = W, round(W / ratio)
    left = min(max(round(fx * W - w / 2), 0), W - w)
    top = min(max(round(fy * H - h / 2), 0), H - h)
    return im.crop((left, top, left + w, top + h))


def plan(native, targets):
    """Target widths that fit the image, plus its own width when it falls well between steps.
    File names carry the real pixel width, which the site uses for srcset."""
    widths = [w for w in sorted(targets) if w <= native]
    if not widths or (native < max(targets) and native - widths[-1] > 160):
        widths.append(native)
    return sorted(set(widths))


def write_set(im, table, out, stem):
    for w in plan(im.width, table):
        q = table.get(w, 72)
        img = im if im.width == w else im.resize((w, round(w * im.height / im.width)), Image.LANCZOS)
        img.save(os.path.join(out, f"{stem}{w}.webp"), "WEBP", quality=q, method=6)


def collect(inputs):
    files = []
    for item in inputs:
        if os.path.isdir(item):
            for name in sorted(os.listdir(item)):
                if os.path.splitext(name)[1].lower() in EXTS:
                    files.append(os.path.join(item, name))
        elif os.path.isfile(item):
            files.append(item)
        else:
            print(f"Skipping {item}: not found", file=sys.stderr)
    return files


def main():
    ap = argparse.ArgumentParser(description="Create desktop + mobile hero crops as WebP.")
    ap.add_argument("inputs", nargs="*", default=["content/hero"])
    ap.add_argument("--out", default="src/assets/images/hero")
    ap.add_argument("--focus-x", type=float, default=0.5)
    ap.add_argument("--focus-y", type=float, default=0.55)
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()

    files = collect(args.inputs)
    if not files:
        print("No images found. Put photos in content/hero/ (JPG, PNG or WebP) and run again.")
        return
    os.makedirs(args.out, exist_ok=True)

    made = 0
    for src in files:
        name = re.sub(r"[^a-z0-9]+", "-", os.path.splitext(os.path.basename(src))[0].lower()).strip("-")
        own = re.compile(rf"^{re.escape(name)}-m?\d+\.webp$")
        existing = [os.path.join(args.out, f) for f in os.listdir(args.out) if own.match(f)]
        if existing and not args.force and min(map(os.path.getmtime, existing)) >= os.path.getmtime(src):
            print(f"{name}: up to date (use --force to rebuild)")
            continue
        for f in existing:  # clear old sizes so a replaced photo leaves nothing stale behind
            os.remove(f)

        im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
        if im.width < 1280:
            print(f"{name}: only {im.width}px wide, so it will look soft on large screens", file=sys.stderr)

        desktop = crop(im, 16 / 9, 0.5, args.focus_y)
        mobile = crop(im, 2 / 3, args.focus_x, 0.5)
        write_set(desktop, DESKTOP, args.out, f"{name}-")
        write_set(mobile, MOBILE, args.out, f"{name}-m")

        made += 1
        print(f"{name}: desktop {desktop.width}x{desktop.height}, mobile {mobile.width}x{mobile.height}")

    print(f"Done: {made} hero image(s) written to {args.out}")


if __name__ == "__main__":
    main()
