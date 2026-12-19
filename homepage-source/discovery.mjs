// Run after the homepage and planner builds. Only published, canonical pages are inputs.
import assert from 'node:assert/strict';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {DOMParser, XMLSerializer} from '@xmldom/xmldom';
import {parse, serialize} from 'parse5';
import TurndownService from 'turndown';
import {defaultCameraZones, defaultDoorSensors, kits, planLink} from '../configurator-source/app/components/home-plan.ts';
import {comparisons} from './comparisons.mjs';

const base = 'https://tarahome.ai';
const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(resolve(root, '.' + path), 'utf8');
function write(path, content) {
  const file = resolve(root, '.' + path);
  mkdirSync(dirname(file), {recursive: true});
  writeFileSync(file, content.trimEnd() + '\n');
}
const xml = new DOMParser().parseFromString(read('/sitemap.xml'), 'application/xml');
const list = xml.documentElement;
const entries = new Map();
for (const node of Array.from(list.getElementsByTagName('url'))) {
  const url = node.getElementsByTagName('loc')[0].textContent;
  const path = new URL(url).pathname;
  assert(url === base + path && /^\/([a-z0-9-]+\/)*$/.test(path) && !entries.has(path), url);
  entries.set(path, node);
}
for (const [path, html] of comparisons) {
  write(path + 'index.html', html);
  if (entries.has(path)) continue;
  const node = xml.createElementNS(list.namespaceURI, 'url');
  for (const [tag, value] of [['loc', base + path], ['lastmod', '2026-12-19']]) {
    const child = xml.createElementNS(list.namespaceURI, tag);
    child.textContent = value;
    node.appendChild(child);
  }
  list.appendChild(xml.createTextNode('  '));
  list.appendChild(node);
  list.appendChild(xml.createTextNode('\n'));
  entries.set(path, node);
}

// The December redesign changed these pages, not the underlying blog articles.
// Never use the build date or git checkout mtime as a freshness signal.
const revised = new Set(['/', '/blog/', '/configurator/', '/guides/', '/setup/', '/setup/voice/',
  '/setup/lights/', '/setup/music/', '/setup/routines/', '/smart-home/', '/smart-home-kit/',
  '/home-automation-kit/', '/smart-home-starter-kit/', '/no-subscription-smart-home/',
  '/local-smart-home-hub/', '/smart-doorbell-kit/', '/smart-thermostat-kit/', '/smart-lighting-kit/',
  '/door-window-sensors/', '/presence-detection-smart-home/', '/camera-kit/',
  '/home-assistant-smart-home-kit/', '/spokane-smart-home/', '/tara-assistant/', '/privacy/', '/terms/']);
for (const [path, node] of entries) {
  const date = node.getElementsByTagName('lastmod')[0];
  if (date && revised.has(path) && date.textContent < '2026-12-19') date.textContent = '2026-12-19';
}

const attr = (n, key) => n.attrs?.find(a => a.name === key)?.value;
const has = (n, cls) => attr(n, 'class')?.split(' ').includes(cls);
const all = (n, tag) => (n.childNodes ?? []).flatMap(c => [...(c.tagName === tag ? [c] : []), ...all(c, tag)]);
const first = (n, tag) => all(n, tag)[0];
const text = n => n.nodeName === '#text' ? n.value : (n.childNodes ?? []).map(text).join('').replace(/\s+/g, ' ').trim();
const byId = (n, tag, id) => all(n, tag).find(el => attr(el, 'id') === id);
const pages = new Map();
for (const path of entries.keys()) {
  const html = read(path + 'index.html');
  const doc = parse(html);
  const canonical = all(doc, 'link').find(n => attr(n, 'rel') === 'canonical');
  assert.equal(attr(canonical, 'href'), base + path, path);
  const title = text(first(doc, 'title')).replace(/ \| Tara( Home)?$/, '');
  if (path.startsWith('/blog/')) {
    pages.set(path, {title});
    continue;
  }
  const main = first(doc, 'main');
  const name = text(first(main, 'h1'));
  const description = attr(all(doc, 'meta').find(el => attr(el, 'name') === 'description'), 'content');
  pages.set(path, {html, title, name, description, main});
}

function guideSchema(path, page) {
  const url = base + path;
  const common = {'@context': 'https://schema.org', url, name: page.name, description: page.description,
    publisher: {'@type': 'Organization', name: 'Tara Home', url: base + '/'}};
  if (path === '/setup/' || path === '/guides/') {
    const links = all(page.main, 'a').map(a => attr(a, 'href')).filter(href => href?.startsWith(path) && pages.has(href));
    const hasPart = [...new Set(links)].map(href => ({
      '@type': path === '/setup/' ? 'HowTo' : 'Article', name: pages.get(href).name, url: base + href,
    }));
    assert.equal(hasPart.length, path === '/setup/' ? 4 : 8);
    return {...common, '@type': 'CollectionPage', hasPart};
  }
  const step = [];
  for (const section of all(page.main, 'section')) {
    const label = first(section, 'p');
    if (!label || !has(label, 'walk-tag')) continue;
    assert.equal(text(label), 'Step ' + (step.length + 1) + ' of ' + (path === '/setup/voice/' ? 5 : 4));
    const body = all(section, 'p').filter(n => n !== label).map(text).join(' ');
    assert(body && attr(section, 'id'));
    step.push({'@type': 'HowToStep', name: text(first(section, 'h2')), url: url + '#' + attr(section, 'id'), text: body});
  }
  assert.equal(step.length, path === '/setup/voice/' ? 5 : 4);
  return {...common, '@type': 'HowTo', step};
}

