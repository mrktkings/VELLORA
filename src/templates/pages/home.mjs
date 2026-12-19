import { esc, img, cx } from '../lib.mjs';
import { icon } from '../icons.mjs';
import { url, waLink, productCard, rail, sectionHead, priceLabel } from '../partials.mjs';
import { artDirected, portrait, heroPreload, promiseList, colourway, consultBand, organizationLd, websiteLd } from '../components.mjs';

const SLIDES = [
  {
    image: 'coastal-terrace',
    alt: 'Polari outdoor sofa set on a sunlit clifftop terrace above the sea',
    eyebrow: 'The Signature Edit',
    title: 'The art of <em>open-air</em> living.',
    text: 'Hand-woven outdoor furniture, made for every season.',
    actions: (b) => [
      { label: 'Explore the collection', href: url.shop(b), cls: 'btn--light' },
      { label: 'Book a design consultation', href: url.page(b, 'contact.html#enquiry'), cls: 'btn--ghost-light' },
    ],
    product: 'polari-sofa-set',
  },
  {
    image: 'terrace-golden-hour',
    alt: 'Alano rope sofa set on a terrace in warm evening light',
    eyebrow: 'Sofa Sets',
    title: 'Crafted for the <em>golden hour</em>.',
    text: 'Deep cushions. Hand-braided rope.',
    actions: (b) => [
      { label: 'Explore sofa sets', href: url.category(b, 'sofa-sets'), cls: 'btn--light' },
      { label: 'Book a design consultation', href: url.page(b, 'contact.html#enquiry'), cls: 'btn--ghost-light' },
    ],
    product: 'alano-sofa-set',
  },
  {
    image: 'rooftop-evening',
    alt: 'Yuli gazebo and lounge seating on a rooftop terrace at dusk',
    eyebrow: 'Shade & evenings',
    title: 'From sunset to <em>starlight</em>.',
    text: 'Gazebos, lanterns and fire pits.',
    actions: (b) => [
      { label: 'Explore umbrellas & gazebos', href: url.category(b, 'shade'), cls: 'btn--light' },
      { label: 'Explore lighting', href: url.category(b, 'lighting'), cls: 'btn--ghost-light' },
    ],
    product: 'yuli-gazebo',
  },
];

const BENTO = ['sofa-sets', 'dining-sets', 'swings', 'lounge-sets', 'daybeds', 'sun-loungers', 'fire-pits', 'lighting', 'bar-sets'];
const ALSO = ['planters', 'shade', 'accessories'];

const SPACE_TABS = [
  { slug: 'terrace', name: 'Terrace', text: '', cats: ['sofa-sets', 'lounge-sets', 'dining-sets', 'fire-pits', 'lighting', 'swings', 'planters'] },
  { slug: 'garden', name: 'Garden', text: '', cats: ['swings', 'dining-sets', 'daybeds', 'sofa-sets', 'shade', 'planters', 'lighting'] },
  { slug: 'poolside', name: 'Poolside', text: '', cats: ['sun-loungers', 'daybeds', 'shade', 'bar-sets', 'sofa-sets', 'accessories'] },
  { slug: 'balcony', name: 'Balcony', text: '', cats: ['lounge-sets', 'swings', 'bar-sets', 'lighting', 'planters', 'sofa-sets'] },
];

/** Round-robin through the preferred categories, signature pieces first. */
function pickForSpace(ctx, tab, n = 8) {
  const lists = tab.cats.map((c) =>
    ctx.products
      .filter((p) => p.category === c && p.spaces.includes(tab.slug))
      .sort((a, b) => b.featured - a.featured || b.images.length - a.images.length),
  );
  const out = [];
  for (let round = 0; out.length < n && lists.some((l) => l.length > round); round++) {
    for (const l of lists) if (l[round] && out.length < n) out.push(l[round]);
  }
  return out;
}

