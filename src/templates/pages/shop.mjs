import { esc, img, cx } from '../lib.mjs';
import { icon } from '../icons.mjs';
import { url, productCard, GROUP_ORDER } from '../partials.mjs';
import { pageHeader, breadcrumbLd, organizationLd } from '../components.mjs';

export const MATERIALS = {
  rope: 'All-weather rope',
  rattan: 'PE rattan',
  teak: 'Teak & rope',
  steel: 'Powder-coated steel',
  canopy: 'Frame & canopy',
};
export const SEATS = [
  ['1-2', '1–2 seats', (n) => n >= 1 && n <= 2],
  ['3-4', '3–4 seats', (n) => n >= 3 && n <= 4],
  ['5-6', '5–6 seats', (n) => n >= 5 && n <= 6],
  ['7-plus', '7 or more', (n) => n >= 7],
];
export const PRICES = [
  ['under-25k', 'Under ₹25,000', (n) => n < 25000],
  ['25k-50k', '₹25,000 – ₹50,000', (n) => n >= 25000 && n < 50000],
  ['50k-1l', '₹50,000 – ₹1,00,000', (n) => n >= 50000 && n < 100000],
  ['over-1l', 'Over ₹1,00,000', (n) => n >= 100000],
];
const SPACES = [
  ['terrace', 'Terrace'],
  ['garden', 'Garden'],
  ['poolside', 'Poolside'],
  ['balcony', 'Balcony'],
];

function option(name, value, label, count) {
  return `<label class="check">
          <input type="checkbox" name="${name}" value="${value}">
          <span class="check__box" aria-hidden="true">${icon('check', { size: 14, stroke: 2 })}</span>
          <span class="check__label">${esc(label)}</span>
          <span class="check__count" data-count>${count}</span>
        </label>`;
}

function group(name, legend, options) {
  if (options.length < 2) return '';
  return `<fieldset class="filters__group" data-group="${name}">
      <legend class="filters__legend">${legend}</legend>
      <div class="filters__options">${options.join('')}</div>
    </fieldset>`;
}

function filterForm(ctx, items, isAll) {
  const count = (fn) => items.filter(fn).length;
  const groups = [];
  if (isAll) {
    const cats = GROUP_ORDER.flatMap((g) => ctx.categories.filter((c) => c.group === g));
    groups.push(group('category', 'Category', cats.map((c) => option('category', c.slug, c.name, count((p) => p.category === c.slug)))));
  }
  groups.push(group('space', 'Space', SPACES.filter(([s]) => count((p) => p.spaces.includes(s))).map(([s, l]) => option('space', s, l, count((p) => p.spaces.includes(s))))));
  groups.push(group('material', 'Material', Object.entries(MATERIALS).filter(([m]) => count((p) => p.material === m)).map(([m, l]) => option('material', m, l, count((p) => p.material === m)))));
  if (items.some((p) => p.seats)) {
    groups.push(group('seats', 'Seating', SEATS.filter(([, , fn]) => count((p) => p.seats && fn(p.seats))).map(([v, l, fn]) => option('seats', v, l, count((p) => p.seats && fn(p.seats))))));
  }
  if (ctx.site.showPrices) {
    groups.push(group('price', 'Price', PRICES.filter(([, , fn]) => count((p) => fn(p.price))).map(([v, l, fn]) => option('price', v, l, count((p) => fn(p.price))))));
  }
  return `<form class="filters" data-filters aria-label="Filter pieces">
    ${groups.filter(Boolean).join('\n    ')}
    <button class="filters__clear link-underline" type="reset" data-filters-clear>Clear all filters</button>
  </form>`;
}

function chips(ctx, current) {
  const b = ctx.base;
  const cats = GROUP_ORDER.flatMap((g) => ctx.categories.filter((c) => c.group === g));
  const all = `<li><a class="chip${current ? '' : ' is-current'}" href="${url.shop(b)}"${current ? '' : ' aria-current="page"'}>All pieces</a></li>`;
  return `<nav class="cat-chips" aria-label="Collections">
    <ul class="cat-chips__list">${all}${cats
      .map(
        (c) =>
          `<li><a class="chip${current === c.slug ? ' is-current' : ''}" href="${url.category(b, c.slug)}"${current === c.slug ? ' aria-current="page"' : ''}>${esc(c.name)}</a></li>`,
      )
      .join('')}</ul>
  </nav>`;
}

