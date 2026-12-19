#!/usr/bin/env node
// Vellora Luxury Living — static site build. Zero dependencies: `node build.mjs`.
// Reads src/data/*.json + src/templates, writes a ready-to-host site into dist/.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync, statSync, copyFileSync, utimesSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

import { createImages, money } from './src/templates/lib.mjs';
import { layout } from './src/templates/layout.mjs';
import { render as homePage } from './src/templates/pages/home.mjs';
import { shopPage } from './src/templates/pages/shop.mjs';
import { productPage } from './src/templates/pages/product.mjs';
import { inspirationPage } from './src/templates/pages/inspiration.mjs';
import { bespokePage } from './src/templates/pages/bespoke.mjs';
import { aboutPage } from './src/templates/pages/about.mjs';
import { contactPage } from './src/templates/pages/contact.mjs';
import { notFoundPage } from './src/templates/pages/notfound.mjs';
import { adminPage } from './src/templates/pages/admin.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');
const IMAGES = path.join(SRC, 'assets', 'images');
const t0 = Date.now();

const readJson = (f) => JSON.parse(readFileSync(path.join(SRC, 'data', f), 'utf8'));
const site = readJson('site.json');
const categories = readJson('categories.json');
const products = readJson('products.json');
const inspiration = readJson('inspiration.json');

/* ------------------------------------------------------------ validation */
const problems = [];
const catBySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));
const productBySlug = {};
for (const p of products) {
  if (productBySlug[p.slug]) problems.push(`Duplicate product slug "${p.slug}"`);
  productBySlug[p.slug] = p;
  if (!catBySlug[p.category]) problems.push(`Product "${p.slug}" has unknown category "${p.category}"`);
  if (!p.images?.length) problems.push(`Product "${p.slug}" has no images`);
  for (const k of ['name', 'type', 'subtitle', 'description']) if (!p[k]) problems.push(`Product "${p.slug}" is missing "${k}"`);
  if (typeof p.price !== 'number') problems.push(`Product "${p.slug}" needs a numeric price`);
}
for (const it of inspiration.items) {
  if (it.product && !productBySlug[it.product]) problems.push(`Inspiration image "${it.image}" links to unknown product "${it.product}"`);
}

/* -------------------------------------------------------------- supabase */
// Optional copy of every form enquiry in Supabase (README › Saving enquiries in Supabase).
// The key ends up in the public website code, so only a publishable (or legacy anon) key is allowed.
function supabaseKeyProblem(key) {
  if (/^sb_secret_/i.test(key)) return 'Supabase: that is a SECRET key. Use the publishable key instead: this key is published in the website code, and a secret key would give anyone full access to your database.';
  if (key.startsWith('eyJ')) {
    let role = '';
    try {
      role = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString('utf8')).role;
    } catch {
      return 'Supabase: the key could not be read. Copy the publishable key from Project Settings → API Keys.';
    }
    return role === 'anon' ? '' : `Supabase: that key has the "${role}" role. Use the publishable (or anon) key instead: this key is published in the website code.`;
  }
  return /^sb_publishable_[A-Za-z0-9_-]+$/.test(key) ? '' : 'Supabase: the key should start with "sb_publishable_". Copy it from Project Settings → API Keys.';
}
const sbConf = site.supabase || {};
const sbUrl = String(process.env.SUPABASE_URL || sbConf.url || '').trim().replace(/\/+$/, '');
const sbKey = String(process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || sbConf.publishableKey || '').trim();
let supabase = null;
if (sbUrl || sbKey) {
  const keyProblem = sbKey && supabaseKeyProblem(sbKey);
  if (!sbUrl || !sbKey) problems.push('Supabase: set both "url" and "publishableKey" in site.json → supabase, or leave both empty');
  else if (!/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(sbUrl) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(sbUrl)) problems.push(`Supabase: "${sbUrl}" is not a project URL. It should look like https://<project-ref>.supabase.co`);
  else if (keyProblem) problems.push(keyProblem);
  else supabase = { url: sbUrl, key: sbKey };
}

if (problems.length) {
  console.error('\nBuild stopped — please fix:\n  • ' + problems.join('\n  • ') + '\n');
  process.exit(1);
}

const countByCategory = Object.fromEntries(categories.map((c) => [c.slug, products.filter((p) => p.category === c.slug).length]));
const images = createImages(IMAGES);

