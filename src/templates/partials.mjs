// Reusable page partials: header, footer, dialogs, cards, headings.
import { esc, money, img, cx, swatchStyle } from './lib.mjs';
import { icon } from './icons.mjs';

export const GROUP_ORDER = ['Lounge & Relax', 'Dine & Gather', 'Pool & Sun', 'Ambience'];

export const url = {
  home: (b) => `${b}index.html`,
  shop: (b) => `${b}shop.html`,
  page: (b, p) => `${b}${p}`,
  category: (b, slug) => `${b}collections/${slug}.html`,
  product: (b, slug) => `${b}products/${slug}.html`,
};

export function waLink(site, text) {
  return `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(text)}`;
}

export function priceLabel(ctx, p) {
  return ctx.site.showPrices ? money(p.price) : 'Price on request';
}

export function logo(b, { cls = '', label = true } = {}) {
  return `<a class="${cx('logo', cls)}" href="${url.home(b)}"${label ? ' aria-label="Vellora Luxury Living, home"' : ''}>
    <img class="logo__mark" src="${b}assets/img/logo-mark.png" width="143" height="192" alt="" decoding="async">
    <span class="logo__text" aria-hidden="true"><span class="logo__word">Vellora</span><span class="logo__sub">Luxury Living</span></span>
  </a>`;
}

/* ---------------------------------------------------------------- Header */

export function announcement(ctx) {
  const items = ctx.site.announcement
    .map((t, i) => `<li${i > 0 ? ' class="announcement__extra"' : ''}>${esc(t)}</li>`)
    .join('');
  return `<div class="announcement">
  <div class="container announcement__inner">
    <ul class="announcement__list" aria-label="Services">${items}</ul>
    <a class="announcement__link" href="${url.page(ctx.base, 'contact.html')}">Book a consultation ${icon('arrowRight', { size: 14 })}</a>
  </div>
</div>`;
}

function megaMenu(ctx) {
  const b = ctx.base;
  const cols = GROUP_ORDER.map((g) => {
    const cats = ctx.categories.filter((c) => c.group === g);
    return `<div class="mega__col">
        <p class="mega__heading">${esc(g)}</p>
        <ul>${cats
          .map((c) => `<li><a href="${url.category(b, c.slug)}"><span>${esc(c.name)}</span><span class="mega__count">${ctx.countByCategory[c.slug]}</span></a></li>`)
          .join('')}</ul>
      </div>`;
  }).join('');
  const feat = ctx.productBySlug['polari-sofa-set'];
  const v = ctx.images.variants(`products/${feat.images[0].src}`);
  return `<div class="mega" id="mega-shop" data-mega hidden>
    <div class="container mega__inner">
      <div class="mega__cols">${cols}</div>
      <a class="mega__feature" href="${url.product(b, feat.slug)}">
        <span class="mega__feature-media">${img(b, v, { alt: '', sizes: '320px', fallback: 480 })}</span>
        <span class="mega__feature-caption"><span class="eyebrow">The Signature Edit</span><span class="mega__feature-title">${esc(feat.name)} ${esc(feat.type)}</span></span>
      </a>
      <div class="mega__foot">
        <a class="link-arrow" href="${url.shop(b)}">Shop all ${ctx.products.length} pieces ${icon('arrowRight', { size: 16 })}</a>
        <a class="link-arrow" href="${url.page(b, 'bespoke.html')}">Made to measure ${icon('arrowRight', { size: 16 })}</a>
      </div>
    </div>
  </div>`;
}

