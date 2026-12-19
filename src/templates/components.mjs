// Larger shared sections used by several pages.
import { esc, img, srcset, pickFile, cx, money } from './lib.mjs';
import { icon } from './icons.mjs';
import { url, waLink, swatch, breadcrumb } from './partials.mjs';

/** <picture> with a portrait crop for phones (hero images have -m720/-m1080 variants). */
export function artDirected(ctx, name, { alt = '', priority = false, cls = '', sizes = '100vw' } = {}) {
  const b = ctx.base;
  const d = ctx.images.variants(`hero/${name}`);
  const m = ctx.images.variants(`hero/${name}@m`);
  return `<picture>
      <source media="(max-width: 767px)" srcset="${srcset(b, m)}" sizes="100vw" width="${m.width}" height="${m.height}">
      ${img(b, d, { alt, sizes, cls, priority, loading: priority ? 'eager' : 'lazy', fallback: 1280 })}
    </picture>`;
}

/** Portrait (2:3) crop of a hero image at every screen size. */
export function portrait(ctx, name, { alt = '', sizes = '(min-width: 1024px) 40vw, 100vw', cls = '' } = {}) {
  return img(ctx.base, ctx.images.variants(`hero/${name}@m`), { alt, sizes, cls, fallback: 720 });
}

export function heroPreload(ctx, name) {
  const b = ctx.base;
  return [
    { srcset: srcset(b, ctx.images.variants(`hero/${name}@m`)), sizes: '100vw', media: '(max-width: 767px)' },
    { srcset: srcset(b, ctx.images.variants(`hero/${name}`)), sizes: '100vw', media: '(min-width: 768px)' },
  ];
}

export function promiseList(ctx, { cls = '', items = ctx.site.promises } = {}) {
  return `<ul class="${cx('promises', cls)}">${items
    .map(
      (p, i) => `<li class="promise reveal" style="--d:${i}">
        <span class="promise__icon">${icon(p.icon, { size: 26 })}</span>
        <div><h3 class="promise__title">${esc(p.title)}</h3><p class="promise__text">${esc(p.text)}</p></div>
      </li>`,
    )
    .join('')}</ul>`;
}

/** Full-bleed image band with a call to action. */
export function ctaBand(ctx, { image = 'dining-pergola', eyebrow = 'Design consultation', title, text, primary, secondary, id = 'cta-band' }) {
  return `<section class="cta-band" aria-labelledby="${id}">
  <div class="cta-band__media">${artDirected(ctx, image, { alt: '' })}</div>
  <div class="container cta-band__inner">
    <p class="eyebrow eyebrow--light reveal">${eyebrow}</p>
    <h2 class="cta-band__title reveal" style="--d:1" id="${id}">${title}</h2>
    ${text ? `<p class="cta-band__text reveal" style="--d:2">${text}</p>` : ''}
    <div class="btn-row reveal" style="--d:3">
      ${primary ? `<a class="btn btn--light" href="${primary.href}"${primary.external ? ' target="_blank" rel="noopener"' : ''}>${primary.icon ? icon(primary.icon, { size: 18 }) : ''}${primary.label}</a>` : ''}
      ${secondary ? `<a class="btn btn--ghost-light" href="${secondary.href}">${secondary.label}</a>` : ''}
    </div>
  </div>
</section>`;
}

export function consultBand(ctx, opts = {}) {
  return ctaBand(ctx, {
    title: opts.title || 'Let’s design your <em>outdoor room</em>.',
    text:
      opts.text ||
      'Send a photo of your space. We’ll suggest what fits.',
    image: opts.image || 'dining-pergola',
    primary: {
      href: waLink(ctx.site, 'Hello Vellora, I would like help choosing outdoor furniture for my space.'),
      label: 'Enquire on WhatsApp',
      icon: 'whatsapp',
      external: true,
    },
    secondary: { href: url.page(ctx.base, 'contact.html#enquiry'), label: 'Book a design consultation' },
    id: opts.id || 'consult-title',
  });
}

/**
 * Colourway viewer: one product photographed in several finishes.
 * shots: [[imageIndex, 'Finish name'], ...]
 */
