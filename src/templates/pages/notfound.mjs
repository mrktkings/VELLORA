import { esc } from '../lib.mjs';
import { icon } from '../icons.mjs';
import { url, productCard } from '../partials.mjs';

export function notFoundPage(ctx) {
  const b = ctx.base;
  const picks = ['polari-sofa-set', 'mazzi-swing', 'faustino-dining-set', 'glow-orb-fire-pit'].map((s) => ctx.productBySlug[s]);
  const body = `<section class="section notfound" aria-labelledby="nf-title">
  <div class="container notfound__inner">
    <p class="eyebrow">Page not found</p>
    <h1 class="page-title" id="nf-title">This page has wandered <em>outdoors</em>.</h1>
    <p class="page-lede">This page has moved or no longer exists.</p>
    <div class="btn-row">
      <a class="btn btn--primary" href="${url.shop(b)}">Explore the collection</a>
      <button class="btn btn--outline" type="button" data-search-open>${icon('search', { size: 18 })} Search</button>
      <a class="btn btn--outline" href="${url.home(b)}">Back to home</a>
    </div>
  </div>
  <div class="container">
    <h2 class="section-title section-title--sm notfound__sub">Popular pieces</h2>
    <div class="product-grid product-grid--4">${picks.map((p) => productCard(ctx, p, { level: 3 })).join('')}</div>
  </div>
</section>`;
  return {
    name: 'notfound',
    path: '404.html',
    title: `Page not found | ${ctx.site.name}`,
    description: 'The page you were looking for could not be found.',
    noindex: true,
    body,
  };
}