export function header(ctx, { overlay = false } = {}) {
  const b = ctx.base;
  const cur = (k) => (ctx.nav === k ? ' aria-current="page"' : '');
  return `<header class="${cx('site-header', overlay && 'site-header--overlay')}" data-header>
  <div class="container site-header__inner">
    <div class="site-header__left">
      <button class="icon-btn site-header__burger" type="button" aria-label="Open menu" aria-controls="mobile-menu" aria-expanded="false" data-drawer-open="mobile-menu">${icon('menu', { size: 24 })}</button>
      <nav class="primary-nav" aria-label="Primary">
        <ul class="primary-nav__list">
          <li><button class="primary-nav__link" type="button" aria-expanded="false" aria-controls="mega-shop" data-mega-toggle${ctx.nav === 'shop' ? ' data-current' : ''}>Shop ${icon('chevronDown', { size: 14, cls: 'primary-nav__chev' })}</button></li>
          <li><a class="primary-nav__link" href="${url.page(b, 'inspiration.html')}"${cur('inspiration')}>Inspiration</a></li>
          <li><a class="primary-nav__link" href="${url.page(b, 'bespoke.html')}"${cur('bespoke')}>Bespoke</a></li>
          <li><a class="primary-nav__link" href="${url.page(b, 'about.html')}"${cur('about')}>Our Story</a></li>
        </ul>
      </nav>
    </div>
    ${logo(b, { cls: 'site-header__logo' })}
    <div class="site-header__right">
      <a class="primary-nav__link site-header__contact" href="${url.page(b, 'contact.html')}"${cur('contact')}>Contact</a>
      <button class="icon-btn" type="button" aria-label="Search the collection" aria-controls="search-dialog" data-search-open>${icon('search', { size: 22 })}</button>
      <button class="icon-btn selection-btn" type="button" aria-label="Your selection" aria-controls="selection-drawer" data-drawer-open="selection-drawer">${icon('heart', { size: 22 })}<span class="selection-count" data-selection-count hidden>0</span></button>
    </div>
  </div>
  ${megaMenu(ctx)}
</header>`;
}

/* ---------------------------------------------------------------- Dialogs */

function mobileMenu(ctx) {
  const b = ctx.base;
  const cats = GROUP_ORDER.flatMap((g) => ctx.categories.filter((c) => c.group === g));
  return `<dialog class="drawer drawer--left" id="mobile-menu" aria-label="Menu" data-drawer>
  <div class="drawer__panel">
    <div class="drawer__head">
      ${logo(b, { cls: 'logo--sm' })}
      <button class="icon-btn" type="button" aria-label="Close menu" data-drawer-close>${icon('close', { size: 24 })}</button>
    </div>
    <nav class="drawer__body mobile-nav" aria-label="Mobile">
      <details class="mobile-nav__group">
        <summary>Shop <span class="mobile-nav__toggle">${icon('plus', { size: 18 })}</span></summary>
        <ul>
          <li><a href="${url.shop(b)}">All pieces <span>${ctx.products.length}</span></a></li>
          ${cats.map((c) => `<li><a href="${url.category(b, c.slug)}">${esc(c.name)} <span>${ctx.countByCategory[c.slug]}</span></a></li>`).join('')}
        </ul>
      </details>
      <a class="mobile-nav__link" href="${url.page(b, 'inspiration.html')}">Inspiration</a>
      <a class="mobile-nav__link" href="${url.page(b, 'bespoke.html')}">Bespoke</a>
      <a class="mobile-nav__link" href="${url.page(b, 'about.html')}">Our Story</a>
      <a class="mobile-nav__link" href="${url.page(b, 'contact.html')}">Contact</a>
    </nav>
    <div class="drawer__foot mobile-nav__contact">
      <a href="${waLink(ctx.site, 'Hello Vellora, I would like to know more about your collection.')}" target="_blank" rel="noopener">${icon('whatsapp', { size: 18 })} WhatsApp us</a>
      <a href="tel:${ctx.site.contact.phoneHref}">${icon('phone', { size: 18 })} ${esc(ctx.site.contact.phoneDisplay)}</a>
      <a href="mailto:${ctx.site.contact.email}">${icon('mail', { size: 18 })} ${esc(ctx.site.contact.email)}</a>
    </div>
  </div>
</dialog>`;
}

