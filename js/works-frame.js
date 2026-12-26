/* ---------- Mobile: Selected Works as one frame (sharp image cuts, note icon shows details) ---------- */
(() => {
  const frame = document.getElementById('works-frame');
  if (!frame) return;
  const slidesEl = frame.querySelector('.hero-slides');
  const info = document.getElementById('works-info');
  const btn = frame.querySelector('.hero-blob');
  const grays = ['#D9D9D9', '#C4C4C4', '#E4E4E4', '#CFCFCF'];
  const projects = [...document.querySelectorAll('#works .card')].map(c => ({
    title: c.querySelector('h3').textContent,
    desc: c.querySelector('p.small').textContent,
    tags: [...c.querySelectorAll('.tag')].map(t => t.textContent),
    href: c.querySelector('.card-link')?.getAttribute('href'),
    img: c.querySelector('.ph-photo img')?.getAttribute('src'),
    logo: !!c.querySelector('.ph-logo'),
  }));
  const mobile = matchMedia('(max-width: 720px)');
  let i = 0, timer;

  // Icon morph: menu bars <-> Material arrow_downward. Each bar is a rigid piece that keeps its thickness while it
  // rotates and moves into place (stem = top bar turned -90°, wings = lower bars turned ±45°), so nothing swells.
  // The 3 arrow pieces tile the exact icon; the exact icon path is swapped in when the motion lands.
  const icon = document.getElementById('works-icon');
  const ARROW_D = 'M440-800v487L216-537l-56 57 320 320 320-320-56-57-224 224v-487h-80Z';
  const DEG = Math.PI / 180;
  const loc = (pts, c, a) => pts.map(([x, y]) => {          // global point -> piece-local (inverse rotation)
    const dx = x - c[0], dy = y - c[1], k = Math.cos(a), s = Math.sin(a);
    return [dx * k + dy * s, -dx * s + dy * k];
  });
  const PIECES = [
    { // top bar -> stem
      from: { c: [480, -680], a: 0, p: [[-360,-40],[360,-40],[360,40],[-360,40],[-360,40]] },
      to: { c: [480, -556.5], a: -90 * DEG, g: [[440,-313],[440,-800],[520,-800],[520,-313],[520,-313]] } },
    { // middle bar -> left wing
      from: { c: [480, -480], a: 0, p: [[-360,-40],[0,-40],[360,-40],[360,40],[-360,40]] },
      to: { c: [334, -362], a: 45 * DEG, g: [[216,-537],[440,-313],[480,-313],[480,-160],[160,-480]] } },
    { // bottom bar -> right wing
      from: { c: [360, -280], a: 0, p: [[240,-40],[240,40],[-240,40],[-240,-40],[-100,-40]] },
      to: { c: [626, -362], a: -45 * DEG, g: [[744,-537],[800,-480],[480,-160],[480,-313],[520,-313]] } },
  ];
  PIECES.forEach(q => { q.to.p = loc(q.to.g, q.to.c, q.to.a); });
  const pieceD = (q, e) => {
    const mix = (u, v) => u + (v - u) * e;
    const c = [mix(q.from.c[0], q.to.c[0]), mix(q.from.c[1], q.to.c[1])], a = mix(q.from.a, q.to.a);
    const k = Math.cos(a), s = Math.sin(a);
    return 'M' + q.from.p.map((f, n) => {
      const x = mix(f[0], q.to.p[n][0]), y = mix(f[1], q.to.p[n][1]);
      return (c[0] + x * k - y * s).toFixed(1) + ' ' + (c[1] + x * s + y * k).toFixed(1);
    }).join('L') + 'Z';
  };
  let prog = 0, raf;                                       // 0 = menu, 1 = arrow
  function morph(to) {
    cancelAnimationFrame(raf);
    const from = prog, t0 = performance.now(), dur = 350;
    const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;   // ease-in-out
    (function step(now) {
      const t = Math.min((now - t0) / dur, 1);
      prog = from + (to - from) * ease(t);
      icon.setAttribute('d', t === 1 && to === 1 ? ARROW_D : PIECES.map(q => pieceD(q, prog)).join(''));
      if (t < 1) raf = requestAnimationFrame(step);
    })(t0);
  }

  projects.forEach((p, n) => {
    const s = document.createElement('div');
    s.className = 'hero-slide';
    s.style.background = grays[n % grays.length];
    const vid = document.querySelectorAll('#works .card')[n].querySelector('.ph-agfom video');
    const soon = document.querySelectorAll('#works .card')[n].querySelector('.ph-soon .soon');
    if (soon) {   // not public yet: lock + COMING SOON, same as the desktop card
      s.style.background = '#0674b0 url(img/kindos/gradient.jpg?v=3) center / cover no-repeat';
      s.append(soon.cloneNode(true));
    } else if (vid) {   // AGFOM: its thumbnail clip, scaled to fit on the clip's own background
      s.style.background = '#000';
      const v = vid.cloneNode();
      v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain';
      s.appendChild(v);
    } else if (p.logo) {   // photo with a logo on top, same as the desktop card
      s.classList.add('ph-photo');
      s.append(...[...document.querySelectorAll('#works .card')[n].querySelectorAll('.ph-photo img')].map(m => m.cloneNode()));
    } else if (p.img) s.style.background = `url(${p.img}) center / cover no-repeat`;
    else s.textContent = n + 1;   // placeholder label so the cuts are visible
    slidesEl.appendChild(s);
  });
  const slides = [...slidesEl.children];

  function render() {
    slides.forEach((s, n) => s.classList.toggle('on', n === i));
    const p = projects[i];
    info.innerHTML = '';
    const h = document.createElement('h3'); h.textContent = p.title;
    const d = document.createElement('p'); d.textContent = p.desc;
    const ul = document.createElement('ul'); ul.className = 'tags';
    p.tags.forEach(t => { const li = document.createElement('li'); li.className = 'tag label'; li.textContent = t; ul.appendChild(li); });
    info.append(h, d, ul);
    if (p.href) info.append(Object.assign(document.createElement('a'), { className: 'info-link label', href: p.href, textContent: 'VIEW PROJECT' }));
  }
  const go = n => { i = (n + projects.length) % projects.length; render(); };
  const open = () => frame.classList.contains('show-info');
  function start() {
    clearInterval(timer);
    if (mobile.matches && !open()) timer = setInterval(() => go(i + 1), 1800);
  }
  function setInfo(on) {
    frame.classList.toggle('show-info', on);
    info.setAttribute('aria-hidden', !on);
    btn.setAttribute('aria-expanded', on);
    btn.setAttribute('aria-label', on ? 'Hide project details' : 'Show project details');
    morph(on ? 1 : 0);
    start();
  }

  btn.addEventListener('click', e => { e.stopPropagation(); setInfo(!open()); });
  frame.addEventListener('click', () => { if (!open()) { go(i + 1); start(); } });  // tap image = next
  mobile.addEventListener('change', () => { setInfo(false); start(); });
  render(); start();
})();

/* ---------- Tablet/desktop: each Selected Works card shows its own static image (1, 2, 3, 4) ---------- */
(() => {
  const grays = ['#D9D9D9', '#C4C4C4', '#E4E4E4', '#CFCFCF'];
  document.querySelectorAll('#works .card .ph').forEach((ph, n) => {
    if (ph.classList.contains('ph-agfom') || ph.classList.contains('ph-photo') || ph.classList.contains('ph-soon')) return;   // shows its real video / image instead
    ph.classList.add('ph-cycle');
    const s = document.createElement('div');
    s.className = 'ph-slide on';
    s.style.background = grays[n % grays.length];
    s.textContent = n + 1;   // placeholder label
    ph.appendChild(s);
  });
})();
