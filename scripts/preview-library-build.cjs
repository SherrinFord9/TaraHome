// Rebuild the preview's static archive and reading navigation from the HTML.
const {chromium} = require('playwright');
const {readFileSync, writeFileSync, readdirSync} = require('node:fs');
const read = path => readFileSync(path, 'utf8');
const topics = [
  ['cameras', 'Cameras & security', /camera|doorbell|secure-video|nvr|security|smart-lock|garage-door/,'no-subscription-smart-home-camera-setup'],
  ['lighting', 'Lighting & shades', /light|hue|blinds|govee|kajplats|nanoleaf/,'smart-lighting-with-presence-detection'],
  ['sensors', 'Sensors & presence', /presence|motion|sensor|leak|door-left|mygg|klippbok|person-not|proximity|timmerflotte/,'smart-lighting-with-presence-detection'],
  ['climate', 'Climate & energy', /energy|heat|thermostat|weather|temperature|power|humidity|air-purifier|fan-|electricity|humidifier|mold|tado|open-close|co2|alpstuga|irrigation|grillplats/,'best-smart-home-kit-for-house'],
  ['matter', 'Matter & Thread', /matter|thread|dirigera|ikea-|aqara-/,'matter-thread-zigbee-zwave-homeowner-guide'],
  ['network', 'Home networking', /wifi|zigbee|z-wave|zwave|vlan|router|network|ip-address|mqtt|bluetooth|wpa|internet-monitoring|ipv6/,'matter-thread-zigbee-zwave-homeowner-guide'],
  ['local', 'Local control & privacy', /cloud|local|internet|alexa|apple|homekit|smartthings|remote-access|ai-with|nabu-casa|users-to|selling|homebridge|smart-home-hub/,'what-local-smart-home-hub-does'],
  ['automations', 'Automations', /automation|notification|lights|helper|scene|blueprint|chore|reminder|shopping|alarm|calendar|workday|timer|announce|house-modes|nfc|notify|manual-override|charging|fan-speed|vacuum-when|shutdo|irrigation/,'home-assistant-vs-preconfigured-smart-home-kit'],
  ['setup', 'Home Assistant setup', /hardware|backup|back-up|migration|update|dashboard|restore|proxmox|green-|os-vs|hacs|install|setup|pair-|restart|entity|hub|label|yaml|helper|unavailable|wont-start|wall-tablet|control|radio|replace/,'home-assistant-vs-preconfigured-smart-home-kit'],
  ['fixes', 'Troubleshooting', /offline|unavailable|fix-|timeout|unreliable|duplicate|interference|readd|conflict|missing|not-|unavailable|delay|restore|runs-twice|lost|wont-|without-repairing|stuck|high-cpu|too-large|incompatible|after-|no-credentials|popcorn|goes-down|diagnostic|reset|connectivity/,'smart-home-kit-vs-professional-installer']
];
const featured = [
  ['matter-thread-zigbee-zwave-homeowner-guide','Compatibility','Matter, Thread, Zigbee or Z-Wave?','router'],
  ['smart-lighting-with-presence-detection','Lighting','Lights that know when you’re home','evening'],
  ['no-subscription-smart-home-camera-setup','Privacy','Home cameras without a subscription','outside']
];
const keywords = {
  'presence-detection-smart-home':'Aqara FP2 Wi-Fi mmWave radar occupancy',
  'mmwave-matter-thread-presence-sensor-home-assistant':'Aqara FP300 Meross MS605 occupancy radar',
  'matter-protocol-explained':'compatibility bridge Thread Wi-Fi Ethernet cameras',
  'home-assistant-automation-not-firing':'troubleshooting triggers trace',
  'what-is-smart-home-hub':'beginner basics local control',
  'home-automation-without-cloud':'offline privacy local control no subscription'
};
function classify(slug) {
  const tags = topics.filter(([, ,test])=>test.test(slug)).map(([id])=>id);
  if (!tags.length) tags.push('setup');
  return tags;
}

