import { esc, img, cx, plural } from '../lib.mjs';
import { icon } from '../icons.mjs';
import { url, waLink, productCard, rail, breadcrumb, priceLabel, swatch } from '../partials.mjs';
import { productLd, breadcrumbLd, organizationLd } from '../components.mjs';

const CARE = {
  rope: 'Brush off dust and rinse with mild soap and water, then let it dry in the sun. Bring cushions indoors or keep them under a cover during heavy rain.',
  rattan: 'Wipe with a damp cloth or rinse with mild soapy water. Avoid pressure washers and harsh cleaners, which can dull the weave.',
  teak: 'Teak weathers naturally to a soft silver-grey. Clean with mild soap and a soft brush, and oil it once or twice a year if you prefer to keep its honey tone.',
  steel: 'Wipe with a soft, damp cloth. Touch up any chips in the powder coat promptly to keep the frame protected.',
  canopy: 'Brush off leaves and dust, and spot-clean the fabric with mild soap. Close and secure the canopy in strong winds and storms.',
};
const CATEGORY_CARE = {
  'fire-pits': 'Let the fire burn out and the bowl cool completely before covering it. Clear ash after each use and keep it covered when not in use.',
  lighting: 'Wipe the weave with a soft, damp cloth, and follow the care notes supplied with any light fitting.',
};

function gallery(ctx, p) {
  const b = ctx.base;
  const n = p.images.length;
  const slides = p.images
    .map((im, i) => {
      const v = ctx.images.variants(`products/${im.src}`);
      const alt = i === 0 ? `${p.name} ${p.type} — ${p.subtitle}` : `${p.name} ${p.type}, view ${i + 1} of ${n}`;
      return `<div class="gallery__slide" data-gallery-slide>
          <button class="gallery__zoom" type="button" aria-label="Open image ${i + 1} of ${n} full screen" data-lightbox-index="${i}">
            ${img(b, v, { alt, sizes: '(min-width: 1024px) 56vw, 100vw', priority: i === 0, loading: i === 0 ? 'eager' : 'lazy', fallback: 1280, attrs: `data-full="${b}assets/images/${v.files[v.files.length - 1].file}"` })}
          </button>
        </div>`;
    })
    .join('');
  const thumbs =
    n > 1
      ? `<div class="gallery__thumbs" role="group" aria-label="Choose an image">${p.images
          .map((im, i) => {
            const v = ctx.images.variants(`products/${im.src}`);
            return `<button class="gallery__thumb" type="button" aria-label="Show image ${i + 1} of ${n}"${i === 0 ? ' aria-current="true"' : ''} data-gallery-to="${i}">${img(b, v, { alt: '', sizes: '96px', fallback: 480 })}</button>`;
          })
          .join('')}</div>`
      : '';
  return `<div class="gallery${n > 1 ? ' gallery--thumbs' : ''}" data-gallery>
      <div class="gallery__viewport">
        <div class="gallery__track" data-gallery-track>${slides}</div>
        ${p.featured ? '<span class="badge badge--lg">Signature</span>' : ''}
        ${
          n > 1
            ? `<button class="gallery__nav gallery__nav--prev" type="button" aria-label="Previous image" data-gallery-prev>${icon('chevronLeft', { size: 24 })}</button>
        <button class="gallery__nav gallery__nav--next" type="button" aria-label="Next image" data-gallery-next>${icon('chevronRight', { size: 24 })}</button>
        <p class="gallery__counter" aria-hidden="true"><span data-gallery-current>1</span> / ${n}</p>`
            : ''
        }
        <span class="gallery__expand" aria-hidden="true">${icon('expand', { size: 18 })}</span>
      </div>
      ${thumbs}
    </div>`;
}

function finishes(ctx, p) {
  if (!p.finishes.length) return '';
  return `<fieldset class="finish-picker" data-finish-picker>
        <legend class="product__label">Finish <span class="finish-picker__current" data-finish-label>${esc(p.finishes[0])}</span></legend>
        <div class="swatch-row">${p.finishes
          .map(
            (f, i) => `<label class="swatch-option swatch-option--compact" title="${esc(f)}">
            <input type="radio" name="finish" value="${esc(f)}"${i === 0 ? ' checked' : ''}>
            ${swatch(f, { size: 'lg' })}<span class="visually-hidden">${esc(f)}</span>
          </label>`,
          )
          .join('')}</div>
        <p class="finish-picker__note">Photographs may show more than one finish — ask us for pictures of the one you like.</p>
      </fieldset>`;
}

