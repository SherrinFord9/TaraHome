(() => {
  const brand = '<a href="/" class="th-brand" aria-label="Tara Home"><span class="th-mark" aria-hidden="true"></span>Tara Home</a>';
  const nav = [
    ['/#how-it-works', 'How it works'], ['/#compare', 'Compare'], ['/#pricing', 'Kits & pricing'],
    ['/guides/', 'Buying guides'], ['/blog/', 'Library'], ['/setup/', 'Support']
  ];
  const links = items => items.map(([url, label]) => '<a href="' + url + '">' + label + '</a>').join('');
  const header = `<header class="th-head"><div class="th-bar">${brand}
    <nav aria-label="Main" id="th-links">${links(nav)}</nav>
    <a class="th-start" href="/configurator/">Plan my home <span aria-hidden="true">↗</span></a>
    <button type="button" class="th-open" aria-expanded="false" aria-controls="th-links" aria-label="Open navigation"><span></span><span></span></button>
  </div></header>`;
  const footer = `<footer class="th-foot">
    <div class="th-foot-inner">
      <div>${brand}<p>Local smart home kits.<br>Planned in Spokane, Washington.</p><a href="mailto:hello@tarahome.ai">hello@tarahome.ai</a></div>
      <div><strong>Plan</strong>${links([['/#pricing','Kits & pricing'],['/configurator/','Home planner'],['/smart-home-kit/','What’s included'],['/smart-home/','Room by room'],['/spokane-smart-home/','Spokane'],['/no-subscription-smart-home/','Local routines']])}</div>
      <div><strong>Explore</strong>${links([['/#how-it-works','How it works'],['/#tour','App tour'],['/#compatibility','Device compatibility'],['/#future','Future robotics'],['/blog/','Library'],['/guides/','Buyer guides'],['/tara-assistant/','Tara Assistant'],['/camera-kit/','Camera coverage']])}</div>
      <div><strong>Support</strong>${links([['/setup/','Setup center'],['/setup/voice/','Voice setup'],['/#faq','FAQs'],['/privacy/','Privacy'],['/terms/','Terms']])}</div>
    </div><div class="th-base">© 2026 Tara Home<a href="#top" data-up>Back to top ↑</a></div>
  </footer>`;
  if (typeof document === 'undefined') {
    module.exports = {header, footer};
    return;
  }
  for (const [name, html] of Object.entries({header, footer})) {
    const container = document.querySelector('[data-tara-' + name + ']');
    if (container && !container.firstElementChild) container.innerHTML = html;
  }
  const menu = document.querySelector('.th-open');
  if (menu) {
    const scope = menu.closest('.th-head');
    function setOpen(open) {
      scope.toggleAttribute('data-open', open);
      menu.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    }
    menu.onclick = () => {
      const open = !scope.hasAttribute('data-open');
      setOpen(open);
      if (open) scope.querySelector('nav a').focus();
    };
    for (const link of scope.querySelectorAll('nav a')) {
      if (link.pathname === location.pathname && !link.hash) link.setAttribute('aria-current','page');
    }
    document.addEventListener('click', e => {
      if (scope.hasAttribute('data-open') && (!scope.contains(e.target) || e.target.closest('a'))) setOpen(false);
    });
    scope.addEventListener('focusout', e => {if (e.relatedTarget && !scope.contains(e.relatedTarget)) setOpen(false)});
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && scope.hasAttribute('data-open')) {setOpen(false);menu.focus()}
    });
  }
  document.querySelector('[data-up]')?.addEventListener('click', e => {
    e.preventDefault();window.scrollTo(0,0);document.querySelector('.th-brand')?.focus({preventScroll:true});
  });
  // Animate only on arrival; the static pages stay visible without JS or motion.
  if ('IntersectionObserver' in window && Element.prototype.animate) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const entrance = new IntersectionObserver(entries => {
      for (const {target,isIntersecting} of entries) {
        if (!isIntersecting) continue;
        entrance.unobserve(target);
        if (reduce.matches || target.matches(':focus-within')) continue;
        const stagger = target.matches('.device,.kit-options article,.lib-features a')
          ? Array.from(target.parentElement.children).indexOf(target) * 65 : 0;
        target.animate([
          {opacity:0,transform:'translateY(22px)'},
          {opacity:1,transform:'translateY(0)'}
        ], {duration:560,delay:stagger,easing:'cubic-bezier(.18,.64,.26,1)',fill:'backwards'});
      }
    });
    document.querySelectorAll('.home-heading,.routine-grid,.device,.local-band,.kit-options article,.handoff li,.common details,.close-home #cta,.buyer-spread,.lib-features a,.walk-cover,.article-hero .tldr').forEach(el=>entrance.observe(el));
  }
})();
