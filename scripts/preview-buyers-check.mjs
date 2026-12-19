// Run with NODE_PATH pointing to the local Playwright install and a loopback preview port.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { pages } from './preview-buyers-content.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const port = Number(process.argv[2]);
assert(Number.isInteger(port) && port > 0 && port <= 65535, 'Pass a loopback server port');
const origin = 'http://127.0.0.1:' + port;
const paths = [...Object.keys(pages).map(slug => '/' + slug + '/'), '/privacy/', '/terms/', '/404.html'];
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const errors = [];
try {
  const page = await browser.newPage({ serviceWorkers: 'block' });
  await page.route('**/*', route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === origin && req.method() === 'GET' &&
        (paths.includes(url.pathname) || /^\/(assets|fonts)\//.test(url.pathname))) return route.continue();
    errors.push('Blocked request ' + req.url());
    return route.abort();
  });
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', res => { if (res.status() >= 400) errors.push(res.url()); });
  for (const width of [1440, 1024, 390, 320]) {
    await page.setViewportSize({ width, height: width > 1000 ? 900 : 800 });
    for (const path of paths) {
      await page.goto(origin + path);
      const { problems, links } = await page.evaluate(async path => {
        const all = sel => [...document.querySelectorAll(sel)];
        const problems = [];
        const check = (ok, issue) => { if (!ok) problems.push(issue); };
        await Promise.all([document.fonts.ready, ...all('img').map(img => img.decode())]);
        for (const sel of ['.th-head', '.th-foot', 'main', 'h1']) check(all(sel).length === 1, sel);
        check(!all('form,script[src]:not([src="/assets/tara-shell.js"])').length, 'unexpected form/script');
        check(document.documentElement.scrollWidth <= innerWidth, 'horizontal overflow');
        check(all('main a,main h1,main h2,main h3,summary').every(el => el.scrollWidth <= el.clientWidth + 1), 'text overflow');
        const json = document.querySelector('script[type="application/ld+json"]');
        if (path === '/404.html') {
          check(!json && document.querySelector('[name="robots"]').content.includes('noindex'), '404 metadata');
        } else {
          const graph = JSON.parse(json.textContent)['@graph'];
          const find = type => graph.find(item => item['@type'] === type);
          const url = 'https://tarahome.ai' + path;
          check(find('WebPage').url === url && document.querySelector('link[rel="canonical"]').href === url, 'canonical');
          check(document.querySelector('[name="description"]').content.length <= 160, 'long description');
          if (!document.querySelector('.legal')) {
            const offers = find('Service').offers;
            const kits = all('#kits article');
            check(offers.length === 2 && kits.length === 2, 'plan count');
            for (const [index, key, name, price] of [[0, 'ai', 'AI Kit', 4999], [1, 'camera', 'AI + Camera Kit', 9999]]) {
              const href = '/configurator/?kit=' + key;
              const offer = offers[index];
              const kit = kits[index];
              check(offer.name === name && offer.price === price && offer.priceCurrency === 'USD' &&
                offer.url === 'https://tarahome.ai' + href, 'offer: ' + key);
              check(kit.querySelector('a').getAttribute('href') === href && kit.querySelector('h3').textContent === name &&
                kit.querySelector('.buyer-price').textContent === '$' + price.toLocaleString('en-US') + ' flat', 'visible plan: ' + key);
            }
            const faq = find('FAQPage').mainEntity;
            const details = all('details');
            check(faq.length === details.length && details.length > 0, 'FAQ count');
            details.forEach((d, i) => {
              const summary = d.querySelector('summary');
              summary.click();
              check(d.open && faq[i].name === summary.textContent &&
                faq[i].acceptedAnswer.text === d.querySelector('p').textContent, 'FAQ copy');
              summary.click();
            });
            check(all('img').every(img => !img.clientWidth || img.naturalWidth > 100), 'image missing');
          }
        }
        const links = all('main a').map(a => a.getAttribute('href'));
        for (const link of links.filter(l => l.startsWith('#'))) check(document.querySelector(link), link);
        return { problems, links };
      }, path);
      for (const href of links.filter(l => l.startsWith('/'))) {
        const target = new URL(href, origin).pathname + 'index.html';
        if (!existsSync(new URL('..' + target, import.meta.url))) problems.push('missing ' + target);
      }
      if (problems.length) errors.push({ width, path, problems });
    }
    console.log('Checked', paths.length, 'pages at', width);
  }
  await page.goto(origin + '/camera-kit/');
  await page.locator('.th-open').click();
  assert(await page.locator('#th-links').isVisible());
  await page.keyboard.press('Escape');
  assert(await page.locator('#th-links').isHidden());
  await page.locator('a[href="#kits"]').click();
  assert.equal(new URL(page.url()).hash, '#kits');
  assert.deepEqual(errors, []);
  console.log('Buyer checks passed. No external requests or form submissions.');
} finally {
  await browser.close();
}