// Check that every referenced image exists up front, so errors are friendly.
try {
  for (const p of products) for (const im of p.images) images.variants(`products/${im.src}`);
  for (const c of categories) images.variants(`products/${c.cover}`);
  for (const it of inspiration.items) images.variants(it.image);
} catch (e) {
  console.error(`\nBuild stopped — ${e.message}. Run the image optimiser first (see README).\n`);
  process.exit(1);
}

/* ------------------------------------------- extra inspiration images */
// Any optimised image under src/assets/images/inspiration/<space>/ that is not already listed
// in inspiration.json is added to the lookbook automatically.
function findExtras() {
  const dir = path.join(IMAGES, 'inspiration');
  if (!existsSync(dir)) return [];
  const listed = new Set(inspiration.items.map((i) => i.image));
  const spaces = new Set(inspiration.spaces.map((s) => s.slug));
  const groups = new Map();
  (function walk(d) {
    for (const f of readdirSync(d)) {
      const full = path.join(d, f);
      if (statSync(full).isDirectory()) walk(full);
      else {
        const m = f.match(/^(.*)-(\d+)\.webp$/);
        if (!m) continue;
        const rel = path.relative(IMAGES, path.join(d, m[1])).split(path.sep).join('/');
        groups.set(rel, true);
      }
    }
  })(dir);
  return [...groups.keys()]
    .filter((ref) => !listed.has(ref))
    .sort()
    .map((ref) => {
      const parts = ref.split('/');
      const space = parts.length > 2 && spaces.has(parts[1]) ? parts[1] : '';
      const words = parts[parts.length - 1].replace(/[-_]+/g, ' ').replace(/\s*\d+$/, '').trim();
      const alt = words ? words[0].toUpperCase() + words.slice(1) : 'Outdoor living inspiration';
      return { image: ref, space, alt };
    });
}
const inspirationExtras = findExtras();

/* -------------------------------------------------------------- context */
const ogDir = path.join(IMAGES, 'og');
const og = (name) => (existsSync(path.join(ogDir, `${name}.jpg`)) ? `assets/images/og/${name}.jpg` : undefined);

const cssFile = path.join(SRC, 'assets', 'css', 'styles.css');
const jsFile = path.join(SRC, 'assets', 'js', 'main.js');

const catalog = {
  site: {
    name: site.name,
    url: site.url,
    whatsapp: site.contact.whatsapp,
    email: site.contact.email,
    showPrices: site.showPrices,
    ...(supabase ? { supabase } : {}),
  },
  categories: Object.fromEntries(categories.map((c) => [c.slug, c.name])),
  products: products.map((p) => {
    const v = images.variants(`products/${p.images[0].src}`);
    return {
      s: p.slug,
      n: p.name,
      t: p.type,
      c: p.category,
      p: p.price,
      i: v.files[0].file,
      f: p.featured ? 1 : 0,
      k: [p.name, p.type, p.subtitle, catBySlug[p.category].name, p.materialLabel, p.colour || '', ...p.finishes, ...p.spaces]
        .join(' ')
        .toLowerCase(),
    };
  }),
};
const catalogJs = `/* Generated by build.mjs — do not edit. */\nwindow.VELLORA=${JSON.stringify(catalog)};\n`;
const version = createHash('sha1')
  .update(readFileSync(cssFile))
  .update(readFileSync(jsFile))
  .update(catalogJs)
  .digest('hex')
  .slice(0, 10);

const baseCtx = {
  site,
  supabase,
  categories,
  products,
  inspiration,
  inspirationExtras,
  catBySlug,
  productBySlug,
  countByCategory,
  images,
  og,
  version,
  year: new Date().getFullYear(),
};

/* --------------------------------------------------------------- output */
// Clear generated pages (keep dist/assets so the image copy stays incremental).
if (existsSync(DIST)) {
  for (const f of readdirSync(DIST)) {
    if (f !== 'assets') rmSync(path.join(DIST, f), { recursive: true, force: true });
  }
}
mkdirSync(DIST, { recursive: true });

const pages = [];
function emit(renderFn, { base = '', nav = '' } = {}, ...args) {
  const ctx = { ...baseCtx, base, nav };
  const page = renderFn(ctx, ...args);
  const html = layout(ctx, page);
  const out = path.join(DIST, page.path);
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, html);
  if (!page.noindex) pages.push(page.path);
}

emit(homePage, { nav: 'home' });
emit(shopPage, { nav: 'shop' }, null);
for (const c of categories) emit(shopPage, { base: '../', nav: 'shop' }, c);
for (const p of products) emit(productPage, { base: '../', nav: 'shop' }, p);
emit(inspirationPage, { nav: 'inspiration' });
emit(bespokePage, { nav: 'bespoke' });
emit(aboutPage, { nav: 'about' });
emit(contactPage, { nav: 'contact' });
emit(notFoundPage, { base: '/', nav: '' });