function render({index, posts, topics, featured}) {
  const parse = html => new DOMParser().parseFromString(html, 'text/html');
  const escape = str => str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
  const archive = parse(index);
  const cardData = [...archive.querySelectorAll('.blog-card')].map(card => ({
    slug:card.getAttribute('href').split('/')[2],
    title:card.querySelector('h2,h3').textContent.trim(),
    description:card.querySelector('span p:not(.kicker)').textContent.trim(),
    category:card.querySelector('.kicker').textContent.trim(),
    date:card.querySelector(':scope > p').textContent.trim()
  }));
  const guides = [...archive.querySelectorAll('a[href^="/guides/"]')].filter(a=>a.getAttribute('href')!='/guides/' && !a.closest('.lib-features')).map(a=>({
    slug:a.getAttribute('href').split('/')[2], title:a.querySelector('h2,h3,strong').textContent,
    description:a.querySelector('span p:not(.kicker),p:not(.kicker)').textContent
  }));
  if (guides.length!==8) throw Error('Guide count '+guides.length);
  const pages = new Map(posts.map(post=>[post.slug,post]));
  const entries = cardData.filter(item=>pages.has(item.slug));
  if (entries.length!==pages.size || new Set(entries.map(item=>item.slug)).size!==pages.size) throw Error('Missing or duplicate article');
  const link = slug=>'/blog/'+slug+'/';
  const htmlLink = (path,title)=>'<a class="lib-link" href="'+path+'">'+escape(title)+' <span aria-hidden="true">&rarr;</span></a>';
  const titleFor = slug=>topics.find(([id])=>id===slug)[1];
  function layout(html, body, article) {
    const social = article ? '/assets/generated/blog/'+article+'/cover.png' : '/assets/images/real/stove-1000.webp';
    const header = html.match(/<div data-tara-header>.*?<\/header>.*?<\/div>/s)?.[0] || '<div data-tara-header></div>';
    const footer = html.match(/<div data-tara-footer>.*?<\/footer>.*?<\/div>/s)?.[0] || '<div data-tara-footer></div>';
    const head=html.slice(0,html.indexOf('</head>'))
      .replace(/\/assets\/(?:generated\/blog\/[\w-]+\/cover\.png|images\/real\/[\w-]+-1000\.webp)/g,social)
      .replace(/<!-- Google tag.*?<\/script>\s*<script>.*?<\/script>\s*/s,'')
      .replace(/<style>.*?<\/style>/s,'')
      .replace(/<(link|script) [^>]*\/assets\/(?:tara-shell|library-[\w-]+)\.(css|js)"[^>]*>(?:<\/script>)?\s*/g,'')
      .trimEnd();
    return head+'\n    <link rel="stylesheet" href="/assets/tara-shell.css">\n    <link rel="stylesheet" href="/assets/library-design.css">\n    <script defer src="/assets/tara-shell.js"></script>\n    <script defer src="/assets/library-browse.js"></script>\n  </head>\n  <body>\n    '+header+'\n    <main class="library '+(article?'article':'lib-index')+'" id="main">\n'+body+'\n    </main>\n    '+footer+'\n  </body>\n</html>\n';
  }
  for (const item of entries) {
    const post=pages.get(item.slug);
    const doc=parse(post.html);
    const schema=JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent);
    const article=schema['@graph'].find(item=>item['@type']==='BlogPosting');
    if(!article || !doc.querySelector('.article-body'))throw Error(item.slug);
    Object.assign(item, {doc, iso:article.datePublished.slice(0,10), tags:post.tags, extra:post.extra});
  }
  entries.sort((a,b)=>b.iso.localeCompare(a.iso));
  const featureCards=featured.map(([slug,category,title,asset])=>{
    const path='/assets/images/real/'+asset;
    return '          <a href="/guides/'+slug+'/"><img src="'+path+'-640.webp" srcset="'+path+'-640.webp 640w, '+path+'-1000.webp 1000w" sizes="(max-width: 680px) 120px, 440px" width="640" height="422" alt=""><div><p class="kicker">'+category+'</p><h3>'+escape(title)+'</h3></div></a>';
  }).join('\n');
  function result(item) {
    return '          <a class="blog-card" data-topics="'+item.tags.join(' ')+'" data-keywords="'+escape(item.extra)+'" href="'+link(item.slug)+'"><span><p class="kicker">'+escape(item.category)+'</p><h3>'+escape(item.title)+'</h3><p>'+escape(item.description)+'</p></span><p>'+escape(item.date)+'</p></a>';
  }
  const list=guides.map(g=>'          <a href="/guides/'+g.slug+'/"><h3>'+escape(g.title)+'</h3><p>'+escape(g.description)+'</p></a>').join('\n');
  const options=topics.map(([id,label])=>'<option value="'+id+'">'+escape(label)+'</option>').join('');
  const library=layout(index,[
    '      <header class="lib-heading">',
    '        <div><h1>Smart home library</h1><p>Room planning, local control and everyday Home Assistant fixes.</p></div>',
    '        <div role="search" class="lib-tools" hidden>',
    '          <label class="lib-search"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg><input type="search" aria-label="Search the library" placeholder="Search the library" autocomplete="off" maxlength="140" aria-controls="library-results"></label>',
    '          <select id="topic" aria-label="Filter by topic" aria-controls="library-results"><option value="">All topics</option>'+options+'</select>',
    '        </div>',
    '      </header>',
    '      <section class="lib-features" aria-labelledby="planning-paths">',
    '        <div class="lib-bar"><h2 id="planning-paths">Featured guides</h2>'+htmlLink('/guides/','All buyer guides')+'</div>',
    '        <div class="lib-trio">', featureCards,'        </div>',
    '      </section>',
    '      <div id="library-results">',
    '        <section class="lib-results" aria-labelledby="articles">',
    '          <div class="lib-bar"><h2 id="articles">All articles</h2><span class="lib-count" role="status">'+entries.length+' articles</span>',
    '            <button type="button" class="lib-reset" hidden>Clear filters</button>',
    '            <select id="order" aria-label="Sort articles" hidden><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="title">Title A to Z</option></select>',
    '          </div>',
    '          <div class="blog-list">',entries.map(result).join('\n'),'          </div>',
    '          <div class="lib-empty" hidden><h3>No matches found</h3><p>Try a broader term like “lighting” or “Thread”.</p></div>',
    '          <button type="button" class="lib-more" aria-controls="library-results" hidden>Show more articles</button>',
    '        </section>',
    '        <section class="lib-guides" aria-labelledby="buyer-guides"><div class="lib-bar"><h2 id="buyer-guides">Buyer guides</h2>'+htmlLink('/guides/','All guides')+'</div>',
    '          <div class="lib-directory">',list,'          </div>',
    '        </section>',
    '      </div>',
    '      <div class="lib-paths"><h2>Planning a home?</h2>'+htmlLink('/#how-it-works','How Tara Home works')+htmlLink('/#pricing','Compare kits')+htmlLink('/setup/','Setup & support')+'</div>'
  ].join('\n'));
  const out={'blog/index.html':library,'blog.html':library};
  // Prefer an article in the same subject with matching specific terms.
  const words = item=>new Set(item.slug.split('-').filter(w=>w.length>2&&!/^(home|assistant|with|without|how|smart|the|you|can|2026|one|will|need|does|for|what)$/.test(w)));
  function related(item) {
    const terms=words(item);
    const linked=new Set([...item.doc.querySelectorAll('.article-body a')].map(a=>a.getAttribute('href')));
    function score(other) {
      let n=other.tags.filter(tag=>item.tags.includes(tag)).length*2;
      if (other.tags[0]===item.tags[0]) n+=2;
      for(const w of words(other)) if(terms.has(w)) n+=w==='matter'||w==='thread'?2:5;
      if(linked.has(link(other.slug))) n-=1;
      return n;
    }
    const nearby=entries.filter(e=>e!==item).map(e=>[e,score(e)]).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([e])=>htmlLink(link(e.slug),e.title));
    const defaultGuide=topics.find(([id])=>id===item.tags[0])[2];
    const guide=guides.find(g=>g.slug===(/door-left|myggbett|smart-lock/.test(item.slug)?'how-many-door-window-sensors':defaultGuide));
    return nearby.join('\n          ')+ '\n          '+htmlLink('/guides/'+guide.slug+'/',guide.title);
  }
  for(const item of entries) {
    const {doc,slug,iso,category,date,tags}=item;
    const body=doc.querySelector('.article-body');
    const sources=doc.querySelector('.source-list');
    const cta=doc.querySelector('a.cta').closest('section');
    const camera=tags.includes('cameras')&&/camera|nvr|doorbell|secure-video/.test(slug);
    sources.id='library-sources';
    cta.className='block article-cta';
    cta.querySelector('.kicker')?.remove();
    if(cta.textContent.includes('Done setting this up yourself?')) {
      cta.querySelector('h2').textContent='Plan a room with Tara Home';
      cta.querySelector('p').textContent='Start with the rooms you use most, the devices you already have and the routines you want to keep.';
    }
    const action=cta.querySelector('.cta');
    action.href='/configurator/?kit='+(camera?'camera':'ai');
    action.textContent=camera?'Plan an AI + Camera Kit':'Plan an AI Kit';
    if(!cta.querySelector('[href="/#pricing"]')) action.insertAdjacentHTML('afterend',' '+htmlLink('/#pricing','Compare kits'));
    for(const a of [...body.querySelectorAll('[href="/configurator/"]'),...cta.querySelectorAll('[href="/configurator/"]')])a.href=action.getAttribute('href');
    const summary=doc.querySelector('.tldr');
    const label=summary.querySelector('.tldr-label');
    summary.remove();
    label.textContent='At a glance';
    label.parentNode.setAttribute('aria-label','At a glance');
    for(const el of body.querySelectorAll('.comparison-table,pre'))el.tabIndex=0;
    const headings=[...body.querySelectorAll('h2,h3')];
    const sections=headings.filter(h=>h.localName==='h2');
    const contents=(sections.length<3?headings:sections).map((h,i)=>{
      if(!h.id)h.id='section-'+(i+1);
      return '<a href="#'+escape(h.id)+'">'+escape(h.textContent.trim())+'</a>';
    });
    contents.push('<a href="#library-sources">Sources</a>','<a href="#library-next">Further reading</a>');
    const byline=doc.querySelector('.article-byline')?.textContent.trim()||'By Tara Home';
    const meta=date.replace(/\s*·\s*/g,' · ').split(' · ');
    const full=layout(pages.get(slug).html,[
      '      <article>',
      '        <div class="lib-crumb">'+htmlLink('/blog/','Library')+'<span aria-hidden="true">/</span><a href="/blog/?topic='+tags[0]+'">'+escape(titleFor(tags[0]))+'</a></div>',
      '        <header class="article-hero">',
      '          <div>'+(category===titleFor(tags[0])?'':'<p class="kicker">'+escape(category)+'</p>')+doc.querySelector('h1').outerHTML+doc.querySelector('.lede').outerHTML,
      '            <p class="article-meta"><span class="article-byline">'+escape(byline)+'</span><time datetime="'+iso+'">'+escape(meta[0])+'</time>'+(meta[1]?'<span>'+escape(meta[1])+'</span>':'')+'</p></div>',
      '          '+summary.outerHTML,
      '        </header>',
      '        <div class="lib-reading">',
      '          <nav class="lib-toc" aria-label="Article sections"><details open><summary>In this article</summary><div>'+contents.join('\n            ')+'</div></details></nav>',
      '          '+body.outerHTML,
      '        </div>',
      '        '+sources.outerHTML,
      '        <section class="lib-related"><h2 id="library-next">Further reading</h2><div>'+related(item)+'</div></section>',
      '        '+cta.outerHTML,
      '      </article>'
    ].join('\n'),slug);
    const test=parse(full);
    if(test.querySelectorAll('.article-body,.article-cta,.source-list,h1').length!==4)throw Error('Unexpected layout: '+slug);
    out['blog/'+slug+'/index.html']=full;
  }
  return out;
}

(async()=>{
  const posts=readdirSync('blog',{withFileTypes:true}).filter(d=>d.isDirectory()).map(({name:slug})=>({
    slug, html:read('blog/'+slug+'/index.html'),tags:classify(slug),extra:keywords[slug]||''
  }));
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome'});
  try {
    const page=await browser.newPage();
    await page.route('**/*',r=>r.abort());
    const output=await page.evaluate(render,{posts,index:read('blog/index.html'),topics:topics.map(([id,label,,guide])=>[id,label,guide]),featured});
    let changed=0;
    for(const [path,html] of Object.entries(output)) {
      const clean=html.replace(/[ \t]+$/gm,'');
      if(read(path)===clean)continue;
      writeFileSync(path,clean);
      changed++;
    }
    console.log(changed+' files updated.');
    console.log(posts.length+' posts, archive and alias rendered.');
  } finally {
    await browser.close();
  }
})();
