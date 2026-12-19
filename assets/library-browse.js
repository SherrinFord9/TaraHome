(() => {
  const toc = document.querySelector('.lib-toc details');
  if (toc) {
    const compact = matchMedia('(max-width: 850px)');
    const resize = () => { toc.open = !compact.matches; };
    resize();
    compact.addEventListener('change', resize);
    const anchors = [...toc.querySelectorAll('a')];
    const sections = anchors.map(a => document.getElementById(a.hash.substring(1)));
    let current, pending;
    function highlight() {
      pending = false;
      const threshold = Math.min(200, innerHeight / 3);
      let next;
      sections.forEach((el, i) => {
        if (el && el.getBoundingClientRect().top <= threshold) next = anchors[i];
      });
      if (next === current) return;
      current?.removeAttribute('aria-current');
      current = next;
      current?.setAttribute('aria-current', 'location');
    }
    highlight();
    window.addEventListener('scroll', () => {
      if (!pending) requestAnimationFrame(highlight);
      pending = true;
    }, {passive: true});
    return;
  }

  const root = document.querySelector('.lib-index');
  if (!root) return;
  const find = selector => root.querySelector(selector);
  const query = find('input[type="search"]');
  const topic = find('#topic');
  const order = find('#order');
  const list = find('.blog-list');
  const more = find('.lib-more');
  const reset = find('.lib-reset');
  const pageSize = 12;
  let limit, lastOrder;
  const normalize = text => text.toLowerCase().normalize('NFKD')
    .replace(/\p{M}/gu, '').replace(/\bwi[\s‑-]+fi\b/g,'wifi').replace(/\bz[\s‑-]+wave\b/g,'zwave')
    .replace(/['’]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const labels = new Map([...topic.options].map(o => [o.value,o.text]));
  function record(node) {
    const tags = (node.dataset.topics || '').split(' ').filter(Boolean);
    const title = node.querySelector('h3').textContent;
    const words = [node.pathname, title, ...[...node.querySelectorAll('p')].map(p=>p.textContent),
      node.dataset.keywords || '', ...tags.map(t=>labels.get(t))];
    return {node, title, tags, text:normalize(words.join(' '))};
  }
  const posts = [...list.children].map(record);
  const guides = [...find('.lib-directory').children].map(record);
  const options = {newest:posts, oldest:[...posts].reverse(),
    title:[...posts].sort((a,b)=>a.title.localeCompare(b.title,'en'))};

  function update() {
    const terms = normalize(query.value).split(' ').filter(Boolean);
    const filtered = Boolean(topic.value || query.value.trim());
    const match = item => terms.every(word => item.text.includes(word));
    const sorted = options[order.value];
    if (lastOrder !== order.value) {
      if (lastOrder || order.value !== 'newest') list.append(...sorted.map(p=>p.node));
      lastOrder = order.value;
    }
    let count = 0;
    for (const post of sorted) {
      const show = (!topic.value || post.tags.includes(topic.value)) && match(post);
      post.node.hidden = !show || ++count > limit;
    }
    let guideCount = 0;
    for (const guide of guides) {
      guide.node.hidden = Boolean(topic.value) || !match(guide);
      if (!guide.node.hidden) guideCount++;
    }
    find('.lib-features').hidden = filtered;
    find('.lib-guides').hidden = !guideCount;
    find('.lib-empty').hidden = count + guideCount > 0;
    find('#articles').textContent = filtered ? 'Search results' : 'All articles';
    find('.lib-count').textContent = Math.min(limit,count) + ' of ' + count +
      (count === 1 ? ' article' : ' articles') +
      (filtered && guideCount ? ' + '+guideCount+(guideCount === 1?' guide':' guides') : '');
    order.hidden = count < 2;
    reset.hidden = !filtered && order.value === 'newest';
    more.hidden = count <= limit;
    const next = Math.min(pageSize, count - limit);
    if (next > 0) more.textContent = 'Show '+next+' more '+(next === 1 ? 'article' : 'articles');
  }
  function save() {
    const url = new URL(location.href);
    const params = {q:query.value.trim(),topic:topic.value,
      sort:order.value === 'newest' ? '' : order.value,show:limit > pageSize ? limit : ''};
    for (const [key,value] of Object.entries(params)) {
      if (value) url.searchParams.set(key,value);
      else url.searchParams.delete(key);
    }
    history.replaceState(history.state,'',url);
  }
  function restore() {
    const params = new URLSearchParams(location.search);
    query.value = (params.get('q') || '').slice(0,query.maxLength);
    topic.value = labels.has(params.get('topic')) ? params.get('topic') : '';
    order.value = Object.hasOwn(options,params.get('sort')) ? params.get('sort') : 'newest';
    limit = Math.max(pageSize, Math.min(posts.length, parseInt(params.get('show'),10)||0));
    update();
  }
  function change() {
    limit = pageSize;
    update();
    save();
  }
  query.addEventListener('input', change);
  topic.addEventListener('change', change);
  order.addEventListener('change', change);
  reset.addEventListener('click', () => {
    query.value = topic.value = '';
    order.value = 'newest';
    change();
    query.focus();
  });
  more.addEventListener('click', () => {
    const shown = list.querySelectorAll('a:not([hidden])').length;
    limit += pageSize;
    update();
    save();
    list.querySelectorAll('a:not([hidden])')[shown]?.focus();
  });
  window.addEventListener('popstate',restore);
  restore();
  find('.lib-tools').hidden = false;
})();
