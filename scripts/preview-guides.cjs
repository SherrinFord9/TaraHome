// With the static worktree served on loopback, run node scripts/preview-guides.cjs [port].
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { existsSync, readdirSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname, '..');
const baseURL = 'http://127.0.0.1:' + Number(process.argv[2] || 18743);
const pages = ['guides', 'setup'].flatMap(dir => [
  '/' + dir + '/',
  ...readdirSync(join(root, dir), { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => '/' + dir + '/' + entry.name + '/')
]);

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome' });
  const problems = [];
  try {
    const context = await browser.newContext({ baseURL, serviceWorkers: 'block' });
    await context.route('**/*', route => {
      const request = route.request();
      if (request.method() === 'GET' && new URL(request.url()).origin === baseURL) return route.continue();
      problems.push('Blocked ' + request.method() + ' ' + request.url());
      return route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(4000);
    page.on('pageerror', err => problems.push(err.message));
    page.on('response', res => {
      if (res.status() >= 400) problems.push(res.status() + ' ' + res.url());
    });

    for (const width of [1440, 820, 390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      for (const path of pages) {
        await page.goto(path);
        assert.equal(await page.locator('h1').count(), 1, path);
        assert.equal(await page.locator('.th-head, .th-foot').count(), 2, path);
        const hrefs = await page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all([...document.images].map(img => {
            img.loading = 'eager';
            return img.decode();
          }));
          if (document.documentElement.scrollWidth > innerWidth) throw Error('Overflow: ' + location.pathname);
          return [...document.querySelectorAll('main a')].map(link => {
            if (link.pathname === location.pathname && link.hash && !document.getElementById(link.hash.slice(1))) {
              throw Error(location.pathname + link.hash);
            }
            return link.href;
          });
        });
        for (const href of hrefs) {
          const url = new URL(href);
          if (url.origin === baseURL) assert(existsSync(join(root, url.pathname, 'index.html')), href);
        }
        if (width !== 390 || !path.startsWith('/setup/') || path === '/setup/') continue;
        await page.locator('a.walk-action').click();
        const pager = page.locator('.walk-pager');
        if (path === '/setup/voice/') {
          await page.check('[value="other"]');
          assert(await page.isVisible('.walk-stop'));
          assert.equal(await pager.locator('a').last().getAttribute('href'), '#model');
          await page.check('[value="new"]');
          assert(await page.isVisible('.walk-ready'));
        }
        const stops = await page.locator('.walk-text section').evaluateAll(nodes => nodes.map(n => '#' + n.id));
        for (const stop of stops.slice(1)) {
          await pager.locator('a').last().click();
          await page.waitForFunction(hash => location.hash === hash && document.querySelector('.walk-pager select').value === hash, stop);
          assert(await page.locator(stop).evaluate(el => el.getBoundingClientRect().top >= 60), path + stop);
        }
        await page.locator('summary').first().click();
        assert(await page.isVisible('details[open] p'));
        await pager.locator('select').selectOption(stops[2]);
        await page.waitForURL('**/' + stops[2]);
        await pager.locator('a').first().click();
        await page.waitForURL('**/' + stops[1]);
      }
      console.log(pages.length + ' pages passed at ' + width + 'px');
    }
    assert.deepEqual(problems, []);
    console.log('No blocked requests, HTTP errors or page exceptions.');
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
