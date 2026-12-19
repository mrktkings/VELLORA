import { esc, img, pickFile } from '../lib.mjs';
import { icon } from '../icons.mjs';
import { url } from '../partials.mjs';
import { pageHeader, consultBand, breadcrumbLd, organizationLd } from '../components.mjs';

export function inspirationPage(ctx) {
  const b = ctx.base;
  const spaces = ctx.inspiration.spaces;
  const spaceName = Object.fromEntries(spaces.map((s) => [s.slug, s.name]));
  const items = [...ctx.inspiration.items, ...ctx.inspirationExtras];

  const filters = [`<button class="chip" type="button" aria-pressed="true" data-inspo-filter="all">All spaces <span class="chip__count">${items.length}</span></button>`]
    .concat(
      spaces
        .map((s) => [s, items.filter((it) => it.space === s.slug).length])
        .filter(([, n]) => n > 0)
        .map(([s, n]) => `<button class="chip" type="button" aria-pressed="false" data-inspo-filter="${s.slug}">${esc(s.name)} <span class="chip__count">${n}</span></button>`),
    )
    .join('');

  const tiles = items
    .map((it, i) => {
      const v = ctx.images.variants(it.image);
      const p = it.product ? ctx.productBySlug[it.product] : null;
      const full = `${b}assets/images/${pickFile(v, 1600)}`;
      const linkAttrs = p ? ` data-link="${url.product(b, p.slug)}" data-link-label="${esc(`${p.name} ${p.type}`)}"` : '';
      return `<li class="masonry__item reveal" style="--d:${i % 3}" data-space="${esc(it.space || '')}">
        <figure class="masonry__figure">
          <button class="masonry__open" type="button" data-lightbox-index="${i}" data-full="${full}" data-caption="${esc(it.alt)}"${linkAttrs} aria-label="View larger: ${esc(it.alt)}">
            ${img(b, v, { alt: it.alt, sizes: '(min-width: 1200px) 30vw, (min-width: 640px) 46vw, 100vw', loading: i < 3 ? 'eager' : 'lazy', fallback: 720 })}
            <span class="masonry__zoom" aria-hidden="true">${icon('expand', { size: 18 })}</span>
          </button>
          <figcaption class="masonry__caption">
            ${it.space && spaceName[it.space] ? `<span class="masonry__space">${esc(spaceName[it.space])}</span>` : ''}
            ${p ? `<a class="masonry__link" href="${url.product(b, p.slug)}">${esc(p.name)} ${esc(p.type)} ${icon('arrowUpRight', { size: 14 })}</a>` : it.caption ? `<span>${esc(it.caption)}</span>` : ''}
          </figcaption>
        </figure>
      </li>`;
    })
    .join('\n');

  const body = `${pageHeader(ctx, {
    crumbs: [{ label: 'Home', href: url.home(b) }, { label: 'Inspiration' }],
    eyebrow: 'Inspiration',
    title: 'Spaces to <em>live outdoors</em>',
    text: 'Tap any image to find the piece.',
    cls: 'page-header--inspo',
  })}
<section class="inspo" aria-label="Lookbook" data-inspo>
  <div class="container">
    <div class="inspo__filters" role="group" aria-label="Filter by space">${filters}</div>
    <p class="visually-hidden" aria-live="polite" data-inspo-status></p>
    <ul class="masonry" data-lightbox-group data-masonry>
${tiles}
    </ul>
  </div>
</section>
${consultBand(ctx, { title: 'Seen something you <em>love</em>?', text: 'Send us the image. We’ll help you recreate it.', image: 'poolside', id: 'inspo-cta' })}`;

  return {
    name: 'inspiration',
    path: 'inspiration.html',
    title: `Outdoor Living Inspiration — Terraces, Gardens & Poolsides | ${ctx.site.name}`,
    description: 'Ideas for terraces, gardens, poolsides and balconies: a lookbook of hand-woven outdoor furniture by Vellora Luxury Living, with links to every piece pictured.',
    jsonld: [organizationLd(ctx), breadcrumbLd(ctx, [{ label: 'Home', path: 'index.html' }, { label: 'Inspiration', path: 'inspiration.html' }])],
    body,
  };
}
