// Run against a loopback static preview: node scripts/preview-library-check.cjs http://127.0.0.1:18463
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const root = new URL(process.argv[2] || 'http://127.0.0.1:18463');
assert(['127.0.0.1','localhost'].includes(root.hostname));
const read = path => fs.readFileSync(path,'utf8');
const archive = read('blog/index.html');
assert.equal(archive,read('blog.html'));
const slugs = fs.readdirSync('blog',{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>d.name);
const pages = slugs.map(slug=>read('blog/'+slug+'/index.html'));
const inbound = new Set();
for (const [n,html] of [...pages,archive].entries()) {
  const slug = slugs[n];
  const url = 'https://tarahome.ai/blog/'+(slug ? slug+'/' : '');
  assert(html.includes('rel="canonical" href="'+url+'"'), url);
  assert.doesNotMatch(html,/googletagmanager|gtag\(|<form\b/);
  const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'];
  assert(graph.some(e => e['@type'] === (slug ? 'BlogPosting' : 'Blog')));
  assert.equal(html.match(/<h1[ >]/g)?.length,1,url);
  for (const [,path,asset] of html.matchAll(/(?:href|src)="(\/[^"?#]+)|(?: |")((?:\/assets\/)[^" ,\n]+\.webp)/g)) {
    const target = path || asset;
    assert(fs.existsSync('.'+target),target);
  }
  if (!slug) continue;
  const cover = '/assets/generated/blog/'+slug+'/cover.png';
  assert(fs.existsSync('.'+cover),slug);
  assert(html.includes('property="og:image" content="https://tarahome.ai'+cover+'"'),slug);
  const image=graph.find(e=>e['@type']==='BlogPosting').image;
  assert.deepEqual([].concat(image),['https://tarahome.ai'+cover]);
  const body = html.split('<div class="article-body">')[1].split('id="library-sources"')[0];
  assert(body.includes('href="/'),slug);
  for (const [,id] of html.matchAll(/href="#([^"]+)"/g)) if(id!=='top')assert(html.includes('id="'+id+'"'),slug+'#'+id);
  for (const [,other] of html.matchAll(/href="\/blog\/([\w-]+)\/"/g)) if (other!==slug) inbound.add(other);
}
assert.deepEqual(slugs.filter(slug=>!inbound.has(slug)),[]);
console.log(slugs.length+' canonical posts with structured data, local links, and inbound article links.');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome'});
  try {
    const errors=[];
    async function tab(js) {
      const page=await browser.newPage({javaScriptEnabled:js,serviceWorkers:'block'});
      page.on('pageerror',e=>errors.push(e.message));
      page.on('response',r=>{if (r.status()>=400)errors.push(r.url());});
      await page.route('**/*',r=>{
        if(new URL(r.request().url()).origin!==root.origin || r.request().method()!=='GET') {
          errors.push(r.request().url());
          return r.abort();
        }
        return r.continue();
      });
      return page;
    }
    const fallback=await tab(false);
    await fallback.goto(new URL('/blog.html',root).href);
    assert.equal(await fallback.locator('.blog-card:visible').count(),slugs.length);
    await fallback.close();
    const page=await tab(true);
    page.setDefaultTimeout(4000);
    await page.goto(new URL('/blog/',root).href);
    const matches = page.locator('.blog-card:visible');
    const query = page.locator('input[type=search]');
    assert.equal(await matches.count(),12);
    await page.click('.lib-more');
    assert.equal(await matches.count(),24);
    await page.reload();
    assert.equal(await matches.count(),24);
    await page.selectOption('#order','oldest');
    assert.equal(await matches.first().getAttribute('href'),'/blog/smart-home-security-basics/');
    await page.selectOption('#topic','sensors');
    await query.fill('FP2');
    assert.equal(await matches.count(),1);
    await matches.first().click();
    await page.waitForURL('**/blog/presence-detection-smart-home/');
    assert(await page.locator('.article-body').getByText(/2.4 GHz Wi-Fi, not Zigbee/).isVisible());
    await page.goBack();
    assert.equal(await matches.count(),1);
    await query.fill('nomatchingarticle');
    assert(await page.locator('.lib-empty').isVisible());
    await page.click('.lib-reset');
    assert.equal(await matches.count(),12);
    await query.fill('matter wi-fi');
    assert(await matches.count()>0);
    await page.selectOption('#order','title');
    const titles=await page.locator('.blog-card:visible h3').allTextContents();
    assert.deepEqual(titles,[...titles].sort((a,b)=>a.localeCompare(b,'en')));
    await page.click('.lib-reset');
    while(await page.locator('.lib-more').isVisible())await page.click('.lib-more');
    assert.equal(await matches.count(),slugs.length);
    console.log('No-JS archive, filters, search, sorts, clear, Back, reload and full reveal passed.');
    await page.goto(new URL('/blog/home-assistant-entity-names-vs-ids/',root).href);
    await page.setViewportSize({width:375,height:812});
    await page.click('.lib-toc summary');
    await page.click('.lib-toc a[href="#card-test"]');
    assert(page.url().endsWith('#card-test'));
    // Inspect all article layouts in one local document without loading hundreds of images.
    for (const width of [320,1280]) {
      await page.setViewportSize({width,height:850});
      const bad=await page.evaluate(async html=>{
        const parser=new DOMParser();
        const main=document.querySelector('main');
        await document.fonts.ready;
        const failures=[];
        for(const [index,post] of html.entries()) {
          const doc=parser.parseFromString(post,'text/html');
          doc.querySelectorAll('img').forEach(img=>{img.removeAttribute('srcset');img.removeAttribute('src');});
          main.replaceChildren(doc.querySelector('article'));
          if(document.documentElement.scrollWidth>innerWidth || main.scrollWidth>main.clientWidth+1) failures.push(index);
        }
        return failures;
      },pages);
      assert.deepEqual(bad.map(i=>slugs[i]),[],width+'px overflow: '+bad.map(i=>slugs[i]));
    }
    assert.deepEqual(errors,[]);
    console.log('Mobile contents links and 320px / 1280px article widths passed. No external requests or browser errors.');
  }finally{await browser.close();}
})();