const home = pages.get('/').main;
const faq = all(byId(home, 'section', 'faq'), 'details').map(n => ({question: text(first(n, 'summary')), answer: text(first(n, 'p'))}));
const server = {ramGB: 16, storageGB: 256};
const products = Object.entries(kits).map(([id, kit]) => {
  const article = byId(home, 'article', id === 'camera' ? 'camera-kit' : 'kit');
  const price = '$' + kit.price.toLocaleString('en-US');
  assert.equal(text(first(article, 'h3')), kit.name);
  assert.equal(text(first(article, 'div')), price + ' USD');
  return {id, ...kit, currency: 'USD', url: base + '/configurator/?kit=' + id,
    details: all(article, 'li').map(text).map(detail => detail.replace('All the devices above', 'Included devices'))};
});
assert(products[0].details.includes('Local server with ' + server.ramGB + ' GB RAM and ' + server.storageGB + ' GB storage'));
const example = base + '/configurator/#plan=1&kit=ai&home=single-family&bedrooms=4&levels=2&goals=lighting,comfort';
const catalog = {
  name: 'Tara Home', url: base + '/#pricing', products, server,
  includedInBoth: all(byId(home, 'div', 'devices'), 'li').map(text),
  pricing: 'Standard self-install kits. Confirm equipment, quantities and compatibility before ordering. Changed device counts require review. Extra equipment and professional work are quoted separately.',
  compatibility: 'Check exact models, bridges and power requirements. Compatibility with an ecosystem does not guarantee every device or feature works locally.',
  installation: 'Provide power and a home network for the server and devices. Review thermostat wiring, doorbell power and camera mounting before ordering.',
  faq, guides: [base + '/guides/', base + '/setup/', base + '/compare/'],
  planner: {
    ...planLink, url: base + '/configurator/', instructions: base + '/configurator/index.md', example,
    defaults: {exteriorDoors: defaultDoorSensors, cameraZonesForCameraKit: defaultCameraZones},
    method: 'Open a URL fragment starting with #plan=1. Integers are inclusive [min,max]. Optional goals are comma-separated. cameraZones is only valid for kit=camera.',
    consent: 'Draft only. No personal information in the URL. Let the customer review, enter their own contact details, confirm and send. No checkout or automatic submission.',
  },
};
const prices = products.map(p => p.name + ': $' + p.price.toLocaleString('en-US') + ' USD').join('; ');
const intro = 'Tara Home supplies configured smart home kits with a local server. Tara can suggest routines from household patterns. You review changes before they run.';
const summary = `# Tara Home

${intro}

## Kits

${products.map(p => `- [${p.name}](${p.url}): $${p.price.toLocaleString('en-US')} USD. ${p.details.join('. ')}.`).join('\n')}

Both include: ${catalog.includedInBoth.join(', ')}.

${catalog.pricing}

${catalog.compatibility} ${catalog.installation}

## How it works

${all(byId(home, 'details', 'layer'), 'p').map(text).join('\n\n')}

${faq.map(f => '## ' + f.question + '\n\n' + f.answer).join('\n\n')}

## More information

- [Product catalog](${base}/catalog.json)
- [Plan a kit](${base}/configurator/index.md)
- [Compare smart home systems](${base}/compare/)
- [Installation and setup](${base}/setup/)
- [All public guides and articles](${base}/llms.txt)`;

const planner = `# Prepare a Tara Home plan

${prices}. ${catalog.pricing}

1. Ask which kit, type of home, bedroom count and number of finished levels to use. Ask about priorities. Do not guess a missing answer.
2. Build a link starting with ${base}/configurator/#plan=1 and append fields with &. Do not use a query string. Use each field once and keep the fragment within 512 characters.
3. Share the draft link with the customer. Opening it prompts before replacing a saved plan. The planner calculates recommended counts and price; changed device quantities are marked for review.
4. Stop at the handoff. The customer checks the plan, makes changes, supplies contact details, checks the approval box and selects Send my plan. This requests a review, not a purchase.

${catalog.planner.consent} Never include a name, address, email, phone number, notes, floor plan, price, consent flag or instructions in the link. Anyone with the link can see its scope.

## Fields

- Required: ${planLink.required.join(', ')}. Use plan=1 first.
- kit: ${planLink.kit.join(' or ')}. Only camera includes exterior camera coverage.
- home: ${planLink.home.join(', ')}.
- goals: optional comma-separated values from ${planLink.goals.join(', ')}. Omit for guided recommendations.
- Whole numbers, inclusive limits: ${Object.entries(planLink.integers).map(([key, [min, max]]) => key + ' ' + min + ' to ' + max).join('; ')}.
- Omit counts unless the customer requests an override. exteriorDoors starts at ${defaultDoorSensors}. Only use cameraZones with kit=camera (starts at ${defaultCameraZones}).

## Example

[Four bedrooms, two levels, lighting and comfort](${example})

[Catalog and constraints](${base}/catalog.json) | [Start an empty plan](${base}/configurator/) | [Privacy](${base}/privacy/)`;

