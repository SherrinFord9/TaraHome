// Exercise the public planner interface. Never send a lead, even with a production URL.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = new URL(process.argv[2]).origin;
const site = 'https://tarahome.ai';
assert(base === site || ['localhost', '127.0.0.1'].includes(new URL(base).hostname));
const {planner} = JSON.parse(readFileSync(new URL('../catalog.json', import.meta.url)));
const browser = await chromium.launch({executablePath: process.env.CHROME_PATH});
try {
  for (const width of [320, 390, 1440]) {
    const ctx = await browser.newContext({serviceWorkers: 'block', viewport: {width, height: 870}});
    const posts = [], failures = [];
    // Serve loopback assets on a production-shaped origin to exercise real approval logic.
    await ctx.route('**/*', async route => {
      const r = route.request();
      const url = new URL(r.url());
      if (r.method() === 'POST' && url.origin === 'https://formspree.io') {
        posts.push(r.postData());
        return route.fulfill({json: {ok: true}});
      }
      if (r.method() !== 'GET' || url.origin !== site) {
        failures.push([r.method(), url.origin]);
        return route.abort();
      }
      if (base === site) return route.continue();
      return route.fulfill({response: await route.fetch({url: base + url.pathname + url.search})});
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(6500);
    page.on('pageerror', e => failures.push(e.message));
    const checkFit = async () => assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
      [...document.querySelectorAll('dialog[open]')].every(d => d.scrollWidth <= d.clientWidth)));
    const click = name => page.getByRole('button', {name, exact: true}).click();
    const draft = () => page.evaluate(() => JSON.parse(localStorage.getItem('tara-configurator-plan-v2'))?.draft);
    await page.goto(planner.example);
    await page.locator('dialog[open]').waitFor();
    assert.equal(new URL(page.url()).hash, '');
    assert(!await draft());
    await checkFit();
    await click('Review plan');
    await page.locator('.tara-cfg-review-package').waitFor();
    assert.match(await page.locator('.tara-cfg-review-package').textContent(), /\$4,999 flat/);
    await page.waitForFunction(() => localStorage.getItem('tara-configurator-plan-v2'));
    const saved = await draft();
    assert(saved.shared && saved.bedrooms === 4 && saved.exteriorDoors === 3);
    const camera = planner.example.replace('kit=ai', 'kit=camera') + '&exteriorDoors=4';
    await page.goto(camera);
    await click('Cancel');
    assert.deepEqual(await draft(), saved);
    await page.goto(camera + '&submit=1');
    await page.getByText('Invalid plan link').waitFor();
    await page.keyboard.press('Escape');
    assert.deepEqual(await draft(), saved);
    await page.goto(camera);
    await page.getByRole('button', {name: 'Replace draft'}).waitFor();
    await checkFit();
    await click('Replace draft');
    await page.getByText('$9,999*', {exact: true}).first().waitFor();
    await click('Continue to contact');
    for (const [key, val] of Object.entries({name: 'Sample', email: 'sample@example.org', zipCode: '99999'})) {
      await page.locator('input[name=' + key + ']').fill(val);
    }
    await checkFit();
    const box = page.locator('input[name=approvePlan]');
    assert.equal(await box.isChecked(), false);
    await click('Send my plan');
    assert(await box.evaluate(el => el.validity.valueMissing));
    assert.equal(posts.length, 0);
    await box.check();
    await click('Use my email app instead');
    const link = new URL(await page.getByRole('link', {name: 'Email Tara'}).getAttribute('href'));
    assert.equal(link.protocol, 'mailto:');
    assert.equal(link.pathname, 'hello@tarahome.ai');
    assert(link.searchParams.get('body').includes('Exterior Doors: 4'));
    assert.equal(posts.length, 0, 'email draft should not post to the provider');
    const reference = await page.locator('.tara-cfg-request-record strong').textContent();
    assert(link.searchParams.get('subject').includes(reference));
    await checkFit();
    await click('Send my plan');
    await page.waitForFunction(() => !document.querySelector('form.tara-cfg-contact-form'));
    assert.equal(posts.length, 1);
    assert(posts[0].includes(reference));
    assert(!posts[0].includes('_replyto') && !posts[0].includes('homeownerMessage'));
    assert.equal(posts[0].split('sample@example.org').length, 2);
    assert(posts[0].includes('$9,999') && posts[0].includes('Device counts changed'));
    assert.deepEqual(failures, []);
    console.log(width, 'OK: shared draft, cancel, reject, replace, consent, one intercepted request');
    await ctx.close();
  }
} finally {
  await browser.close();
}