function related(ctx, p) {
  const same = ctx.products.filter((q) => q.category === p.category && q.slug !== p.slug).sort((a, b) => b.featured - a.featured);
  const near = ctx.products
    .filter((q) => q.category !== p.category && q.spaces.some((s) => p.spaces.includes(s)) && q.featured)
    .slice(0, 6);
  return [...same.slice(0, 6), ...near].slice(0, 8);
}

export function productPage(ctx, p) {
  const b = ctx.base;
  const cat = ctx.catBySlug[p.category];
  const productUrl = `${ctx.site.url}/products/${p.slug}.html`;
  const defaultFinish = p.finishes[0] || p.colour || '';
  const waText = (finish) =>
    `Hello Vellora, I'm interested in the ${p.name} ${p.type}${finish ? ` (finish: ${finish})` : ''}. Could you share more details? ${productUrl}`;

  const meta = [
    !p.finishes.length && p.colour ? ['Colour', p.colour] : null,
    ['Material', p.materialLabel],
    p.seats ? ['Seating', plural(p.seats, 'seat')] : null,
  ].filter(Boolean);

  const specs = p.specs.length
    ? `<table class="spec-table"><caption class="visually-hidden">Dimensions of the ${esc(p.name)} ${esc(p.type)}</caption><tbody>${p.specs
        .map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`)
        .join('')}</tbody></table>
        <p class="accordion__note">Dimensions are approximate and can vary slightly between hand-made pieces. Need a different size? Ask about made-to-measure.</p>`
    : `<p>Ask us for the full dimensions of the ${esc(p.name)} ${esc(p.type.toLowerCase())} — we are happy to share drawings for your space.</p>`;

  const body = `<div class="container product-crumbs">${breadcrumb([
    { label: 'Home', href: url.home(b) },
    { label: cat.name, href: url.category(b, cat.slug) },
    { label: `${p.name} ${p.type}` },
  ])}</div>