export function shopPage(ctx, cat = null) {
  const b = ctx.base;
  const scope = cat ? ctx.products.filter((p) => p.category === cat.slug) : ctx.products.slice();
  // Default order: Signature pieces first, then catalogue order.
  const ordered = scope
    .map((p, i) => ({ p, i }))
    .sort((a, c) => c.p.featured - a.p.featured || a.i - c.i)
    .map((x) => x.p);
  const cards = ordered
    .map((p, i) => productCard(ctx, p, { level: 2, eager: i < 4, order: i, sizes: '(min-width: 1280px) 22vw, (min-width: 1024px) 28vw, (min-width: 768px) 33vw, 50vw' }))
    .join('\n');

  const crumbs = cat
    ? [{ label: 'Home', href: url.home(b) }, { label: 'Shop', href: url.shop(b) }, { label: cat.name }]
    : [{ label: 'Home', href: url.home(b) }, { label: 'Shop' }];

  let header;
  if (cat) {
    const v = ctx.images.variants(`products/${cat.cover}`);
    header = pageHeader(ctx, {
      crumbs,
      eyebrow: esc(cat.group),
      title: esc(cat.name),
      text: `${esc(cat.short)}`,
      aside: `<div class="page-header__media">${img(b, v, { alt: '', sizes: '(min-width: 1024px) 38vw, 100vw', priority: true, fallback: 720 })}</div>`,
      cls: 'page-header--collection',
    });
  } else {
    header = pageHeader(ctx, {
      crumbs,
      eyebrow: 'The collection',
      title: 'Outdoor furniture, <em>woven by hand</em>',
      text: `${ctx.products.length} pieces for terraces, gardens and poolsides.`,
      cls: 'page-header--shop',
    });
  }

  const others = cat ? ctx.categories.filter((c) => c.group === cat.group && c.slug !== cat.slug) : [];

  const body = `${header}
<section class="shop" aria-label="${cat ? esc(cat.name) : 'All pieces'}" data-shop${cat ? ` data-scope="${cat.slug}"` : ''}>
  <div class="container">
    ${chips(ctx, cat?.slug)}
    <div class="shop__toolbar">
      <button class="btn-filter" type="button" aria-controls="filter-drawer" aria-expanded="false" data-filter-open>${icon('sliders', { size: 18 })} <span>Filter</span> <span class="btn-filter__count" data-filter-count hidden></span></button>
      <p class="shop__count" data-result-count aria-live="polite"><strong>${scope.length}</strong> ${scope.length === 1 ? 'piece' : 'pieces'}</p>
      <div class="shop__sort">
        <label for="sort-select">Sort by</label>
        <div class="select select--inline">
          <select id="sort-select" data-sort>
            <option value="featured">Featured</option>
            ${ctx.site.showPrices ? '<option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option>' : ''}
            <option value="name">Name: A to Z</option>
          </select>
          ${icon('chevronDown', { size: 16 })}
        </div>
      </div>
    </div>
    <div class="shop__active" data-active-filters hidden></div>
    <div class="shop__layout">
      <aside class="shop__sidebar" aria-label="Filters" data-filter-home>
        ${filterForm(ctx, scope, !cat)}
      </aside>
      <div class="shop__results">
        <div class="product-grid" data-grid>
${cards}
        </div>
        <div class="shop__empty" data-empty hidden>
          <p class="shop__empty-title">No pieces match these filters.</p>
          <p>Try removing a filter.</p>
          <div class="btn-row"><button class="btn btn--outline" type="button" data-filters-clear>Clear filters</button><a class="btn btn--primary" href="${url.page(b, 'bespoke.html')}">Explore bespoke</a></div>
        </div>
        <div class="shop__more" data-more-wrap hidden>
          <p class="shop__progress" data-progress></p>
          <div class="shop__progress-bar" aria-hidden="true"><span data-progress-bar></span></div>
          <button class="btn btn--outline" type="button" data-more>Show more pieces</button>
        </div>
        ${ctx.site.showPrices ? `<p class="shop__note">${esc(ctx.site.priceNote)}</p>` : ''}
      </div>
    </div>
  </div>
</section>
<section class="section section--tight shop-bespoke" aria-labelledby="shop-bespoke-title">
  <div class="container shop-bespoke__inner">
    <div>
      <p class="eyebrow">Bespoke</p>
      <h2 class="shop-bespoke__title" id="shop-bespoke-title">Need a different size, weave or colour?</h2>
    </div>
    <div class="btn-row">
      <a class="btn btn--primary" href="${url.page(b, 'bespoke.html')}">Explore bespoke</a>
      <a class="btn btn--outline" href="${url.page(b, 'contact.html#enquiry')}">Book a design consultation</a>
    </div>
  </div>
  ${
    others.length
      ? `<div class="container shop-related"><p class="shop-related__label">More in ${esc(cat.group)}</p><ul class="chip-list">${others
          .map((c) => `<li><a class="chip chip--lg" href="${url.category(b, c.slug)}">${esc(c.name)} ${icon('arrowRight', { size: 14 })}</a></li>`)
          .join('')}</ul></div>`
      : ''
  }
</section>
<dialog class="drawer drawer--left filter-drawer" id="filter-drawer" aria-labelledby="filter-drawer-title" data-filter-drawer>
  <div class="drawer__panel">
    <div class="drawer__head">
      <h2 class="drawer__title" id="filter-drawer-title">Filter</h2>
      <button class="icon-btn" type="button" aria-label="Close filters" data-drawer-close>${icon('close', { size: 24 })}</button>
    </div>
    <div class="drawer__body" data-filter-slot></div>
    <div class="drawer__foot filter-drawer__foot">
      <button class="btn btn--outline" type="button" data-filters-clear>Clear all</button>
      <button class="btn btn--primary" type="button" data-drawer-close data-filter-apply>Show pieces</button>
    </div>
  </div>
</dialog>`;

  const path = cat ? `collections/${cat.slug}.html` : 'shop.html';
  const ldCrumbs = cat
    ? [{ label: 'Home', path: 'index.html' }, { label: 'Shop', path: 'shop.html' }, { label: cat.name, path }]
    : [{ label: 'Home', path: 'index.html' }, { label: 'Shop', path }];
  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: cat ? cat.name : 'All pieces',
    numberOfItems: ordered.length,
    itemListElement: ordered.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${ctx.site.url}/products/${p.slug}.html`, name: `${p.name} ${p.type}` })),
  };
  return {
    name: cat ? 'collection' : 'shop',
    path,
    title: cat ? `${cat.seoTitle} | ${ctx.site.name}` : `Shop Luxury Outdoor Furniture — All Pieces | ${ctx.site.name}`,
    description: cat
      ? cat.seoDescription
      : `Explore ${ctx.products.length} hand-woven outdoor furniture pieces — sofa sets, dining sets, swings, daybeds, loungers, fire pits, lanterns and more. Made to measure across India.`,
    ogImage: cat ? ctx.og(`collection-${cat.slug}`) : undefined,
    jsonld: [organizationLd(ctx), breadcrumbLd(ctx, ldCrumbs), itemList],
    body,
  };
}
