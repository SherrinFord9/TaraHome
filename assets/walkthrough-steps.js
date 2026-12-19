(() => {
  const outline = document.querySelector('.walk-manual .walk-outline');
  if (!outline) return;

  const links = [...outline.querySelectorAll('a')];
  const steps = links.map(link => document.getElementById(link.hash.slice(1)));
  const pager = document.createElement('nav');
  pager.className = 'walk-pager';
  pager.setAttribute('aria-label', 'Setup steps');
  const previous = document.createElement('a');
  const next = document.createElement('a');
  const jump = document.createElement('select');
  jump.setAttribute('aria-label', 'Jump to step');
  for (const link of links) jump.add(new Option(link.textContent, link.hash));
  jump.addEventListener('change', () => {
    location.hash = jump.value;
  });
  pager.append(previous, jump, next);
  outline.after(pager);

  const model = document.querySelector('.walk-model');
  let active = -1;
  function updateNext() {
    const needsCheck = active === 0 && model && !model.querySelector('[value="new"]:checked');
    if (needsCheck) {
      next.href = '#model';
      next.textContent = 'Check';
      return;
    }
    next.href = links[active + 1]?.hash || '/setup/';
    next.textContent = active < links.length - 1 ? 'Next' : 'Done';
  }
  model?.addEventListener('change', updateNext);

  function update() {
    // Match the sticky pager and the section scroll margin on small screens.
    const boundary = pager.offsetHeight + 32;
    let index = 0;
    for (let i = 1; i < steps.length; i++) {
      if (steps[i].getBoundingClientRect().top > boundary) break;
      index = i;
    }
    if (index === active) return;
    links[active]?.removeAttribute('aria-current');
    active = index;
    links[index].setAttribute('aria-current', 'step');
    jump.selectedIndex = index;
    previous.href = links[index - 1]?.hash || '#top';
    previous.textContent = index ? 'Back' : 'Top';
    updateNext();
  }
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  window.addEventListener('pageshow', update);
  update();
})();
