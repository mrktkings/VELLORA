// Shared helpers for the Vellora static site templates.
import { readdirSync, openSync, readSync, closeSync } from 'node:fs';
import path from 'node:path';

/** Escape text for HTML content and attributes. */
export const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
/** ₹1,34,999 — Indian digit grouping. */
export const money = (n) => inr.format(n);

/** Join class names, skipping falsy values. */
export const cx = (...xs) => xs.filter(Boolean).join(' ');

/** Read intrinsic width/height from a WebP file header (VP8, VP8L, VP8X). */
export function webpSize(file) {
  const fd = openSync(file, 'r');
  const b = Buffer.alloc(32);
  readSync(fd, b, 0, 32, 0);
  closeSync(fd);
  const chunk = b.toString('ascii', 12, 16);
  if (chunk === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  if (chunk === 'VP8L') {
    const bits = b.readUInt32LE(21);
    return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (chunk === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  throw new Error(`Unrecognised WebP header in ${file}`);
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Image variant discovery. A ref is a path under src/assets/images without the size suffix:
 *   "products/alano-sofa-set/1"  -> 1-480.webp, 1-720.webp, 1-1280.webp
 *   "hero/coastal-terrace"       -> coastal-terrace-800.webp … -1920.webp
 *   "hero/coastal-terrace@m"     -> coastal-terrace-m720.webp, -m1080.webp (portrait crop)
 */
export function createImages(imagesDir) {
  const cache = new Map();
  function variants(ref) {
    if (cache.has(ref)) return cache.get(ref);
    const [p, flag] = ref.split('@');
    const relDir = path.posix.dirname(p);
    const base = path.posix.basename(p);
    const prefix = flag ? `${base}-${flag}` : `${base}-`;
    const re = new RegExp(`^${escapeRe(prefix)}(\\d+)\\.webp$`);
    let files;
    try {
      files = readdirSync(path.join(imagesDir, relDir));
    } catch {
      throw new Error(`Image folder not found for "${ref}"`);
    }
    const found = files
      .map((f) => {
        const m = f.match(re);
        return m ? { file: `${relDir}/${f}`, w: Number(m[1]) } : null;
      })
      .filter(Boolean)
      .sort((a, b) => a.w - b.w);
    if (!found.length) throw new Error(`No image variants found for "${ref}"`);
    const largest = found[found.length - 1];
    const dims = webpSize(path.join(imagesDir, largest.file));
    const out = { ref, files: found, width: dims.w, height: dims.h, ratio: dims.w / dims.h };
    cache.set(ref, out);
    return out;
  }
  return { variants };
}

/**
 * Render a responsive <img>. `base` is the relative prefix to the site root ("" or "../").
 * Options: alt, sizes, cls, loading ("lazy"|"eager"), priority (adds fetchpriority=high), fallback width.
 */
export function img(base, v, { alt = '', sizes = '100vw', cls = '', loading = 'lazy', priority = false, fallback = 720, attrs = '' } = {}) {
  const srcset = v.files.map((f) => `${base}assets/images/${f.file} ${f.w}w`).join(', ');
  const fb = v.files.find((f) => f.w >= fallback) || v.files[v.files.length - 1];
  return `<img src="${base}assets/images/${fb.file}" srcset="${srcset}" sizes="${sizes}" width="${v.width}" height="${v.height}" alt="${esc(alt)}"${cls ? ` class="${cls}"` : ''} loading="${priority ? 'eager' : loading}" decoding="async"${priority ? ' fetchpriority="high"' : ''}${attrs ? ' ' + attrs : ''}>`;
}

/** Largest-or-nearest file for a target width (used for og:image, lightbox, etc.). */
export function pickFile(v, target = 1280) {
  return (v.files.find((f) => f.w >= target) || v.files[v.files.length - 1]).file;
}

/** srcset string only (for <source> / preload). */
export function srcset(base, v) {
  return v.files.map((f) => `${base}assets/images/${f.file} ${f.w}w`).join(', ');
}

/** Colour names → swatch CSS. Two-tone names ("Beige & White") become split swatches. */
const SWATCH = {
  beige: '#d9c7a7', black: '#222120', blue: '#3a5a7a', brown: '#6b4b33', cream: '#ede3cf', 'dark green': '#34483a',
  'dark grey': '#4b4b4b', green: '#6f8a5a', grey: '#9a9a96', honey: '#c28e4a', 'intra grey': '#8c8f92', 'light brown': '#a07a55',
  'light green': '#a9c27e', 'light grey': '#c9c9c5', 'navy blue': '#26354f', 'off white': '#f2eee6', olive: '#737a4a',
  orange: '#d2773a', purple: '#6b4e7a', red: '#a63a33', 'silk grey': '#b8b6b0', silver: '#c4c6c8', 'sky blue': '#8db8d8',
  tan: '#b98b5e', white: '#fbfaf7', yellow: '#d8ae3a', 'super beige': '#dccaa6', 'dark brown': '#4a3324', 'honey brown': '#a8743c',
};
export function swatchStyle(name) {
  const parts = String(name).toLowerCase().split('&').map((s) => s.trim());
  const cols = parts.map((p) => SWATCH[p] || '#bfb5a6');
  return cols.length > 1
    ? `background:linear-gradient(135deg, ${cols[0]} 0 50%, ${cols[1]} 50% 100%)`
    : `background:${cols[0]}`;
}

/** Simple plural helper. */
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