function searchDialog(ctx) {
  const b = ctx.base;
  const popular = ['sofa-sets', 'swings', 'dining-sets', 'fire-pits', 'daybeds', 'lighting'];
  return `<dialog class="search" id="search-dialog" aria-label="Search the collection" data-search>
  <div class="search__panel">
    <div class="container">
      <form class="search__form" role="search" action="${url.shop(b)}" data-search-form>
        ${icon('search', { size: 26, cls: 'search__icon' })}
        <label class="visually-hidden" for="search-input">Search pieces</label>
        <input class="search__input" id="search-input" name="q" type="search" placeholder="Search sofa sets, swings, lanterns…" autocomplete="off" enterkeyhint="search" data-search-input>
        <button class="icon-btn" type="button" aria-label="Close search" data-search-close>${icon('close', { size: 24 })}</button>
      </form>
      <div class="search__suggest" data-search-suggest>
        <p class="eyebrow">Popular searches</p>
        <ul class="chip-list">${popular
          .map((s) => `<li><a class="chip" href="${url.category(b, s)}">${esc(ctx.catBySlug[s].name)}</a></li>`)
          .join('')}</ul>
      </div>
      <p class="search__status visually-hidden" aria-live="polite" data-search-status></p>
      <div class="search__results" data-search-results></div>
    </div>
  </div>
</dialog>`;
}

function selectionDrawer(ctx) {
  return `<dialog class="drawer drawer--right" id="selection-drawer" aria-labelledby="selection-title" data-drawer>
  <div class="drawer__panel">
    <div class="drawer__head">
      <h2 class="drawer__title" id="selection-title">Your selection</h2>
      <button class="icon-btn" type="button" aria-label="Close your selection" data-drawer-close>${icon('close', { size: 24 })}</button>
    </div>
    <div class="drawer__body" data-selection-list></div>
    <div class="drawer__foot selection-foot" data-selection-foot hidden>
      <div class="selection-foot__total"><span>Indicative total</span><strong data-selection-total></strong></div>
      <p class="selection-foot__note">Send your selection for a personalised quote.</p>
      <a class="btn btn--primary btn--block" href="#" target="_blank" rel="noopener" data-selection-whatsapp>${icon('whatsapp', { size: 18 })} Request a quote on WhatsApp</a>
      <a class="btn btn--outline btn--block" href="#" data-selection-email>${icon('mail', { size: 18 })} Email my selection</a>
      <button class="selection-foot__clear" type="button" data-selection-clear>Clear selection</button>
    </div>
  </div>
</dialog>`;
}

function lightbox() {
  return `<dialog class="lightbox" id="lightbox" aria-label="Image viewer" data-lightbox>
  <figure class="lightbox__figure">
    <img class="lightbox__img" alt="" data-lightbox-img>
    <figcaption class="lightbox__caption"><span data-lightbox-caption></span> <a class="lightbox__link link-arrow" href="#" data-lightbox-link hidden>View this piece ${icon('arrowRight', { size: 16 })}</a></figcaption>
  </figure>
  <p class="lightbox__counter" data-lightbox-counter></p>
  <button class="lightbox__btn lightbox__btn--prev" type="button" aria-label="Previous image" data-lightbox-prev>${icon('chevronLeft', { size: 28 })}</button>
  <button class="lightbox__btn lightbox__btn--next" type="button" aria-label="Next image" data-lightbox-next>${icon('chevronRight', { size: 28 })}</button>
  <button class="lightbox__close" type="button" aria-label="Close image viewer" data-lightbox-close>${icon('close', { size: 26 })}</button>
</dialog>`;
}

export function dialogs(ctx) {
  const wa = waLink(ctx.site, 'Hello Vellora, I would like to know more about your collection.');
  return `${mobileMenu(ctx)}
${searchDialog(ctx)}
${selectionDrawer(ctx)}
${lightbox()}
<div class="toast-region" aria-live="polite" aria-atomic="true" data-toasts></div>
<a class="float-wa" href="${wa}" target="_blank" rel="noopener" aria-label="Chat with Vellora on WhatsApp (opens in a new tab)">${icon('whatsapp', { size: 24 })}<span class="float-wa__label" aria-hidden="true">Chat with us</span></a>`;
}

