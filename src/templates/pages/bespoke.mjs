import { esc, img } from '../lib.mjs';
import { icon } from '../icons.mjs';
import { url, waLink, sectionHead } from '../partials.mjs';
import { bannerHero, heroPreload, colourway, enquiryForm, breadcrumbLd, organizationLd } from '../components.mjs';

const TAILOR = [
  ['ruler', 'Size & configuration', 'Longer, wider, more seats.'],
  ['weave', 'Weave & rope colour', 'Your colour, your pattern.'],
  ['palette', 'Frame finish', 'A finish to suit your scheme.'],
  ['layers', 'Cushions & fabrics', 'Outdoor fabrics, cut to size.'],
  ['sun', 'Shade & ambience', 'Gazebos, lanterns, fire pits.'],
  ['building', 'Hospitality quantities', 'Hotels, resorts and cafés.'],
];

const STEPS = [
  ['Consult', 'Share photos of your space.'],
  ['Design & quote', 'Pieces, sizes and a clear quote.'],
  ['Handcraft', 'Woven by hand to your spec.'],
  ['Deliver', 'To your door, across India.'],
];

const MATERIALS = [
  ['All-weather rope', 'UV, water and fade resistant.'],
  ['PE rattan', 'The warmth of cane, built for weather.'],
  ['Teak', 'Ages to silver, or oil to keep its tone.'],
  ['Powder-coated frames', 'Rust-resistant metal.'],
  ['Outdoor fabrics & foam', 'Made for outdoor use.'],
];

