import { esc, img } from '../lib.mjs';
import { icon } from '../icons.mjs';
import { url, sectionHead } from '../partials.mjs';
import { bannerHero, heroPreload, consultBand, breadcrumbLd, organizationLd } from '../components.mjs';

const VALUES = [
  ['weave', 'Craft by hand', 'Every strand, woven by hand.'],
  ['sun', 'Built for weather', 'Sun, monsoon and sea air.'],
  ['home', 'Designed for living', 'Deep seats, soft cushions.'],
  ['ruler', 'Made to measure', 'Sized to your space.'],
];

const STAGES = [
  ['The frame', 'Powder-coated metal or solid teak.'],
  ['The weave', 'Rope or rattan, woven by hand.'],
  ['The finish', 'Every edge finished by hand.'],
  ['The comfort', 'Outdoor cushions to match.'],
];

const CARE = [
  ['weave', 'Rope', 'Brush off dust. Rinse with mild soap. No bleach.'],
  ['layers', 'PE rattan', 'Wipe or rinse with mild soap. No pressure washers.'],
  ['leaf', 'Teak', 'Oil once or twice a year to keep its tone.'],
  ['shield', 'Metal frames', 'Wipe clean. Touch up chips quickly.'],
  ['droplet', 'Cushions & fabrics', 'Spot-clean. Store dry when not in use.'],
  ['sun', 'Through the monsoon', 'Use breathable covers. Avoid standing water.'],
];

export function aboutPage(ctx) {
  const b = ctx.base;
  const craftImg = ctx.images.variants('products/areo-lounge-set/4');
  const body = `${bannerHero(ctx, {
    image: 'mediterranean',
    eyebrow: 'Our story',
    title: 'Made for the way India lives <em>outdoors</em>.',
    text: 'Hand-woven. Made for every season.',
    crumbs: [{ label: 'Home', href: url.home(b) }, { label: 'Our Story' }],
  })}
<section class="section story" aria-labelledby="story-title">
  <div class="container story__grid">
    <h2 class="story__statement reveal" id="story-title">The spaces outside our homes deserve the same care as the rooms <em>inside them</em>.</h2>
    <div class="story__body reveal" style="--d:1">
      <p>We design outdoor furniture like interiors, then build it to live outside. Woven by hand, tailored to your space.</p>
    </div>
  </div>
</section>
<section class="section section--linen" aria-labelledby="values-title">
  <div class="container">
    ${sectionHead({ eyebrow: 'What we believe', title: 'Four things we <em>never compromise</em>', id: 'values-title' })}
    <ul class="feature-grid feature-grid--4">${VALUES.map(([ic, t, d], i) => `<li class="feature reveal" style="--d:${i}"><span class="feature__icon">${icon(ic, { size: 28 })}</span><h3 class="feature__title">${esc(t)}</h3><p>${esc(d)}</p></li>`).join('')}</ul>
  </div>
</section>
<section class="section" id="craft" aria-labelledby="craft-page-title">
  <div class="container split split--reverse">
    <div class="split__media reveal">${img(b, craftImg, { alt: 'Areo rope lounge chairs with woven backs and blue cushions', sizes: '(min-width: 1024px) 45vw, 100vw' })}</div>
    <div class="split__copy">
      <p class="eyebrow reveal">Craft &amp; materials</p>
      <h2 class="section-title reveal" style="--d:1" id="craft-page-title">How a Vellora piece <em>comes together</em></h2>
      <ol class="stages reveal" style="--d:2">${STAGES.map(([t, d], i) => `<li><span class="stages__num" aria-hidden="true">0${i + 1}</span><div><h3>${t}</h3><p>${d}</p></div></li>`).join('')}</ol>
    </div>
  </div>
</section>
<section class="section section--linen care" id="care" aria-labelledby="care-title">
  <div class="container">
    ${sectionHead({ eyebrow: 'Care guide', title: 'A little care, <em>many seasons</em>', id: 'care-title' })}
    <ul class="care-grid">${CARE.map(([ic, t, d], i) => `<li class="care-card reveal" style="--d:${i % 3}">${icon(ic, { size: 26 })}<h3>${esc(t)}</h3><p>${esc(d)}</p></li>`).join('')}</ul>
    <p class="care__note">Questions? <a class="link-underline" href="${url.page(b, 'contact.html')}">Ask us</a>.</p>
  </div>
</section>
${consultBand(ctx, { id: 'about-cta' })}`;

  return {
    name: 'about',
    path: 'about.html',
    overlay: true,
    title: `Our Story — Hand-woven Outdoor Furniture | ${ctx.site.name}`,
    description: 'Vellora Luxury Living designs hand-woven outdoor furniture for Indian homes and hospitality: our approach, our craft and materials, and how to care for your pieces.',
    preload: heroPreload(ctx, 'mediterranean'),
    jsonld: [organizationLd(ctx), breadcrumbLd(ctx, [{ label: 'Home', path: 'index.html' }, { label: 'Our Story', path: 'about.html' }])],
    body,
  };
}