function hero(ctx) {
  const b = ctx.base;
  const slides = SLIDES.map((s, i) => {
    const p = ctx.productBySlug[s.product];
    const H = i === 0 ? 'h1' : 'h2';
    return `<div class="${cx('hero__slide', i === 0 && 'is-active')}" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${SLIDES.length}" data-slide${i ? ' inert' : ''}>
      <div class="hero__media">${artDirected(ctx, s.image, { alt: s.alt, priority: i === 0, cls: 'hero__img' }).replace(i ? 'loading="lazy"' : '', i ? 'loading="lazy" fetchpriority="low"' : '')}</div>
      <div class="container hero__content">
        <p class="eyebrow eyebrow--light hero__eyebrow">${s.eyebrow}</p>
        <${H} class="hero__title">${s.title}</${H}>
        <p class="hero__text">${s.text}</p>
        <div class="btn-row hero__actions">${s
          .actions(b)
          .map((a) => `<a class="btn ${a.cls}" href="${a.href}">${a.label}</a>`)
          .join('')}</div>
      </div>
      <a class="hero__caption" href="${url.product(b, p.slug)}"><span class="hero__caption-label">Pictured</span> ${esc(p.name)} ${esc(p.type)} ${icon('arrowUpRight', { size: 16 })}</a>
    </div>`;
  }).join('');
  const dots = SLIDES.map(
    (s, i) => `<button class="hero__dot" type="button" aria-label="Show slide ${i + 1}: ${esc(s.title.replace(/<[^>]+>/g, ''))}"${i === 0 ? ' aria-current="true"' : ''} data-slide-to="${i}"><span class="hero__dot-num">0${i + 1}</span><span class="hero__dot-bar"><span></span></span></button>`,
  ).join('');
  return `<section class="hero" aria-roledescription="carousel" aria-label="Featured outdoor spaces" data-hero>
  <div class="hero__slides" aria-live="off" data-hero-slides>${slides}</div>
  <div class="container hero__controls">
    <div class="hero__dots">${dots}</div>
    <button class="hero__toggle" type="button" aria-label="Pause slideshow" data-hero-toggle>${icon('pause', { size: 16, cls: 'icon-pause' })}${icon('play', { size: 16, cls: 'icon-play' })}</button>
  </div>
</section>`;
}

function intro(ctx) {
  return `<section class="section intro" aria-labelledby="intro-title">
  <div class="container">
    <div class="intro__grid">
      <p class="eyebrow reveal">Vellora Luxury Living</p>
      <h2 class="intro__statement reveal" style="--d:1" id="intro-title">Outdoor furniture with the soul of an <em>interior</em>.</h2>
      <div class="intro__body reveal" style="--d:2">
        <p>Woven by hand for Indian sun and monsoon. Comfortable as indoors.</p>
        <a class="link-arrow" href="${url.page(ctx.base, 'about.html')}">Our story ${icon('arrowRight', { size: 16 })}</a>
      </div>
    </div>
    ${promiseList(ctx, { cls: 'intro__promises' })}
  </div>
</section>`;
}

function bento(ctx) {
  const b = ctx.base;
  const tiles = BENTO.map((slug, i) => {
    const c = ctx.catBySlug[slug];
    const v = ctx.images.variants(`products/${c.cover}`);
    const sizes = i === 0 ? '(min-width: 1024px) 50vw, 100vw' : '(min-width: 1024px) 25vw, 50vw';
    return `<a class="bento__tile bento__tile--${i + 1} reveal" style="--d:${i % 4}" href="${url.category(b, slug)}">
      ${img(b, v, { alt: '', sizes, cls: 'bento__img', fallback: i === 0 ? 1280 : 720 })}
      <span class="bento__label"><span class="bento__name">${esc(c.name)}</span><span class="bento__count">${ctx.countByCategory[slug]} pieces</span></span>
      <span class="bento__arrow" aria-hidden="true">${icon('arrowUpRight', { size: 18 })}</span>
    </a>`;
  }).join('');
  const also = ALSO.map((s) => `<a class="chip chip--lg" href="${url.category(b, s)}">${esc(ctx.catBySlug[s].name)} ${icon('arrowRight', { size: 14 })}</a>`).join('');
  return `<section class="section bento-section" aria-labelledby="collections-title">
  <div class="container">
    ${sectionHead({ eyebrow: 'The collections', title: 'Furniture for every <em>outdoor room</em>', id: 'collections-title', link: { href: url.shop(b), label: `Shop all ${ctx.products.length} pieces` } })}
    <div class="bento">${tiles}</div>
    <div class="bento__also reveal"><span class="bento__also-label">Also explore</span>${also}</div>
  </div>
</section>`;
}

function signature(ctx) {
  const b = ctx.base;
  const items = ctx.products.filter((p) => p.featured);
  return `<section class="section section--linen signature" aria-labelledby="signature-title">
  <div class="container">
    ${sectionHead({ eyebrow: 'The Signature Edit', title: 'Pieces that define <em>the Vellora look</em>', id: 'signature-title', link: { href: url.shop(b), label: 'Shop the collection' } })}
    ${rail({ id: 'signature-rail', label: 'The Signature Edit', items: items.map((p, i) => productCard(ctx, p, { level: 3, sizes: '(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 70vw', order: i })).join('') })}
  </div>
</section>`;
}