// Admin inbox at /admin (README › Admin page). Built only when Supabase is set up.
// A standalone page: not in the sitemap, and every data call is checked in Supabase.
if (supabase) {
  const adminVersion = createHash('sha1').update(readFileSync(path.join(SRC, 'assets', 'js', 'admin.js'))).digest('hex').slice(0, 10);
  const admin = adminPage(baseCtx, { version: adminVersion });
  writeFileSync(path.join(DIST, admin.path), admin.html);
}

/* --------------------------------------------------------------- assets */
let copied = 0;
let kept = 0;
function syncDir(from, to) {
  mkdirSync(to, { recursive: true });
  const seen = new Set();
  for (const f of readdirSync(from)) {
    seen.add(f);
    const a = path.join(from, f);
    const b = path.join(to, f);
    const sa = statSync(a);
    if (sa.isDirectory()) {
      syncDir(a, b);
      continue;
    }
    if (existsSync(b)) {
      const sb = statSync(b);
      if (sb.size === sa.size && Math.abs(sb.mtimeMs - sa.mtimeMs) < 2000) {
        kept++;
        continue;
      }
    }
    copyFileSync(a, b);
    utimesSync(b, sa.atime, sa.mtime);
    copied++;
  }
  // Remove files that no longer exist in src.
  for (const f of readdirSync(to)) if (!seen.has(f)) rmSync(path.join(to, f), { recursive: true, force: true });
}
syncDir(path.join(SRC, 'assets'), path.join(DIST, 'assets'));
writeFileSync(path.join(DIST, 'assets', 'js', 'catalog.js'), catalogJs);

/* ------------------------------------------------------ site metadata */
const today = new Date().toISOString().slice(0, 10);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages
  .map((p) => {
    const loc = p === 'index.html' ? `${site.url}/` : `${site.url}/${p}`;
    const priority = p === 'index.html' ? '1.0' : p.startsWith('products/') ? '0.7' : '0.8';
    return `  <url><loc>${loc}</loc><lastmod>${today}</lastmod><priority>${priority}</priority></url>`;
  })
  .join('\n')}
</urlset>
`;
writeFileSync(path.join(DIST, 'sitemap.xml'), sitemap);
writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
writeFileSync(
  path.join(DIST, 'site.webmanifest'),
  JSON.stringify(
    {
      name: site.name,
      short_name: site.shortName,
      description: site.description,
      start_url: '/',
      display: 'browser',
      background_color: '#F6F1E9',
      theme_color: '#F6F1E9',
      icons: [
        { src: '/assets/img/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/assets/img/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
    },
    null,
    2,
  ),
);
// Cache headers for Netlify / Cloudflare Pages (ignored by other hosts).
writeFileSync(
  path.join(DIST, '_headers'),
  `/assets/css/*\n  Cache-Control: public, max-age=31536000, immutable\n/assets/js/*\n  Cache-Control: public, max-age=31536000, immutable\n/assets/images/*\n  Cache-Control: public, max-age=2592000\n/assets/img/*\n  Cache-Control: public, max-age=2592000\n${supabase ? adminHeaders(supabase.url) : ''}`,
);

function adminHeaders(sbOrigin) {
  const rules = [
    'X-Robots-Tag: noindex, nofollow',
    'Cache-Control: no-store',
    'X-Frame-Options: DENY',
    'Referrer-Policy: no-referrer',
    `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src ${sbOrigin}; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`,
  ].map((r) => `  ${r}\n`).join('');
  return `/admin\n${rules}/admin.html\n${rules}`;
}

const ms = Date.now() - t0;
console.log(
  `Built ${pages.length + 1} pages (${products.length} products, ${categories.length} collections, ${inspiration.items.length + inspirationExtras.length} inspiration images${
    inspirationExtras.length ? `, ${inspirationExtras.length} added automatically` : ''
  }) in ${ms} ms. Assets: ${copied} copied, ${kept} unchanged. Price range ${money(Math.min(...products.map((p) => p.price)))}–${money(Math.max(...products.map((p) => p.price)))}.`,
);
console.log(
  supabase
    ? `Enquiries: saved to Supabase (${new URL(supabase.url).host}) as well as sent by WhatsApp or email. Check the set-up with: npm run check:supabase`
    : 'Enquiries: sent by WhatsApp or email only (Supabase is not configured).',
);