/* ---------------------------------------------------------------- Footer */

export function footer(ctx) {
  const b = ctx.base;
  const s = ctx.site;
  const socials = Object.entries(s.social)
    .filter(([k, v]) => !k.startsWith('_') && v)
    .map(([k, v]) => `<li><a class="icon-btn icon-btn--ring" href="${esc(v)}" target="_blank" rel="noopener" aria-label="Vellora on ${k[0].toUpperCase() + k.slice(1)}">${icon(k, { size: 18 })}</a></li>`)
    .join('');
  const shopCats = ['sofa-sets', 'dining-sets', 'lounge-sets', 'swings', 'daybeds', 'fire-pits', 'lighting'];
  return `<footer class="site-footer">
  <div class="container">
    <div class="site-footer__top">
      <div class="site-footer__brand">
        ${logo(b, { cls: 'logo--light' })}
        <p class="site-footer__tagline">The art of <em>open-air</em> living.</p>
        <p class="site-footer__about">Hand-woven outdoor furniture, made for every season.</p>
        ${socials ? `<ul class="site-footer__social">${socials}</ul>` : ''}
      </div>
      <nav class="site-footer__nav" aria-label="Footer">
        <div>
          <h2 class="site-footer__heading">Shop</h2>
          <ul>${shopCats.map((c) => `<li><a href="${url.category(b, c)}">${esc(ctx.catBySlug[c].name)}</a></li>`).join('')}
            <li><a href="${url.shop(b)}">All pieces</a></li></ul>
        </div>
        <div>
          <h2 class="site-footer__heading">Discover</h2>
          <ul>
            <li><a href="${url.page(b, 'inspiration.html')}">Inspiration</a></li>
            <li><a href="${url.page(b, 'bespoke.html')}">Bespoke &amp; made to measure</a></li>
            <li><a href="${url.page(b, 'about.html')}">Our story</a></li>
            <li><a href="${url.page(b, 'about.html#craft')}">Craft &amp; materials</a></li>
            <li><a href="${url.page(b, 'about.html#care')}">Care guide</a></li>
          </ul>
        </div>
        <div>
          <h2 class="site-footer__heading">Help</h2>
          <ul>
            <li><a href="${url.page(b, 'contact.html')}">Contact us</a></li>
            <li><a href="${url.page(b, 'contact.html#faq')}">FAQs</a></li>
            <li><a href="${url.page(b, 'bespoke.html#trade')}">Trade &amp; hospitality</a></li>
            <li><a href="${url.page(b, 'contact.html#enquiry')}">Book a consultation</a></li>
          </ul>
        </div>
        <div class="site-footer__visit">
          <h2 class="site-footer__heading">Visit &amp; talk</h2>
          <address>
            ${s.contact.addressLines.map((l) => `<span>${esc(l)}</span>`).join('')}
            <span class="site-footer__hours">${esc(s.contact.hours)}</span>
            <a href="tel:${s.contact.phoneHref}">${esc(s.contact.phoneDisplay)}</a>
            <a href="mailto:${s.contact.email}">${esc(s.contact.email)}</a>
          </address>
        </div>
      </nav>
    </div>
    <div class="site-footer__bottom">
      <p>© ${ctx.year} ${esc(s.name)}. All rights reserved.</p>
      <p><a href="${url.page(b, 'contact.html#faq')}">Delivery &amp; care</a><span aria-hidden="true"> · </span><a href="${url.page(b, 'contact.html')}">Get in touch</a></p>
    </div>
  </div>
  <p class="site-footer__wordmark" aria-hidden="true">Vellora</p>
</footer>`;
}

/* ---------------------------------------------------------------- Bits */

export function sectionHead({ eyebrow = '', title, text = '', link = null, align = 'split', id = '' }) {
  return `<div class="${cx('section-head', align === 'center' && 'section-head--center')}">
    <div class="section-head__copy">
      ${eyebrow ? `<p class="eyebrow reveal">${eyebrow}</p>` : ''}
      <h2 class="section-title reveal"${id ? ` id="${id}"` : ''} style="--d:1">${title}</h2>
      ${text ? `<p class="section-lede reveal" style="--d:2">${text}</p>` : ''}
    </div>
    ${link ? `<a class="link-arrow reveal" style="--d:2" href="${link.href}">${link.label} ${icon('arrowRight', { size: 16 })}</a>` : ''}
  </div>`;
}

