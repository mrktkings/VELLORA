"""
Vellora image optimiser
-----------------------
Converts every JPG / PNG / WebP inside INPUT (recursively) into responsive
WebP files inside OUTPUT, mirroring the folder structure:

    INPUT/terrace/look-01.jpg  ->  OUTPUT/terrace/look-01-480.webp
                                   OUTPUT/terrace/look-01-960.webp
                                   OUTPUT/terrace/look-01-1440.webp

Images are never upscaled: a 1000px source gets 480 + 960 (+ its own width).
Already-converted files are skipped unless the source is newer (use --force).

Usage
    python tools/optimize_images.py INPUT OUTPUT [--widths 480,960,1440]
                                    [--quality 80] [--manifest out.json] [--force]

Example (new inspiration photos):
    python tools/optimize_images.py "incoming/pinterest" "src/assets/images/inspiration"

Requires Pillow:  pip install pillow
"""
import argparse
import json
import os
import sys
from concurrent.futures import ProcessPoolExecutor

from PIL import Image, ImageFilter, ImageOps

EXTS = {".jpg", ".jpeg", ".png", ".webp"}


def plan_widths(src_w, requested):
    widths = [w for w in requested if w <= src_w]
    # keep the native size when it is meaningfully larger than the biggest step
    if src_w < max(requested) and (not widths or src_w - widths[-1] > 160):
        widths.append(src_w)
    return sorted(set(widths)) or [src_w]


def convert(job):
    src, out_base, requested, quality, force = job
    try:
        with Image.open(src) as im:
            im = ImageOps.exif_transpose(im)
            if im.mode in ("RGBA", "LA", "P"):
                im = im.convert("RGBA")
                bg = Image.new("RGB", im.size, (255, 255, 255))
                bg.paste(im, mask=im.split()[-1])
                im = bg
            else:
                im = im.convert("RGB")
            w, h = im.size
            widths = plan_widths(w, requested)
            src_mtime = os.path.getmtime(src)
            for tw in widths:
                dest = f"{out_base}-{tw}.webp"
                if not force and os.path.exists(dest) and os.path.getmtime(dest) >= src_mtime:
                    continue
                th = round(h * tw / w)
                frame = im if tw == w else im.resize((tw, th), Image.LANCZOS)
                if tw < w and tw <= 960:
                    frame = frame.filter(ImageFilter.UnsharpMask(radius=0.6, percent=55, threshold=2))
                q = quality if tw <= 960 else max(quality - 3, 60)
                os.makedirs(os.path.dirname(dest), exist_ok=True)
                frame.save(dest, "WEBP", quality=q, method=6)
            return {"ok": True, "w": w, "h": h, "widths": widths}
    except Exception as exc:  # report and keep going
        return {"ok": False, "error": str(exc)}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("input")
    ap.add_argument("output")
    ap.add_argument("--widths", default="480,960,1440")
    ap.add_argument("--quality", type=int, default=80)
    ap.add_argument("--manifest", default=None, help="write a JSON manifest of sizes")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--workers", type=int, default=max(1, (os.cpu_count() or 2) - 1))
    a = ap.parse_args()

    requested = sorted(int(x) for x in a.widths.split(","))
    jobs, keys = [], []
    for dirpath, _, files in os.walk(a.input):
        for f in sorted(files):
            stem, ext = os.path.splitext(f)
            if ext.lower() not in EXTS:
                continue
            rel_dir = os.path.relpath(dirpath, a.input)
            rel = os.path.normpath(os.path.join(rel_dir, stem)).replace("\\", "/")
            if rel.startswith("./"):
                rel = rel[2:]
            jobs.append((os.path.join(dirpath, f), os.path.join(a.output, rel), requested, a.quality, a.force))
            keys.append(rel)

    if not jobs:
        print("No images found in", a.input)
        return 1

    manifest, failed = {}, 0
    with ProcessPoolExecutor(max_workers=a.workers) as ex:
        for key, res in zip(keys, ex.map(convert, jobs, chunksize=2)):
            if res["ok"]:
                manifest[key] = {"w": res["w"], "h": res["h"], "widths": res["widths"]}
            else:
                failed += 1
                print("FAILED", key, res["error"], file=sys.stderr)

    if a.manifest:
        with open(a.manifest, "w", encoding="utf-8") as fh:
            json.dump(manifest, fh, indent=1)
    print(f"Optimised {len(manifest)} image(s) into {a.output}" + (f"  ({failed} failed)" if failed else ""))
    return 0 if not failed else 2


if __name__ == "__main__":
    sys.exit(main())