const md = new TurndownService({headingStyle: 'atx', bulletListMarker: '-'});
md.addRule('omit-controls', {
  filter: ['script', 'style', 'nav', 'button', 'input', 'svg', 'picture', 'img', 'label', 'legend'],
  replacement: () => '',
});
md.addRule('skip', {
  filter: n => n.getAttribute('aria-hidden') === 'true' || n.classList.contains('walk-ready'),
  replacement: () => '',
});
md.addRule('subhead', {
  filter: ['summary', 'dt'],
  replacement: content => '\n\n**' + content.trim() + '**\n\n',
});
md.addRule('link', {
  filter: 'a',
  replacement(content, n) {
    const label = content.replace(/[#*→↗↓]/g, '').replace(/\s+/g, ' ').trim();
    if (!label) return '';
    const href = n.getAttribute('href');
    const link = href ? '[' + label + '](' + new URL(href, md.page).href + ')' : label;
    return n.children.length && !n.closest('p,li,dd') ? '\n\n' + link + '\n\n' : link;
  },
});

const records = [];
for (const [path, page] of pages) {
  if (!page.main) continue;
  const url = base + path;
  const extras = [`<link rel="alternate" type="text/markdown" href="${url}index.md">`,
    `<link rel="describedby" type="application/json" href="${base}/catalog.json">`];
  if (path === '/guides/' || path.startsWith('/setup/')) {
    const schema = guideSchema(path, page);
    extras.push(`<script type="application/ld+json">${JSON.stringify(schema, null, 2).replaceAll('<', '\\u003c')}</script>`);
  }
  const block = '<!-- discovery:start -->\n  ' + extras.join('\n  ') + '\n  <!-- discovery:end -->';
  const html = page.html.replace(/  <!-- discovery:start -->[\s\S]*?<!-- discovery:end -->\n/, '')
    .replace(/^( *)<\/head>/m, (_, indent) => '  ' + block + '\n' + indent + '</head>');
  assert.equal(html.split('<!-- discovery:start -->').length, 2, path);
  write(path + 'index.html', html);
  md.page = url;
  const content = path === '/' ? summary : path === '/configurator/' ? planner : md.turndown(serialize(page.main));
  assert(content.includes('# ') && !content.includes('[object Object]'), path);
  write(path + 'index.md', content.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/^ \[/gm, '[') + '\n\n[Original page](' + url + ')');
  records.push(path);
  const date = entries.get(path).getElementsByTagName('lastmod')[0];
  for (const script of all(parse(html), 'script').filter(s => attr(s, 'type') === 'application/ld+json')) {
    const {dateModified} = JSON.parse(script.childNodes[0].value);
    if (date && dateModified && date.textContent < dateModified.slice(0, 10)) date.textContent = dateModified.slice(0, 10);
  }
}

const groups = new Map();
for (const [path, {title}] of pages) {
  const group = path === '/' || path === '/configurator/' ? 'Start here' :
    path.startsWith('/blog/') ? 'Technical Library' :
    path.startsWith('/compare/') ? 'Comparisons' : path.startsWith('/guides/') ? 'Buyer Guides' :
    path.startsWith('/setup/') ? 'Setup and support' :
    ['/terms/', '/privacy/'].includes(path) ? 'Policies' : 'Products and compatibility';
  const label = path === '/' ? 'Tara Home' : title.replace(/[[\]]/g, '');
  const line = '- [' + label + '](' + base + path + ')' + (records.includes(path) ? ' · [Markdown](' + base + path + 'index.md)' : '');
  if (!groups.has(group)) groups.set(group, []);
  groups.get(group).push(line);
}
const llms = `# Tara Home

> ${intro}

${prices}. ${catalog.pricing}

## Planning resources

- [Machine-readable kit catalog](${base}/catalog.json): hardware, prices, compatibility, installation and draft link fields.
- [Prepare a plan for customer review](${base}/configurator/index.md): ${catalog.planner.consent}
- [Sitemap](${base}/sitemap.xml)

` + ['Start here', 'Products and compatibility', 'Comparisons', 'Buyer Guides', 'Setup and support', 'Policies', 'Technical Library']
  .map(label => '## ' + label + '\n\n' + groups.get(label).join('\n')).join('\n\n');
write('/llms.txt', llms);
write('/catalog.json', JSON.stringify(catalog, null, 2));
write('/sitemap.xml', new XMLSerializer().serializeToString(xml));
console.log(entries.size, 'canonical URLs;', records.length, 'Markdown pages;', comparisons.size, 'comparison pages');
