// Regenerate only the static buyer pages in this preview.
import { readFileSync, writeFileSync } from 'node:fs';
import { pages, plans, price } from './preview-buyers-content.mjs';

const file = path => new URL('../' + path, import.meta.url);
const read = path => readFileSync(file(path), 'utf8');
const { protectedPages } = JSON.parse(read('seo/keyword-map.json'));
const manifest = JSON.parse(read('seo/commercial-images.json'));
const origin = 'https://tarahome.ai';
const project = 'https://github.com/TaraHome/taraassistant-public';
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const org = { '@id': origin + '/#organization' };
const site = { '@id': origin + '/#website' };
const service = { '@id': origin + '/#configured-smart-home-kit' };

function schema({ url, title, description, page, software, image }) {
  const graph = [
    { ...org, '@type': 'Organization', name: 'Tara Home', url: origin + '/',
      logo: origin + '/assets/logo/logo.png', email: 'hello@tarahome.ai',
      location: { '@type': 'City', name: 'Spokane' } },
    { ...site, '@type': 'WebSite', name: 'Tara Home', url: origin + '/', publisher: org },
    { '@type': 'WebPage', '@id': url + '#webpage', url, name: title, description, isPartOf: site,
      ...(page && { image, about: { '@type': 'Thing', name: page.heading },
        mainEntity: software ? { '@id': url + '#software' } : service,
        hasPart: { '@id': url + '#faq' } }) },
  ];
  if (page) {
    graph.push({
      ...service, '@type': 'Service', name: 'Tara Home configured smart home kits', provider: org,
      serviceType: 'Smart home planning and self-install kit configuration',
      areaServed: { '@type': 'Country', name: 'United States' },
      offers: plans.map(({ name, price, description, url }) => ({
        '@type': 'Offer', name, price, description, priceCurrency: 'USD', url: origin + url, seller: org,
      })),
    }, {
      '@type': 'FAQPage', '@id': url + '#faq',
      mainEntity: page.faq.map(([name, text]) => ({
        '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text },
      })),
    });
    if (software) graph.push({
      '@type': 'SoftwareApplication', '@id': url + '#software', name: 'Tara Assistant',
      applicationCategory: 'HomeAutomationApplication', operatingSystem: 'Docker, Home Assistant',
      url: project, author: org, description: page.intro,
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2).replaceAll('<', '\\u003c');
}

function render(slug, meta, content) {
  const missing = slug === '404';
  const url = origin + '/' + slug + '/';
  const title = escape(meta.title);
  const description = escape(meta.description);
  const image = origin + (meta.image || '/assets/images/og-image.png');
  const metadata = missing ? '<meta name="robots" content="noindex, follow">' : `<link rel="canonical" href="${url}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Tara Home">
    <meta property="og:url" content="${url}">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta property="og:image" content="${image}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${title}">
    <meta name="twitter:description" content="${description}">
    <meta name="twitter:image" content="${image}">
    <script type="application/ld+json">${schema({ ...meta, url, image })}</script>`;
  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title}</title>
    <meta name="description" content="${description}">
    <link rel="icon" type="image/svg+xml" href="/assets/logo/tara-star.svg">
    <link rel="preload" as="font" href="/fonts/Avenir_Book.woff2" type="font/woff2" crossorigin>
    <link rel="stylesheet" href="/assets/tara-shell.css">
    <link rel="stylesheet" href="/assets/buyer-pages.css">
    <script defer src="/assets/tara-shell.js"></script>
    ${metadata}
  </head>
  <body id="top">
    <div data-tara-header></div>
    ${content}
    <div data-tara-footer></div>
  </body>
</html>
`;
  writeFileSync(file(missing ? '404.html' : slug + '/index.html'), html);
}

function visuals(slug, [scene, caption]) {
  const entry = manifest.images.find(image => image.pages.includes(slug));
  if (!entry?.alt) throw new Error('Missing photograph for ' + slug);
  const width = entry.widths.at(-1);
  const base = '/' + entry.source.replace(/-\d+\.webp$/, '');
  const srcset = entry.widths.map(w => `${base}-${w}.webp ${w}w`).join(', ');
  return {
    image: '/' + entry.source,
    html: `<div class="buyer-spread">
          <picture>
            <source media="(min-width: 821px)" srcset="/assets/images/real/${scene}-1000.webp">
            <img src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" alt="${escape(caption)}" decoding="async" fetchpriority="high">
          </picture>
          <figure class="hero-visual">
            <img src="/${entry.source}" srcset="${srcset}" sizes="${manifest.sizes}" width="${width}" height="660" alt="${escape(entry.alt)}" loading="eager" decoding="async" fetchpriority="high">
          </figure>
        </div>`,
  };
}

const guideNames = {
  'guides/best-smart-home-kit-for-house': 'Choosing a whole-home kit',
  'guides/smart-home-kit-vs-professional-installer': 'Self-install or professional help?',
  'guides/matter-thread-zigbee-zwave-homeowner-guide': 'A guide to home networks',
  'guides/no-subscription-smart-home-camera-setup': 'Local camera recording',
  'guides/what-local-smart-home-hub-does': 'How a local hub works',
  'guides/home-assistant-vs-preconfigured-smart-home-kit': 'DIY or preconfigured?',
  'guides/how-many-door-window-sensors': 'Counting contact sensors',
  'guides/smart-lighting-with-presence-detection': 'Lighting with presence detection',
};
const arrow = '<span aria-hidden="true">&rarr;</span>';
const kits = plans.map(plan => `<article>
            <h3>${plan.name}</h3>
            <p class="buyer-price">${price(plan)} <small>flat</small></p>
            <p>${plan.description}</p>
            <a class="buyer-button" href="${plan.url}">Plan my ${plan.name} ${arrow}</a>
          </article>`).join('\n          ');

for (const [slug, page] of Object.entries(pages)) {
  const { expectedTitle: title } = protectedPages.find(p => p.path === '/' + slug + '/');
  const software = slug === 'tara-assistant';
  const camera = slug === 'camera-kit';
  const starter = slug === 'smart-home-starter-kit';
  const { image, html } = visuals(slug, page.scene);
  const primary = software ? project : plans[camera ? 1 : 0].url;
  const action = software ? 'View on GitHub' : camera ? 'Plan camera coverage' : 'Plan my AI Kit';
  const sections = page.details.map(([name, text]) => `<li>
              <h3>${escape(name)}</h3>
              <p>${escape(text)}</p>
            </li>`).join('\n            ');
  const questions = page.faq.map(([name, text]) => `<details>
              <summary>${escape(name)}</summary>
              <p>${escape(text)}</p>
            </details>`).join('\n            ');
  const links = page.related.map(id => `<a href="/${id}/">${escape(guideNames[id] ?? pages[id].heading)} ${arrow}</a>`).join('\n            ');
  render(slug, { title, description: page.description, page, software, image }, `<main class="buyer${software ? ' buyer-assistant' : ''}">
      <header>
        <div class="buyer-intro">
          <div>
            <p class="buyer-label">${escape(page.label)}</p>
            <h1>${escape(page.heading)}</h1>
          </div>
          <div>
            <p class="buyer-lede"${starter ? ' id="starter-price"' : ''}>${escape(page.intro)}</p>
            <div class="buyer-actions">
              <a class="buyer-button" href="${primary}">${action} ${arrow}</a>
              <a href="#kits">Compare kits</a>
            </div>
          </div>
        </div>
        ${html}
      </header>
      <section class="buyer-notes"${starter ? ' id="starter-scope"' : ''}>
        <p class="buyer-label">${software ? 'The project' : 'In practice'}</p>
        <h2${starter ? ' id="starter-scope-heading"' : ''}>${escape(page.topic)}</h2>
        <ol>
            ${sections}
        </ol>
      </section>
      <section class="buyer-kits" id="kits">
        <div>
          <p class="buyer-label">Kit pricing</p>
          <h2>${software ? 'Need hardware too?' : 'Two flat-price kits'}</h2>
          <p>Both kits are for self-installation. If you change device counts, we’ll confirm pricing before you order. Extra equipment and professional work are quoted separately.</p>
          <p>Sending a plan does not place an order.</p>
          <a href="/#pricing">Full comparison ${arrow}</a>
        </div>
        ${kits}
      </section>
      <section class="buyer-row" id="faq">
        <h2>Common questions</h2>
        <div>
            ${questions}
        </div>
      </section>
      <section class="buyer-row buyer-more">
        <h2>Related reading</h2>
        <div>
            ${links}
        </div>
      </section>
    </main>`);
}

// The existing legal body, including its effective date, remains authoritative.
for (const slug of ['privacy', 'terms']) {
  const html = read(slug + '/index.html');
  const start = html.indexOf('<main class="legal">');
  const end = html.indexOf('</main>', start);
  if (start < 0 || end < start) throw new Error('Check legal markup: ' + slug);
  const content = html.slice(start, end + '</main>'.length);
  const title = content.split('<h1>')[1].split('</h1>')[0] + ' | Tara Home';
  const description = content.split('<p class="lede">')[1].split('</p>')[0];
  render(slug, { title, description }, content);
}

render('404', { title: 'Page not found | Tara Home', description: 'Find Tara Home kits, buying guides and setup support.' },
  `<main class="buyer buyer-missing">
      <p class="buyer-label">Error 404</p>
      <h1>Page not found</h1>
      <p class="buyer-lede">This address may have changed. Find your way back to Tara Home or pick up where you left off.</p>
      <div class="buyer-actions">
        <a class="buyer-button" href="/">Back home ${arrow}</a>
        <a href="/#pricing">Kits &amp; pricing</a>
        <a href="/guides/">Buying guides</a>
        <a href="/setup/">Setup support</a>
      </div>
    </main>`);
