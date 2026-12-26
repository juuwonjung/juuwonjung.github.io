/* ---------- What I Do: tabs driven by scroll ---------- */
const section = document.querySelector('.alt');
const list = document.querySelector('.filters');
const dot = list.querySelector('.filter-dot');
const buttons = [...list.querySelectorAll('button')];
const feature = document.querySelector('.feature');
const el = {
  img: feature.querySelector('.ph'), live: document.getElementById('feat-live'),
  title: document.getElementById('feat-title'), year: document.getElementById('feat-year'),
  desc: document.getElementById('feat-desc')
};
// Placeholder content — swap in real projects later
// (slightly different gray per placeholder so you can see the image change — see tokens.css)
const items = [
  { label: 'Two focus group participants, faces blurred, writing at a table', color: 'var(--color-placeholder)', img: 'img/rwm/session.jpg', pos: '62% 50%', href: 'project-relational-world-model.html', title: 'Microsoft Research', year: '2026', desc: 'Envisioning the future of human-centered world models' },
  { label: 'Two LEDs on a breadboard blinking in front of a laptop', color: 'var(--color-placeholder-2)', video: 'video/prototyping-leds.mp4', fill: '29% 50%', href: 'project-picky.html', title: 'Picky', year: '2024', desc: 'Making a judgemental trashcan robot' },
  { label: 'Data Lifeboat phone clip', color: '#f9f9f9', video: 'video/data-lifeboat-phone.mp4', title: 'Flickr Foundation', year: '2025', desc: 'Creating explainer video for an archiving tool for Flickr photos' }
];
const pinned = matchMedia('(min-height: 620px)');   // scroll-locked tabs on every width (short landscape screens fall back to tapping)
const phone = matchMedia('(max-width: 720px)');
let active = 0, dotX = 0;

// Dot: shrink away, pop back in under the new tab
const centerOf = btn => btn.offsetLeft + btn.offsetWidth / 2 - dot.offsetWidth / 2;
const at = (x, sc) => `translateX(${x}px) scale(${sc})`;
const setDot = x => { dotX = x; dot.style.transform = at(x, 1); };
function moveDot(btn) {
  const from = dotX, to = centerOf(btn);
  dot.getAnimations().forEach(a => a.cancel());
  const shrink = dot.animate([{ transform: at(from, 1) }, { transform: at(from, 0) }],
    { duration: 180, easing: 'cubic-bezier(.55,0,1,.45)', fill: 'forwards' });
  shrink.onfinish = () => {
    setDot(to); shrink.cancel();
    dot.animate([{ transform: at(to, 0) }, { transform: at(to, 1.35), offset: 0.6 }, { transform: at(to, 1) }],
      { duration: 360, easing: 'ease-out' });
  };
}

/* Image: the new image slides in diagonally over the old one
   (top-left → bottom-right going forward, reversed going back) */
function makeLayer(it) {
  const layer = document.createElement('div');
  layer.className = 'ph-layer';
  layer.style.background = it.img ? `url(${it.img}) ${it.pos || 'center'} / cover no-repeat` : it.color;
  if (it.video) {   // small video, shown whole (not cropped) on the clip's own background
    layer.classList.add('ph-video');
    const v = Object.assign(document.createElement('video'), { src: it.video, autoplay: true, muted: true, loop: true, playsInline: true, preload: 'auto' });
    v.setAttribute('aria-hidden', 'true');
    if (it.fill) v.style.cssText = `position:absolute;inset:0;width:100%;height:100%;max-width:none;max-height:none;object-fit:cover;object-position:${it.fill}`;   // real footage: fills the frame; the value picks which part stays visible
    layer.appendChild(v);
  } else if (!it.img) {
    layer.innerHTML = `<span class="ph-label label"></span>`;
    layer.firstChild.textContent = it.label;
  }
  el.img.appendChild(layer);
  el.img.setAttribute('aria-label', it.label);
  return layer;
}
/* Scribble wipe: a diagonal wipe (top-left → bottom-right, reversed going back) made of thick round-ended
   brush strokes. Each stroke sweeps back and forth across the diagonal, so you see the marks as it fills in. */