export function bespokePage(ctx) {
  const b = ctx.base;
  const matImg = ctx.images.variants('products/outlee-lounge-set/4');
  const body = `${bannerHero(ctx, {
    image: 'terrace-golden-hour',
    eyebrow: 'Bespoke',
    title: 'Made to measure, <em>made yours</em>.',
    text: 'Your size, weave, finish and fabric.',
    crumbs: [{ label: 'Home', href: url.home(b) }, { label: 'Bespoke' }],
    actions: `<a class="btn btn--light" href="#enquiry">Book a design consultation</a><a class="btn btn--ghost-light" href="${waLink(ctx.site, 'Hello Vellora, I would like to discuss a bespoke piece.')}" target="_blank" rel="noopener">${icon('whatsapp', { size: 18 })} Enquire on WhatsApp</a>`,
  })}
<section class="section" aria-labelledby="tailor-title">
  <div class="container">
    ${sectionHead({ eyebrow: 'What you can tailor', title: 'Every detail, <em>considered</em>', id: 'tailor-title' })}
    <ul class="feature-grid">${TAILOR.map(([ic, t, d], i) => `<li class="feature reveal" style="--d:${i % 3}"><span class="feature__icon">${icon(ic, { size: 28 })}</span><h3 class="feature__title">${esc(t)}</h3><p>${esc(d)}</p></li>`).join('')}</ul>
  </div>
</section>
<section class="section section--linen" aria-labelledby="colourway-title">
  <div class="container bespoke-teaser__grid">
    <div class="bespoke-teaser__copy">
      <p class="eyebrow reveal">Colourways</p>
      <h2 class="section-title reveal" style="--d:1" id="colourway-title">One design, <em>many moods</em>.</h2>
      <a class="btn btn--outline reveal" style="--d:3" href="#enquiry">Ask about colours</a>
    </div>
    <div class="reveal" style="--d:2">${colourway(ctx, { slug: 'kanto-sofa-set', shots: [[1, 'Beige'], [2, 'Grey'], [3, 'Black'], [4, 'Green & White']], id: 'kanto-bespoke' })}</div>
  </div>
</section>
<section class="section process" aria-labelledby="process-title">
  <div class="container">
    ${sectionHead({ eyebrow: 'How it works', title: 'From first idea to <em>first evening</em>', id: 'process-title' })}
    <ol class="steps">${STEPS.map(([t, d], i) => `<li class="step reveal" style="--d:${i}"><span class="step__num" aria-hidden="true">0${i + 1}</span><h3 class="step__title">${t}</h3><p>${d}</p></li>`).join('')}</ol>
  </div>
</section>
<section class="section section--linen" aria-labelledby="materials-title">
  <div class="container split">
    <div class="split__media reveal">${img(b, matImg, { alt: 'Hand-woven rope lounge chairs with deep cushions', sizes: '(min-width: 1024px) 45vw, 100vw' })}</div>
    <div class="split__copy">
      <p class="eyebrow reveal">Materials library</p>
      <h2 class="section-title reveal" style="--d:1" id="materials-title">Chosen for <em>sun and monsoon</em></h2>
      <dl class="materials materials--list reveal" style="--d:2">${MATERIALS.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>
    </div>
  </div>
</section>
<section class="section trade trade--page" id="trade" aria-labelledby="trade-page-title">
  <div class="container trade__grid">
    <div class="trade__copy">
      <p class="eyebrow reveal">Trade &amp; hospitality</p>
      <h2 class="section-title reveal" style="--d:1" id="trade-page-title">Partner with <em>Vellora</em>.</h2>
      <p class="section-lede reveal" style="--d:2">From a villa terrace to a resort pool deck.</p>
      <div class="btn-row reveal" style="--d:3">
        <a class="btn btn--primary" href="mailto:${ctx.site.contact.email}?subject=${encodeURIComponent('Trade enquiry')}">${icon('mail', { size: 18 })} Email us your brief</a>
        <a class="btn btn--outline" href="${waLink(ctx.site, 'Hello Vellora, I would like to discuss a trade or hospitality project.')}" target="_blank" rel="noopener">${icon('whatsapp', { size: 18 })} WhatsApp</a>
      </div>
    </div>
    <ul class="trade__points">
      <li class="reveal" style="--d:1">${icon('compass', { size: 26 })}<h3>Custom specifications</h3><p>Built to your drawings.</p></li>
      <li class="reveal" style="--d:2">${icon('package', { size: 26 })}<h3>Consolidated quotes</h3><p>One quote, clear line items.</p></li>
      <li class="reveal" style="--d:3">${icon('truck', { size: 26 })}<h3>Planned delivery</h3><p>Timed to your site.</p></li>
    </ul>
  </div>
</section>
<section class="section enquiry-section" id="enquiry" aria-label="Bespoke enquiry">
  <div class="container enquiry-section__grid">
    <div class="enquiry-section__aside">
      <p class="eyebrow">Start a conversation</p>
      <h2 class="section-title">Tell us what you <em>have in mind</em></h2>
      <p class="section-lede">A designer will reply with ideas.</p>
      <ul class="contact-list">
        <li><a href="${waLink(ctx.site, 'Hello Vellora, I would like to discuss a bespoke piece.')}" target="_blank" rel="noopener">${icon('whatsapp', { size: 20 })} WhatsApp us</a></li>
        <li><a href="tel:${ctx.site.contact.phoneHref}">${icon('phone', { size: 20 })} ${esc(ctx.site.contact.phoneDisplay)}</a></li>
        <li><a href="mailto:${ctx.site.contact.email}">${icon('mail', { size: 20 })} ${esc(ctx.site.contact.email)}</a></li>
      </ul>
    </div>
    ${enquiryForm(ctx, { id: 'bespoke-form', heading: 'Bespoke enquiry', topic: 'bespoke' })}
  </div>
</section>`;

  return {
    name: 'bespoke',
    path: 'bespoke.html',
    overlay: true,
    title: `Bespoke & Made-to-Measure Outdoor Furniture | ${ctx.site.name}`,
    description: 'Tailor Vellora outdoor furniture to your space: sizes, configurations, rope and rattan colours, frame finishes and fabrics. Trade and hospitality projects welcome.',
    preload: heroPreload(ctx, 'terrace-golden-hour'),
    jsonld: [organizationLd(ctx), breadcrumbLd(ctx, [{ label: 'Home', path: 'index.html' }, { label: 'Bespoke', path: 'bespoke.html' }])],
    body,
  };
}