export function breadcrumb(items) {
  return `<nav class="breadcrumb" aria-label="Breadcrumb"><ol>${items
    .map((it, i) =>
      i === items.length - 1 || !it.href
        ? `<li><span aria-current="page">${esc(it.label)}</span></li>`
        : `<li><a href="${it.href}">${esc(it.label)}</a></li>`,
    )
    .join('')}</ol></nav>`;
}

/**
 * Product card. opts: heading level, sizes, eager (first row), extra classes.
 */
export function productCard(ctx, p, { level = 3, sizes = '(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw', eager = false, cls = '', order = 0 } = {}) {
  const b = ctx.base;
  const v1 = ctx.images.variants(`products/${p.images[0].src}`);
  const v2 = p.images[1] ? ctx.images.variants(`products/${p.images[1].src}`) : null;
  const h = `h${level}`;
  const data = [
    `data-slug="${p.slug}"`,
    `data-category="${p.category}"`,
    `data-price="${p.price}"`,
    `data-material="${p.material}"`,
    `data-seats="${p.seats ?? ''}"`,
    `data-spaces="${p.spaces.join(' ')}"`,
    `data-name="${esc(`${p.name} ${p.type} ${p.subtitle} ${ctx.catBySlug[p.category].name} ${p.materialLabel} ${p.colour || ''} ${p.finishes.join(' ')}`.toLowerCase())}"`,
    `data-order="${order}"`,
    `data-featured="${p.featured ? 1 : 0}"`,
  ].join(' ');
  return `<article class="${cx('card', cls)}" data-product-card ${data}>
  <div class="card__media">
    ${img(b, v1, { alt: `${p.name} ${p.type} — ${p.subtitle}`, sizes, cls: 'card__img', loading: eager ? 'eager' : 'lazy', fallback: 480 })}
    ${v2 ? img(b, v2, { alt: '', sizes, cls: 'card__img card__img--alt', fallback: 480 }) : ''}
    ${p.featured ? '<span class="badge">Signature</span>' : ''}
  </div>
  <button class="card__save" type="button" aria-pressed="false" aria-label="Save ${esc(p.name)} ${esc(p.type)} to your selection" data-save="${p.slug}">${icon('heart', { size: 20 })}</button>
  <div class="card__body">
    <p class="card__type">${esc(p.type)}</p>
    <${h} class="card__title"><a class="card__link" href="${url.product(b, p.slug)}">${esc(p.name)}<span class="visually-hidden"> ${esc(p.type)}</span></a></${h}>
    <p class="card__subtitle">${esc(p.subtitle)}</p>
    <p class="card__price">${priceLabel(ctx, p)}</p>
  </div>
</article>`;
}

/** Rail (horizontal scroller) with prev/next controls. */
export function rail({ id, label, items, cls = '' }) {
  return `<div class="${cx('rail', cls)}" data-rail>
  <div class="rail__track" id="${id}" role="region" aria-label="${esc(label)}" tabindex="0" data-rail-track>
    ${items}
  </div>
  <div class="rail__controls">
    <button class="icon-btn icon-btn--ring" type="button" aria-label="Scroll ${esc(label)} back" aria-controls="${id}" data-rail-prev>${icon('arrowLeft', { size: 20 })}</button>
    <button class="icon-btn icon-btn--ring" type="button" aria-label="Scroll ${esc(label)} forward" aria-controls="${id}" data-rail-next>${icon('arrowRight', { size: 20 })}</button>
  </div>
</div>`;
}

export function swatch(name, { size = 'md' } = {}) {
  return `<span class="swatch swatch--${size}" style="${swatchStyle(name)}" aria-hidden="true"></span>`;
}
