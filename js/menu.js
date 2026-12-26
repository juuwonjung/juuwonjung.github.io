/* ---------- Mobile: the logo blob is the menu button (drops the page links down) ---------- */
(() => {
  const site = document.querySelector('.site');
  const logo = site.querySelector('.logo');
  const menu = document.getElementById('site-menu');
  const mobile = matchMedia('(max-width: 720px)');
  const set = on => {
    site.classList.toggle('menu-open', on);
    logo.setAttribute('aria-expanded', on);
    logo.setAttribute('aria-label', on ? 'Close menu' : 'Open menu');
  };
  function sync() {
    if (mobile.matches) {
      logo.setAttribute('role', 'button');
      logo.setAttribute('aria-controls', 'site-menu');
      set(false);
    } else {
      site.classList.remove('menu-open');
      ['role', 'aria-controls', 'aria-expanded'].forEach(a => logo.removeAttribute(a));
      logo.setAttribute('aria-label', 'Home');
    }
  }
  logo.addEventListener('click', e => {
    if (!mobile.matches) return;
    e.preventDefault();
    set(!site.classList.contains('menu-open'));
  });
  menu.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  document.addEventListener('click', e => { if (mobile.matches && !site.contains(e.target)) set(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && site.classList.contains('menu-open')) set(false); });
  // crossing the breakpoint is a layout switch, not a menu action: skip the slide/fade
  mobile.addEventListener('change', () => {
    site.classList.add('no-anim');
    sync();
    requestAnimationFrame(() => requestAnimationFrame(() => site.classList.remove('no-anim')));
  });
  sync();
})();
