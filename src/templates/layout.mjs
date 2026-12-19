// Full-page HTML shell: <head> metadata, header, footer, dialogs and scripts.
import { esc } from './lib.mjs';
import { announcement, header, footer, dialogs } from './partials.mjs';

const FONTS =
  'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400;1,500&family=Jost:wght@300;400;500;600&display=swap';

/**
 * page: {
 *   path        output path relative to the site root, e.g. "products/alano-sofa-set.html"
 *   title       full <title>
 *   description meta description
 *   body        main HTML
 *   ogImage     path relative to the site root (e.g. "assets/img/og-default.jpg")
 *   ogType      "website" | "product" | "article"
 *   jsonld      array of schema.org objects
 *   overlay     transparent header over a hero
 *   preload     array of { srcset, sizes, media }
 *   bodyClass   extra body class
 *   noindex     add robots noindex
 * }
 */
export function layout(ctx, page) {
  const { site } = ctx;
  const b = ctx.base;
  const canonical = page.path === 'index.html' ? `${site.url}/` : `${site.url}/${page.path}`;
  const og = `${site.url}/${page.ogImage || 'assets/img/og-default.jpg'}`;
  const jsonld = (page.jsonld || [])
    .map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`)
    .join('\n  ');
  const preload = (page.preload || [])
    .map(
      (p) =>
        `<link rel="preload" as="image" imagesrcset="${p.srcset}" imagesizes="${p.sizes}"${p.media ? ` media="${p.media}"` : ''} fetchpriority="high">`,
    )
    .join('\n  ');

  return `<!DOCTYPE html>
<html lang="en-IN" class="no-js">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(page.title)}</title>
  <meta name="description" content="${esc(page.description)}">
  ${page.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${canonical}">`}
  <meta name="theme-color" content="#F6F1E9">
  <meta name="format-detection" content="telephone=no">
  <meta property="og:site_name" content="${esc(site.name)}">
  <meta property="og:type" content="${page.ogType || 'website'}">
  <meta property="og:title" content="${esc(page.ogTitle || page.title)}">
  <meta property="og:description" content="${esc(page.description)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${og}">
  <meta property="og:locale" content="${site.locale}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="${b}assets/img/favicon.svg" type="image/svg+xml">
  <link rel="icon" href="${b}assets/img/favicon-32.png" sizes="32x32" type="image/png">
  <link rel="apple-touch-icon" href="${b}assets/img/apple-touch-icon.png">
  <link rel="manifest" href="${b}site.webmanifest">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="${FONTS}">
  ${preload}
  <link rel="stylesheet" href="${b}assets/css/styles.css?v=${ctx.version}">
  <script>document.documentElement.className='js';</script>
  <script src="${b}assets/js/catalog.js?v=${ctx.version}" defer></script>
  <script src="${b}assets/js/main.js?v=${ctx.version}" defer></script>
  ${jsonld}
</head>
<body class="page-${page.name}${page.bodyClass ? ' ' + page.bodyClass : ''}" data-base="${b}">
  <a class="skip-link" href="#main">Skip to content</a>
  ${announcement(ctx)}
  ${header(ctx, { overlay: page.overlay })}
  <main id="main" tabindex="-1">
${page.body}
  </main>
  ${footer(ctx)}
  ${dialogs(ctx)}
</body>
</html>
`;
}
