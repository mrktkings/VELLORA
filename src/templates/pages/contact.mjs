import { esc } from '../lib.mjs';
import { icon } from '../icons.mjs';
import { url, waLink } from '../partials.mjs';
import { pageHeader, portrait, enquiryForm, breadcrumbLd, organizationLd } from '../components.mjs';

const FAQ = (b) => [
  [
    'Do you deliver across India?',
    'Yes. Delivery cost and timing are in your quote.',
  ],
  [
    'Can I change the size, colour or fabric of a piece?',
    `Yes, most designs can be tailored. <a class="link-underline" href="${url.page(b, 'bespoke.html')}">About bespoke</a>.`,
  ],
  [
    'Are the prices on the website final?',
    'No, they are indicative. Your quote includes delivery and customisation.',
  ],
  [
    'Can the furniture stay outdoors through the monsoon?',
    'Yes. Use breathable covers in heavy rain and keep cushions indoors.',
  ],
  [
    'How do I care for rope and rattan?',
    `Brush it down and rinse with mild soap. See the <a class="link-underline" href="${url.page(b, 'about.html#care')}">care guide</a>.`,
  ],
  [
    'Can I see the furniture before I order?',
    'Yes, by appointment. Message us to book.',
  ],
  [
    'Do you work with architects, designers and hotels?',
    `Yes. <a class="link-underline" href="${url.page(b, 'bespoke.html#trade')}">Trade &amp; hospitality</a>.`,
  ],
];

export function contactPage(ctx) {
  const b = ctx.base;
  const c = ctx.site.contact;
  const cards = [
    { ic: 'whatsapp', t: 'WhatsApp', d: 'The quickest way to reach us.', href: waLink(ctx.site, 'Hello Vellora, I have a question.'), label: 'Start a chat', ext: true },
    { ic: 'phone', t: 'Call', d: esc(c.phoneDisplay), href: `tel:${c.phoneHref}`, label: 'Call us' },
    { ic: 'mail', t: 'Email', d: esc(c.email), href: `mailto:${c.email}`, label: 'Write to us' },
    { ic: 'mapPin', t: 'Visit', d: `${c.addressLines.map(esc).join('<br>')}<br><span class="contact-card__muted">${esc(c.hours)}</span>`, href: waLink(ctx.site, 'Hello Vellora, I would like to book a visit.'), label: 'Book a visit', ext: true },
  ];
  const faq = FAQ(b)
    .map(
      ([q, a], i) => `<details class="accordion__item"${i === 0 ? ' open' : ''}>
        <summary>${esc(q)} <span class="accordion__icon">${icon('plus', { size: 18 })}</span></summary>
        <div class="accordion__body"><p>${a}</p></div>
      </details>`,
    )
    .join('');
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ(b).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '') } })),
  };

  const body = `${pageHeader(ctx, {
    crumbs: [{ label: 'Home', href: url.home(b) }, { label: 'Contact' }],
    eyebrow: 'Contact',
    title: 'Let’s create your <em>outdoor room</em>',
    text: 'WhatsApp, call, email or enquire below.',
  })}
<section class="section section--flush-top" aria-label="Ways to reach us">
  <div class="container">
    <ul class="contact-cards">${cards
      .map(
        (k, i) => `<li class="contact-card reveal" style="--d:${i}">
        <span class="contact-card__icon">${icon(k.ic, { size: 24 })}</span>
        <h2 class="contact-card__title">${k.t}</h2>
        <p class="contact-card__text">${k.d}</p>
        <a class="link-arrow contact-card__link" href="${k.href}"${k.ext ? ' target="_blank" rel="noopener"' : ''}>${k.label} ${icon('arrowRight', { size: 16 })}</a>
      </li>`,
      )
      .join('')}</ul>
  </div>
</section>
<section class="section section--linen enquiry-section" id="enquiry" aria-label="Enquiry form">
  <div class="container enquiry-section__grid">
    <div class="enquiry-section__aside">
      <div class="enquiry-section__media">${portrait(ctx, 'poolside', { alt: 'Rope-woven sun lounger beside a villa pool', sizes: '(min-width: 1024px) 34vw, 100vw' })}</div>
      <h2 class="enquiry-section__title">What helps us help you</h2>
      <ul class="tick-list">
        <li>${icon('check', { size: 18 })} A photo or two of your space</li>
        <li>${icon('check', { size: 18 })} Rough measurements, if you have them</li>
        <li>${icon('check', { size: 18 })} Pieces you like from the collection</li>
        <li>${icon('check', { size: 18 })} Your city and an ideal timeline</li>
      </ul>
    </div>
    ${enquiryForm(ctx, { id: 'contact-form', heading: 'Send an enquiry', topic: 'consultation' })}
  </div>
</section>
<section class="section faq" id="faq" aria-labelledby="faq-title">
  <div class="container faq__grid">
    <div class="faq__head">
      <p class="eyebrow">Questions</p>
      <h2 class="section-title" id="faq-title">Frequently <em>asked</em></h2>
      <p class="section-lede">Can’t find what you need? <a class="link-underline" href="${waLink(ctx.site, 'Hello Vellora, I have a question.')}" target="_blank" rel="noopener">Message us on WhatsApp</a>.</p>
    </div>
    <div class="accordion accordion--faq">${faq}</div>
  </div>
</section>`;

  return {
    name: 'contact',
    path: 'contact.html',
    title: `Contact & Design Consultations | ${ctx.site.name}`,
    description: 'Talk to Vellora Luxury Living about outdoor furniture for your terrace, garden or poolside. WhatsApp, call, email or book a design consultation.',
    jsonld: [organizationLd(ctx), breadcrumbLd(ctx, [{ label: 'Home', path: 'index.html' }, { label: 'Contact', path: 'contact.html' }]), faqLd],
    body,
  };
}