function craft(ctx) {
  const b = ctx.base;
  const inset = ctx.images.variants('products/modero-dining-set/3');
  return `<section class="section craft" aria-labelledby="craft-title">
  <div class="container craft__grid">
    <div class="craft__media reveal">
      <div class="craft__main">${portrait(ctx, 'mediterranean', { alt: 'Parlak sofa set on a Mediterranean-style terrace', sizes: '(min-width: 1024px) 42vw, 100vw' })}</div>
      <div class="craft__inset">${img(b, inset, { alt: 'Close view of a hand-woven Modero dining chair', sizes: '(min-width: 1024px) 18vw, 40vw', fallback: 480 })}</div>
    </div>
    <div class="craft__copy">
      <p class="eyebrow reveal">Craft &amp; materials</p>
      <h2 class="section-title reveal" style="--d:1" id="craft-title">Woven by hand. <em>Built for weather.</em></h2>
      <dl class="materials reveal" style="--d:3">
        <div><dt>${icon('weave', { size: 22 })} All-weather rope</dt><dd>UV, water and fade resistant.</dd></div>
        <div><dt>${icon('layers', { size: 22 })} PE rattan</dt><dd>The look of cane, none of the upkeep.</dd></div>
        <div><dt>${icon('leaf', { size: 22 })} Teak &amp; powder-coated frames</dt><dd>Strong, rust-resistant frames.</dd></div>
      </dl>
      <a class="link-arrow reveal" style="--d:4" href="${url.page(b, 'about.html#craft')}">Discover our craft ${icon('arrowRight', { size: 16 })}</a>
    </div>
  </div>
</section>`;
}

function spaces(ctx) {
  const tabs = SPACE_TABS.map(
    (t, i) => `<button class="tabs__tab" type="button" role="tab" id="space-tab-${t.slug}" aria-controls="space-panel-${t.slug}" aria-selected="${i === 0}"${i ? ' tabindex="-1"' : ''}>${t.name}</button>`,
  ).join('');
  const panels = SPACE_TABS.map((t, i) => {
    const items = pickForSpace(ctx, t);
    return `<div class="tabs__panel" role="tabpanel" id="space-panel-${t.slug}" aria-labelledby="space-tab-${t.slug}" tabindex="0"${i ? ' hidden' : ''}>
      <p class="tabs__intro">${t.text} <a class="link-arrow" href="${url.shop(ctx.base)}?space=${t.slug}">See all ${t.name.toLowerCase()} pieces ${icon('arrowRight', { size: 16 })}</a></p>
      ${rail({ id: `space-rail-${t.slug}`, label: `${t.name} pieces`, items: items.map((p, k) => productCard(ctx, p, { level: 3, sizes: '(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 70vw', order: k })).join('') })}
    </div>`;
  }).join('');
  return `<section class="section spaces" aria-labelledby="spaces-title">
  <div class="container">
    ${sectionHead({ eyebrow: 'Shop by space', title: 'Where will you <em>spend your evenings</em>?', id: 'spaces-title' })}
    <div class="tabs" data-tabs>
      <div class="tabs__list" role="tablist" aria-label="Spaces">${tabs}</div>
      ${panels}
    </div>
  </div>
</section>`;
}

function afterDark(ctx) {
  const b = ctx.base;
  const picks = ['glow-orb-fire-pit', 'fabel-floor-lantern'].map((s) => ctx.productBySlug[s]);
  const minis = picks
    .map((p) => {
      const v = ctx.images.variants(`products/${p.images[0].src}`);
      return `<a class="mini-product" href="${url.product(b, p.slug)}">
        <span class="mini-product__media">${img(b, v, { alt: '', sizes: '96px', fallback: 480 })}</span>
        <span class="mini-product__body"><span class="mini-product__name">${esc(p.name)} ${esc(p.type)}</span><span class="mini-product__price">${priceLabel(ctx, p)}</span></span>
        ${icon('arrowRight', { size: 18, cls: 'mini-product__arrow' })}
      </a>`;
    })
    .join('');
  return `<section class="after-dark" aria-labelledby="after-dark-title">
  <div class="after-dark__media">${artDirected(ctx, 'after-dark-fire', { alt: 'Glow Orb fire pit burning on a terrace at night', sizes: '(min-width: 1024px) 58vw, 100vw' })}</div>
  <div class="after-dark__copy">
    <p class="eyebrow eyebrow--light reveal">After dark</p>
    <h2 class="section-title section-title--light reveal" style="--d:1" id="after-dark-title">Keep the evening <em>glowing</em>.</h2>
    <div class="mini-products reveal" style="--d:3">${minis}</div>
    <div class="btn-row reveal" style="--d:4">
      <a class="btn btn--light" href="${url.category(b, 'fire-pits')}">Fire pits</a>
      <a class="btn btn--ghost-light" href="${url.category(b, 'lighting')}">Lanterns &amp; lighting</a>
    </div>
  </div>
</section>`;
}