export function colourway(ctx, { slug, shots, id = 'colourway', note = '' }) {
  const b = ctx.base;
  const p = ctx.productBySlug[slug];
  const images = shots
    .map(([k, name], i) => {
      const v = ctx.images.variants(`products/${slug}/${k}`);
      return img(b, v, {
        alt: i === 0 ? `${p.name} ${p.type} in ${name}` : '',
        sizes: '(min-width: 1024px) 50vw, 100vw',
        cls: cx('colourway__img', i === 0 && 'is-active'),
        attrs: `data-colourway-img="${i}"${i ? ' aria-hidden="true"' : ''}`,
      });
    })
    .join('');
  const radios = shots
    .map(
      ([, name], i) => `<label class="swatch-option">
          <input type="radio" name="${id}" value="${i}" data-alt="${esc(`${p.name} ${p.type} in ${name}`)}"${i === 0 ? ' checked' : ''}>
          ${swatch(name, { size: 'lg' })}<span class="swatch-option__label">${esc(name)}</span>
        </label>`,
    )
    .join('');
  return `<div class="colourway" data-colourway>
    <div class="colourway__stage">${images}</div>
    <fieldset class="colourway__picker">
      <legend class="colourway__legend"><span class="eyebrow">${esc(p.name)} ${esc(p.type)}</span> <span class="colourway__current" data-colourway-current aria-live="polite">${esc(shots[0][1])}</span></legend>
      <div class="swatch-row">${radios}</div>
      ${note ? `<p class="colourway__note">${note}</p>` : ''}
      <a class="link-arrow" href="${url.product(b, slug)}">View the ${esc(p.name)} ${esc(p.type.toLowerCase())} ${icon('arrowRight', { size: 16 })}</a>
    </fieldset>
  </div>`;
}

/** Text-only page header with breadcrumb. */
export function pageHeader(ctx, { crumbs, eyebrow = '', title, text = '', aside = '', cls = '', titleId = '' }) {
  return `<header class="${cx('page-header', cls)}">
  <div class="container">
    ${crumbs ? breadcrumb(crumbs) : ''}
    <div class="page-header__grid">
      <div class="page-header__copy">
        ${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ''}
        <h1 class="page-title"${titleId ? ` id="${titleId}"` : ''}>${title}</h1>
        ${text ? `<p class="page-lede">${text}</p>` : ''}
      </div>
      ${aside ? `<div class="page-header__aside">${aside}</div>` : ''}
    </div>
  </div>
</header>`;
}

/** Image banner with overlaid title (used on About and Bespoke). */
export function bannerHero(ctx, { image, eyebrow, title, text, crumbs, actions = '' }) {
  return `<section class="banner-hero" aria-labelledby="page-title">
  <div class="banner-hero__media">${artDirected(ctx, image, { alt: '', priority: true })}</div>
  <div class="container banner-hero__inner">
    ${crumbs ? breadcrumb(crumbs).replace('class="breadcrumb"', 'class="breadcrumb breadcrumb--light"') : ''}
    <div class="banner-hero__copy">
      <p class="eyebrow eyebrow--light">${eyebrow}</p>
      <h1 class="banner-hero__title" id="page-title">${title}</h1>
      ${text ? `<p class="banner-hero__text">${text}</p>` : ''}
      ${actions ? `<div class="btn-row">${actions}</div>` : ''}
    </div>
  </div>
</section>`;
}