function revealImage(it, dir = 1) {
  const layer = makeLayer(it);
  const w = el.img.clientWidth, h = el.img.clientHeight;
  const N = 7, DURATION = 1400, strokeLen = 0.45, gap = (1 - strokeLen) / (N - 1);
  const R2 = Math.SQRT1_2;
  const L = (w + h) * R2;                                         // length of the box along the wipe direction
  const spacing = L / (N - 1), r = spacing * 0.8;                 // strokes overlap so nothing is left uncovered
  const tMin = -h * R2 - r, tMax = w * R2 + r;                    // stroke travel along the other diagonal (caps start off-image)
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;   // smooth in and out
  const f = v => v.toFixed(1);
  const setClip = c => { layer.style.clipPath = c; };
  // A thick line with round ends, as a path
  const capsule = (x1, y1, x2, y2) => {
    const len = Math.hypot(x2 - x1, y2 - y1), dx = (x2 - x1) / len, dy = (y2 - y1) / len, qx = -dy * r, qy = dx * r;
    return `M${f(x1 + qx)} ${f(y1 + qy)}L${f(x2 + qx)} ${f(y2 + qy)}A${f(r)} ${f(r)} 0 0 0 ${f(x2 - qx)} ${f(y2 - qy)}` +
           `L${f(x1 - qx)} ${f(y1 - qy)}A${f(r)} ${f(r)} 0 0 0 ${f(x1 + qx)} ${f(y1 + qy)}Z`;
  };
  setClip('path("M0 0")');
  const start = performance.now();
  (function frame(now) {
    if (!layer.isConnected) return;
    const t = Math.min(1, (now - start) / DURATION);
    let d = '';
    for (let i = 0; i < N; i++) {
      const p = ease(Math.min(1, Math.max(0, (t - i * gap) / strokeLen)));
      if (p <= 0) continue;
      const s = (dir > 0 ? i : N - 1 - i) * spacing;              // where this stroke sits along the wipe direction
      const a = i % 2 ? tMax : tMin, b = i % 2 ? tMin : tMax;    // alternate sweep direction
      const tf = a + (b - a) * p;                                 // current front of the stroke
      const pt = v => [s * R2 + v * R2, s * R2 - v * R2];         // point at offset s along (1,1)/√2 and v along (1,-1)/√2
      const [x1, y1] = pt(a), [x2, y2] = pt(tf);
      if (Math.hypot(x2 - x1, y2 - y1) > 0.5) d += capsule(x1, y1, x2, y2);
    }
    setClip(d ? `path("${d}")` : 'path("M0 0")');
    if (t < 1) return requestAnimationFrame(frame);
    setClip('none');
    while (layer.previousElementSibling) layer.previousElementSibling.remove();   // drop older images
  })(start);
}