function bespoke(ctx) {
  const b = ctx.base;
  return `<section class="section bespoke-teaser" aria-labelledby="bespoke-title">
  <div class="container bespoke-teaser__grid">
    <div class="bespoke-teaser__copy">
      <p class="eyebrow reveal">Bespoke</p>
      <h2 class="section-title reveal" style="--d:1" id="bespoke-title">Made to measure, <em>made yours</em>.</h2>
      <ul class="tick-list reveal" style="--d:3">
        <li>${icon('ruler', { size: 20 })} Your size</li>
        <li>${icon('weave', { size: 20 })} Your weave</li>
        <li>${icon('palette', { size: 20 })} Your finish &amp; fabric</li>
      </ul>
      <div class="btn-row reveal" style="--d:4">
        <a class="btn btn--primary" href="${url.page(b, 'bespoke.html')}">Explore bespoke</a>
        <a class="btn btn--outline" href="${url.page(b, 'contact.html#enquiry')}">Book a design consultation</a>
      </div>
    </div>
    <div class="reveal" style="--d:2">
      ${colourway(ctx, { slug: 'kanto-sofa-set', shots: [[1, 'Beige'], [2, 'Grey'], [3, 'Black'], [4, 'Green & White']], id: 'kanto-home', note: 'One design, four moods.' })}
    </div>
  </div>
</section>`;
}

function lookbook(ctx) {
  const b = ctx.base;
  const picks = [0, 2, 3, 5, 6].map((i) => ctx.inspiration.items[i]);
  const tiles = picks
    .map((it, i) => {
      const v = ctx.images.variants(it.image);
      return `<a class="lookbook__tile lookbook__tile--${i + 1} reveal" style="--d:${i}" href="${url.page(b, 'inspiration.html')}">
        ${img(b, v, { alt: it.alt, sizes: i === 0 ? '(min-width: 1024px) 34vw, 60vw' : '(min-width: 1024px) 22vw, 40vw', fallback: 720 })}
      </a>`;
    })
    .join('');
  return `<section class="section section--linen lookbook" aria-labelledby="lookbook-title">
  <div class="container">
    ${sectionHead({ eyebrow: 'Inspiration', title: 'Spaces to <em>live outdoors</em>', id: 'lookbook-title', link: { href: url.page(b, 'inspiration.html'), label: 'View the lookbook' } })}
    <div class="lookbook__grid">${tiles}</div>
  </div>
</section>`;
}

function trade(ctx) {
  const b = ctx.base;
  const points = [
    ['building', 'Hotels, resorts & restaurants', 'Pool decks, rooftops, alfresco dining.'],
    ['compass', 'Architects & interior designers', 'Custom sizes, weaves and fabrics.'],
    ['package', 'One quote for the whole project', 'Every space, priced together.'],
  ];
  return `<section class="section trade" aria-labelledby="trade-title">
  <div class="container trade__grid">
    <div class="trade__copy">
      <p class="eyebrow reveal">Trade &amp; hospitality</p>
      <h2 class="section-title reveal" style="--d:1" id="trade-title">For designers, architects and <em>hospitality</em>.</h2>
      <a class="btn btn--outline reveal" style="--d:2" href="${url.page(b, 'bespoke.html#trade')}">Start a project</a>
    </div>
    <ul class="trade__points">${points
      .map(([ic, t, d], i) => `<li class="reveal" style="--d:${i + 1}">${icon(ic, { size: 26 })}<h3>${t.replace('&', '&amp;')}</h3><p>${d}</p></li>`)
      .join('')}</ul>
  </div>
</section>`;
}

function reviews(ctx) {
  const list = ctx.site.reviews || [];
  if (!list.length) return '';
  return `<section class="section reviews" aria-labelledby="reviews-title">
  <div class="container">
    ${sectionHead({ eyebrow: 'In their words', title: 'From our <em>clients</em>', id: 'reviews-title', align: 'center' })}
    <ul class="reviews__list">${list
      .map((r) => `<li class="review reveal"><blockquote><p>${esc(r.quote)}</p></blockquote><p class="review__by">${esc(r.name)}${r.place ? `, <span>${esc(r.place)}</span>` : ''}</p></li>`)
      .join('')}</ul>
  </div>
</section>`;
}

export function render(ctx) {
  const body = [
    hero(ctx),
    intro(ctx),
    bento(ctx),
    signature(ctx),
    craft(ctx),
    spaces(ctx),
    afterDark(ctx),
    bespoke(ctx),
    lookbook(ctx),
    trade(ctx),
    reviews(ctx),
    consultBand(ctx),
  ].join('\n');
  return {
    name: 'home',
    path: 'index.html',
    title: `${ctx.site.name} — Hand-woven Luxury Outdoor Furniture`,
    ogTitle: `${ctx.site.name} — ${ctx.site.tagline}`,
    description: ctx.site.description,
    overlay: true,
    preload: heroPreload(ctx, SLIDES[0].image),
    jsonld: [organizationLd(ctx), websiteLd(ctx)],
    body,
  };
}