<section class="product" aria-labelledby="product-title" data-product="${p.slug}" data-wa-base="${esc(waLink(ctx.site, ''))}" data-wa-template="${esc(waText('{finish}'))}">
  <div class="container product__grid">
    ${gallery(ctx, p)}
    <div class="product__info">
      <div class="product__sticky">
        <a class="eyebrow product__cat" href="${url.category(b, cat.slug)}">${esc(cat.name)}</a>
        <h1 class="product__title" id="product-title">${esc(p.name)} <span class="product__type">${esc(p.type)}</span></h1>
        <p class="product__subtitle">${esc(p.subtitle)}</p>
        <p class="product__price">${priceLabel(ctx, p)}${ctx.site.showPrices ? '<span class="product__price-note">Indicative price</span>' : ''}</p>
        ${finishes(ctx, p)}
        <dl class="product__meta">${meta.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        <div class="product__actions" data-primary-actions>
          <a class="btn btn--primary btn--block" href="${waLink(ctx.site, waText(defaultFinish))}" target="_blank" rel="noopener" data-enquire>${icon('whatsapp', { size: 18 })} Enquire on WhatsApp</a>
          <button class="btn btn--outline btn--block btn--save" type="button" aria-pressed="false" data-save="${p.slug}" data-save-text>${icon('heart', { size: 18 })} <span data-save-label>Add to selection</span></button>
          <a class="link-arrow product__consult" href="${url.page(b, `contact.html?product=${p.slug}#enquiry`)}">Book a design consultation ${icon('arrowRight', { size: 16 })}</a>
        </div>
        ${p.highlights.length ? `<ul class="product__highlights">${p.highlights.map((h) => `<li>${icon('check', { size: 16 })}${esc(h)}</li>`).join('')}</ul>` : ''}
        <ul class="product__assurances">
          <li>${icon('weave', { size: 22 })}<span>Hand-woven</span></li>
          <li>${icon('ruler', { size: 22 })}<span>Made to measure</span></li>
          <li>${icon('truck', { size: 22 })}<span>Delivered across India</span></li>
        </ul>
        <div class="accordion">
          <details class="accordion__item" open>
            <summary>Description <span class="accordion__icon">${icon('plus', { size: 18 })}</span></summary>
            <div class="accordion__body"><p>${esc(p.description)}</p></div>
          </details>
          <details class="accordion__item">
            <summary>Dimensions <span class="accordion__icon">${icon('plus', { size: 18 })}</span></summary>
            <div class="accordion__body">${specs}</div>
          </details>
          <details class="accordion__item">
            <summary>Materials &amp; care <span class="accordion__icon">${icon('plus', { size: 18 })}</span></summary>
            <div class="accordion__body"><p><strong>${esc(p.materialLabel)}.</strong> ${esc(CATEGORY_CARE[p.category] || CARE[p.material])}</p><p><a class="link-underline" href="${url.page(b, 'about.html#care')}">Read the full care guide</a></p></div>
          </details>
          <details class="accordion__item">
            <summary>Delivery &amp; assembly <span class="accordion__icon">${icon('plus', { size: 18 })}</span></summary>
            <div class="accordion__body"><p>We deliver across India. Delivery charges and timelines depend on your location and the pieces you choose, and are confirmed with your quote. Ask about assembly when you enquire.</p></div>
          </details>
          <details class="accordion__item">
            <summary>Customisation <span class="accordion__icon">${icon('plus', { size: 18 })}</span></summary>
            <div class="accordion__body"><p>Many of our designs can be tailored — size and configuration, rope or rattan colour, frame finish and cushion fabric. Share what you have in mind and we will confirm the options for the ${esc(p.name)}.</p><p><a class="link-underline" href="${url.page(b, 'bespoke.html')}">About bespoke</a></p></div>
          </details>
        </div>
      </div>
    </div>
  </div>
</section>
<section class="section related" aria-labelledby="related-title">
  <div class="container">
    <div class="section-head"><div class="section-head__copy"><p class="eyebrow">You may also like</p><h2 class="section-title section-title--sm" id="related-title">Pairs well with <em>${esc(p.name)}</em></h2></div>
    <a class="link-arrow" href="${url.category(b, cat.slug)}">All ${esc(cat.name.toLowerCase())} ${icon('arrowRight', { size: 16 })}</a></div>
    ${rail({ id: 'related-rail', label: 'Related pieces', items: related(ctx, p).map((q, i) => productCard(ctx, q, { level: 3, sizes: '(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 70vw', order: i })).join('') })}
  </div>
</section>
<section class="section section--linen recently" aria-labelledby="recent-title" data-recent hidden>
  <div class="container">
    <div class="section-head"><div class="section-head__copy"><h2 class="section-title section-title--sm" id="recent-title">Recently viewed</h2></div></div>
    <div class="recently__list" data-recent-list></div>
  </div>
</section>
<div class="sticky-cta" data-sticky-cta aria-hidden="true">
  <div class="sticky-cta__info"><span class="sticky-cta__name">${esc(p.name)} ${esc(p.type)}</span><span class="sticky-cta__price">${priceLabel(ctx, p)}</span></div>
  <a class="btn btn--primary" href="${waLink(ctx.site, waText(defaultFinish))}" target="_blank" rel="noopener" tabindex="-1" data-enquire>${icon('whatsapp', { size: 18 })} Enquire</a>
</div>`;

  const desc = `${p.name} ${p.type}: ${p.subtitle}. ${p.materialLabel}, made for terraces, gardens and poolsides. Made to measure, delivered across India.`;
  return {
    name: 'product',
    path: `products/${p.slug}.html`,
    title: `${p.name} ${p.type} — ${p.materialLabel} | ${ctx.site.name}`,
    ogTitle: `${p.name} ${p.type} | ${ctx.site.name}`,
    description: desc.length > 300 ? desc.slice(0, 297) + '…' : desc,
    ogType: 'product',
    ogImage: ctx.og(p.slug),
    jsonld: [
      organizationLd(ctx),
      productLd(ctx, p),
      breadcrumbLd(ctx, [
        { label: 'Home', path: 'index.html' },
        { label: cat.name, path: `collections/${cat.slug}.html` },
        { label: `${p.name} ${p.type}`, path: `products/${p.slug}.html` },
      ]),
    ],
    preload: [],
    body,
  };
}