/* Text: old lines slide up and out, new lines slide up into view, one after another */
function setLines(node, text) {
  node.textContent = '';
  const words = text.split(' ').map((w, i) => {
    const sp = document.createElement('span'); sp.textContent = (i ? ' ' : '') + w; node.appendChild(sp); return sp;
  });
  const lines = [];
  words.forEach(w => {
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.top - w.offsetTop) < 4) last.text += w.textContent;
    else lines.push({ top: w.offsetTop, text: w.textContent.trimStart() });
  });
  node.innerHTML = '';
  lines.forEach(l => {
    const line = document.createElement('span'); line.className = 'line';
    const inner = document.createElement('span'); inner.className = 'line-inner'; inner.textContent = l.text;
    line.appendChild(inner); node.appendChild(line);
  });
  return [...node.querySelectorAll('.line-inner')];
}
const EASE_OUT = 'cubic-bezier(.22,1,.36,1)';
// Items with an href make the whole feature clickable (one link stretched over image + text)
const featLink = feature.appendChild(Object.assign(document.createElement('a'), { className: 'feat-link' }));
function setLink(it) {
  featLink.hidden = !it.href;
  if (it.href) { featLink.href = it.href; featLink.setAttribute('aria-label', 'View project: ' + it.desc); }
}
let textToken = 0;
function swapText(it) {
  setLink(it);
  const token = ++textToken;
  el.live.textContent = `${it.title}, ${it.year}. ${it.desc}`;
  const old = [...feature.querySelectorAll('.text .line-inner')];
  old.forEach(n => { n.getAnimations().forEach(a => a.cancel()); n.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-110%)' }], { duration: 220, easing: 'cubic-bezier(.55,0,1,.45)', fill: 'forwards' }); });
  setTimeout(() => {
    if (token !== textToken) return;
    const lines = [...setLines(el.title, it.title), ...setLines(el.year, it.year), ...setLines(el.desc, it.desc)];
    lines.forEach((n, k) => n.animate(
      [{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }],
      { duration: 650, delay: k * 70, easing: EASE_OUT, fill: 'backwards' }));
  }, 230);
}
const renderText = it => { setLines(el.title, it.title); setLines(el.year, it.year); setLines(el.desc, it.desc); };

function setActive(i) {
  if (i === active) return;
  const dir = i > active ? 1 : -1;
  active = i;
  buttons.forEach((b, j) => b.setAttribute('aria-pressed', j === i ? 'true' : 'false'));
  moveDot(buttons[i]);
  if (!pinned.matches) slideTabs();
  revealImage(items[i], dir);
  swapText(items[i]);
}
makeLayer(items[0]);   // first image, no animation
renderText(items[0]);
setLink(items[0]);

// How far through the pinned section are we? (0 → 1)
// If the pinned block is taller than the screen, it sticks with its bottom on-screen
const header = document.querySelector('.site');
const pin = document.querySelector('.alt-pin');
// Where the pinned block locks. If it's taller than the screen (e.g. tablet), lock as soon as
// "See full list" is on screen, as long as the full intro text under "What I Do" is still visible.
// Phone: browser toolbars grow/shrink innerHeight while scrolling, which made the lock point differ by direction.
// Use the fixed small-viewport height instead, and hide the "What I Do" heading under the nav on lock.
const probe = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'vh-probe' }));
const viewH = () => (phone.matches && probe.offsetHeight) || innerHeight;
function stickTop() {
  const H = viewH();
  if (phone.matches) {
    const pr = pin.getBoundingClientRect();
    const introTop = document.querySelector('.alt .intro').getBoundingClientRect().top - pr.top;
    const seeBottom = document.querySelector('.see-all').getBoundingClientRect().bottom - pr.top;
    const navH = header.offsetHeight, margin = 16;
    let t = Math.min(navH + margin - introTop, 0);                  // intro text right under the nav (heading hidden)
    if (seeBottom + t > H - margin) t = H - margin - seeBottom;     // "See full list" must stay on screen
    return Math.min(0, t);
  }
  if (pin.offsetHeight <= innerHeight) return 0;
  const pr = pin.getBoundingClientRect();
  const filtersTop = list.getBoundingClientRect().top - pr.top;
  const seeBottom = document.querySelector('.see-all').getBoundingClientRect().bottom - pr.top;
  const navH = header.offsetHeight, margin = 24;
  // Lock once "See full list" is on screen. The heading/intro may scroll under the nav (so the lock
  // happens later) — the image keeps its ratio instead of being squeezed. Tabs always stay below the nav.
  let t = Math.min(0, innerHeight - seeBottom - margin);
  if (filtersTop + t < navH + margin) t = navH + margin - filtersTop;
  return Math.min(0, t);
}
const pinRange = () => section.offsetHeight - pin.offsetHeight;
// Tablet: if tabs + image + "See full list" can't fit on screen, shrink the image — height and width together,
// so its ratio never changes — but never below a readable minimum (then the lock just happens later, see stickTop)
const tablet = matchMedia('(max-width: 1024px)');   // tablet + phone
const MIN_IMG_H = 300;
function fitTablet() {
  const img = document.querySelector('.feature .ph');
  img.style.height = '';
  if (!tablet.matches || !pinned.matches || phone.matches) return;
  const filtersTop = list.getBoundingClientRect().top;
  const seeBottom = document.querySelector('.see-all').getBoundingClientRect().bottom;
  const needed = (seeBottom - filtersTop) + header.offsetHeight + 24 * 2;
  if (needed > innerHeight) img.style.height = Math.max(MIN_IMG_H, img.offsetHeight - (needed - innerHeight)) + 'px';
}
const placePin = () => { fitTablet(); pin.style.top = stickTop() + 'px'; };
function progress() {
  const r = section.getBoundingClientRect();
  return Math.min(1, Math.max(0, (stickTop() - r.top) / pinRange()));
}
// Phone: the tab bar slides sideways with the scroll, so the tab being reached glides to the center of the screen
function slideTabs() {
  if (!phone.matches) { list.scrollLeft = 0; return; }
  const n = buttons.length;
  const u = pinned.matches ? Math.min(n - 1, Math.max(0, progress() * n - 0.5)) : active;
  const mid = b => b.offsetLeft + b.offsetWidth / 2;
  const k = Math.min(n - 2, Math.floor(u)), f = u - k;
  const want = mid(buttons[k]) + (mid(buttons[k + 1]) - mid(buttons[k])) * f;   // x (inside the bar) that should sit at screen center
  list.scrollLeft = want - (document.documentElement.clientWidth / 2 - list.getBoundingClientRect().left);
}
function onScroll() {
  slideTabs();
  if (!pinned.matches) return;
  setActive(Math.min(buttons.length - 1, Math.floor(progress() * buttons.length)));
}
addEventListener('scroll', onScroll, { passive: true });