/** Enquiry form: composes a WhatsApp message or an email. Nothing is sent to a server. */
export function enquiryForm(ctx, { id = 'enquiry-form', heading = 'Tell us about your space', intro = '', topic = 'consultation' } = {}) {
  const f = (name) => `${id}-${name}`;
  return `<form class="enquiry-form" id="${id}" novalidate data-enquiry data-topic="${topic}">
  <div class="enquiry-form__head">
    <h2 class="enquiry-form__title">${heading}</h2>
    ${intro ? `<p class="enquiry-form__intro">${intro}</p>` : ''}
    <p class="enquiry-form__required">Fields marked <span aria-hidden="true">*</span><span class="visually-hidden">with an asterisk</span> are required.</p>
  </div>
  <div class="form-error-summary" role="alert" tabindex="-1" data-error-summary hidden>
    <p class="form-error-summary__title">Please check the following:</p>
    <ul></ul>
  </div>
  <div class="form-grid">
    <div class="field">
      <label for="${f('name')}">Your name <span aria-hidden="true">*</span></label>
      <input id="${f('name')}" name="name" type="text" autocomplete="name" required aria-describedby="${f('name')}-error">
      <p class="field__error" id="${f('name')}-error" data-error-for="name"></p>
    </div>
    <div class="field">
      <label for="${f('phone')}">Phone or WhatsApp <span aria-hidden="true">*</span></label>
      <input id="${f('phone')}" name="phone" type="tel" autocomplete="tel" inputmode="tel" required aria-describedby="${f('phone')}-hint ${f('phone')}-error">
      <p class="field__hint" id="${f('phone')}-hint">Include your country code if you are outside India.</p>
      <p class="field__error" id="${f('phone')}-error" data-error-for="phone"></p>
    </div>
    <div class="field">
      <label for="${f('email')}">Email</label>
      <input id="${f('email')}" name="email" type="email" autocomplete="email" aria-describedby="${f('email')}-error">
      <p class="field__error" id="${f('email')}-error" data-error-for="email"></p>
    </div>
    <div class="field">
      <label for="${f('city')}">City</label>
      <input id="${f('city')}" name="city" type="text" autocomplete="address-level2">
    </div>
    <div class="field field--full">
      <label for="${f('space')}">Your project</label>
      <div class="select">
        <select id="${f('space')}" name="space">
          <option value="">Choose one</option>
          <option>Terrace or balcony</option>
          <option>Garden or lawn</option>
          <option>Poolside</option>
          <option>Villa or farmhouse</option>
          <option>Hotel, resort or restaurant</option>
          <option>Architect or interior designer project</option>
          <option>Something else</option>
        </select>
        ${icon('chevronDown', { size: 18 })}
      </div>
    </div>
    <div class="field field--full">
      <label for="${f('message')}">How can we help? <span aria-hidden="true">*</span></label>
      <textarea id="${f('message')}" name="message" rows="5" required aria-describedby="${f('message')}-hint ${f('message')}-error" data-prefill-message></textarea>
      <p class="field__hint" id="${f('message')}-hint">Pieces you like, the size of your space, colours or a timeline — anything helps.</p>
      <p class="field__error" id="${f('message')}-error" data-error-for="message"></p>
    </div>
  </div>
  ${ctx.supabase ? `<div class="enquiry-form__trap" aria-hidden="true"><label for="${f('website')}">Leave this field empty</label><input id="${f('website')}" name="website" type="text" tabindex="-1" autocomplete="off"></div>` : ''}
  <div class="enquiry-form__actions">
    <button class="btn btn--primary" type="submit" name="via" value="whatsapp">${icon('whatsapp', { size: 18 })} Send on WhatsApp</button>
    <button class="btn btn--outline" type="submit" name="via" value="email">${icon('mail', { size: 18 })} Send by email</button>
  </div>
  <p class="enquiry-form__privacy">${
    ctx.supabase
      ? 'Your message opens in WhatsApp or your email app, ready to send, and we keep a copy so we can follow up. We use your details only to reply to your enquiry.'
      : 'Your message opens in WhatsApp or your email app, ready to send. We use your details only to reply to your enquiry.'
  }</p>
</form>`;
}

/* ---------------------------------------------------------------- JSON-LD */

export function organizationLd(ctx) {
  const s = ctx.site;
  const sameAs = Object.entries(s.social)
    .filter(([k, v]) => !k.startsWith('_') && v)
    .map(([, v]) => v);
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${s.url}/#organization`,
    name: s.name,
    url: `${s.url}/`,
    logo: `${s.url}/assets/img/logo.png`,
    email: s.contact.email,
    description: s.description,
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function websiteLd(ctx) {
  const s = ctx.site;
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${s.url}/#website`,
    name: s.name,
    url: `${s.url}/`,
    publisher: { '@id': `${s.url}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${s.url}/shop.html?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function breadcrumbLd(ctx, items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.label,
      item: `${ctx.site.url}/${it.path === 'index.html' ? '' : it.path}`,
    })),
  };
}

export function productLd(ctx, p) {
  const s = ctx.site;
  const images = p.images.map((im) => `${s.url}/assets/images/${pickFile(ctx.images.variants(`products/${im.src}`), 1280)}`);
  const o = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${p.name} ${p.type}`,
    description: p.description,
    image: images,
    sku: p.slug,
    category: ctx.catBySlug[p.category].name,
    material: p.materialLabel,
    brand: { '@type': 'Brand', name: s.name },
    url: `${s.url}/products/${p.slug}.html`,
  };
  if (p.finishes.length) o.color = p.finishes.join(', ');
  else if (p.colour) o.color = p.colour;
  if (s.showPrices) {
    o.offers = {
      '@type': 'Offer',
      priceCurrency: s.currency,
      price: String(p.price),
      availability: s.schemaAvailability,
      url: `${s.url}/products/${p.slug}.html`,
      seller: { '@id': `${s.url}/#organization` },
    };
  }
  return o;
}

export { money };