// Clicking a tab scrolls to its part of the section (or just switches on small screens)
buttons.forEach((btn, i) => btn.addEventListener('click', () => {
  if (!pinned.matches) return setActive(i);
  scrollTo({ top: tabTop(i), behavior: 'smooth' });
}));

// One scroll gesture = one tab. A hard flick can't skip tabs:
// we move one step, then ignore the rest of that gesture (incl. trackpad momentum).
let locked = false, lastWheel = 0, stepAt = 0, lastAbs = 0;
function tabTop(i) {
  return section.getBoundingClientRect().top + scrollY - stickTop() + pinRange() * (i + 0.5) / buttons.length;
}
function step(i) {
  locked = true; stepAt = performance.now();
  scrollTo({ top: tabTop(i), behavior: 'smooth' });
}
addEventListener('wheel', e => {
  if (!pinned.matches || e.deltaY === 0) return;
  const now = performance.now();
  const abs = Math.abs(e.deltaY);
  // Unlock when the gesture ends (short pause) OR a fresh flick starts mid-momentum
  // (scroll speed suddenly jumps up) — so quick repeated flicks can skip through.
  if (locked && ((now - lastWheel > 120 && now - stepAt > 250) ||
                 (abs > lastAbs * 1.6 && abs > 12 && now - stepAt > 180))) locked = false;
  lastWheel = now; lastAbs = abs;
  const r = section.getBoundingClientRect(), dir = Math.sign(e.deltaY);
  const T = stickTop();
  const inside = r.top <= T + 2 && r.bottom >= innerHeight - 2;
  if (inside) {
    const next = active + dir;
    if (next < 0) { if (locked) e.preventDefault(); return; }             // new gesture exits upward
    if (next >= buttons.length) {                                         // exit downward → land on Awards
      e.preventDefault();
      if (!locked) {
        locked = true; stepAt = now;
        const aw = document.querySelector('.awards');
        scrollTo({ top: aw.getBoundingClientRect().top + scrollY - header.offsetHeight, behavior: 'smooth' });
      }
      return;
    }
    e.preventDefault();
    if (!locked) step(next);
    return;
  }
  // About to fly into the section from above or below? Land on the first/last tab.
  if (dir > 0 && r.top > T + 2 && r.top - e.deltaY < T) { e.preventDefault(); if (!locked) step(0); }
  else if (dir < 0 && r.bottom < innerHeight - 2 && r.bottom - e.deltaY > innerHeight) { e.preventDefault(); if (!locked) step(buttons.length - 1); }
  else if (locked) e.preventDefault();
}, { passive: false });

/* ---------- Sticky nav state ---------- */
function updateHeader() {
  header.classList.toggle('scrolled', scrollY > 10);
  const mid = header.offsetHeight / 2;
  const overDark = [...document.querySelectorAll('.alt')].some(el => {
    const r = el.getBoundingClientRect(); return r.top <= mid && r.bottom >= mid;
  });
  header.classList.toggle('on-dark', overDark);
  const aw = document.querySelector('.awards').getBoundingClientRect();
  header.classList.toggle('on-surface', aw.top <= mid && aw.bottom >= mid);
}
addEventListener('scroll', updateHeader, { passive: true });
updateHeader();

const placeDot = () => setDot(centerOf(buttons[active]));
placeDot();
// measure the footer so Awards + footer fit exactly one screen under the nav
const setFooterH = () => document.documentElement.style.setProperty('--footer-h', document.querySelector('footer').offsetHeight + 'px');
setFooterH();
placePin();
addEventListener('resize', () => { setFooterH(); placePin(); placeDot(); renderText(items[active]); onScroll(); });
slideTabs();
if (document.fonts) document.fonts.ready.then(() => { placeDot(); placePin(); slideTabs(); });
