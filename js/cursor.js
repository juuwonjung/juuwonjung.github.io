/* ---------- Custom cursor ---------- */
(() => {
  const CLICKABLE = 'a, button, .card, .award, .gfom-prompt';   // everything that should switch the cursor to its link state
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const c = document.querySelector('.cursor');
  const thumb = c.querySelector('.cursor-thumb');
  let thumbRow = null;
  let x = -100, y = -100, cx = x, cy = y;
  // carry the pointer across page loads so the cursor is already there on arrival (no wait for the first mousemove)
  try {
    const saved = JSON.parse(sessionStorage.getItem('cursor-pos'));
    if (saved) {
      x = cx = saved.x; y = cy = saved.y;
      c.classList.add('is-visible');
      const el = document.elementFromPoint(x, y);
      c.classList.toggle('is-link', !!(el && el.closest(CLICKABLE)));
    }
  } catch (_) {}
  addEventListener('pagehide', () => {
    try { sessionStorage.setItem('cursor-pos', JSON.stringify({ x, y })); } catch (_) {}
  });
  // The whole blob (not just its centre) counts as the pointer: if the centre isn't on a clickable but any part of the circle is, that clickable is the target
  const R = 10;   // R: blob radius in px (blob is 20px wide)
  const OFFSETS = [[R, 0], [-R, 0], [0, R], [0, -R], [R * .7, R * .7], [-R * .7, R * .7], [R * .7, -R * .7], [-R * .7, -R * .7]];
  let hit = null;
  function linkUnder(px, py, target) {
    const direct = target && target.closest && target.closest(CLICKABLE);
    if (direct) return direct;
    for (const [dx, dy] of OFFSETS) {
      const el = document.elementFromPoint(px + dx, py + dy), l = el && el.closest(CLICKABLE);
      if (l) return l;
    }
    return null;
  }
  addEventListener('click', e => {   // a click that landed beside the link but inside the circle goes to the link
    if (hit && !e.target.closest(CLICKABLE) && !e.defaultPrevented) { e.preventDefault(); e.stopPropagation(); hit.click(); }
  }, true);
  addEventListener('mousemove', e => {
    x = e.clientX; y = e.clientY;
    c.classList.add('is-visible');
    hit = linkUnder(x, y, e.target);
    c.classList.toggle('is-link', !!hit);
    const row = e.target.closest('.wrow:not(.whead)');
    if (row && row !== thumbRow) {
      thumbRow = row;
      const src = row.dataset.thumbVideo;
      if (src) {
        thumb.textContent = '';
        const v = document.createElement('video');
        Object.assign(v, { src, autoplay: true, muted: true, loop: true, playsInline: true });
        thumb.append(v);
        v.play().catch(() => {});
      } else if ('thumbSoon' in row.dataset) {   // not public yet: just COMING SOON on the gradient
        thumb.innerHTML = '<div class="soon"><span class="label">COMING SOON</span></div>';
      } else if (row.dataset.thumbImg) {   // photo with a logo on top, same as the home page card
        thumb.textContent = '';
        const box = document.createElement('div'); box.className = 'ph-photo';
        box.append(Object.assign(new Image(), { src: row.dataset.thumbImg, alt: '' }));
        if (row.dataset.thumbLogo) box.append(Object.assign(new Image(), { src: row.dataset.thumbLogo, alt: '', className: 'ph-logo' }));
        thumb.append(box);
      } else thumb.textContent = String([...row.parentNode.querySelectorAll('.wrow:not(.whead)')].indexOf(row) + 1).padStart(2, '0');
    } else if (!row) thumbRow = null;
    if (!!row !== c.classList.contains('is-thumb')) { cx = x; cy = y; }   // snap on swap so it doesn't slide in from where the lagging circle was
    c.classList.toggle('is-thumb', !!row);
  });
  document.addEventListener('mouseleave', () => { c.classList.remove('is-visible', 'is-thumb'); thumbRow = null; });
  addEventListener('mousedown', () => c.classList.add('is-down'));
  addEventListener('mouseup', () => c.classList.remove('is-down'));
  let last = performance.now();
  (function follow(now) {
    const dt = Math.min(now - last, 50); last = now;
    const k = c.classList.contains('is-thumb') ? 1 : 1 - Math.pow(1 - 0.6, dt / 16.67);   // thumbnail sticks to the pointer   // frame-rate independent smoothing
    cx += (x - cx) * k; cy += (y - cy) * k;
    c.style.transform = `translate(${cx}px, ${cy}px)`;
    requestAnimationFrame(follow);
  })(last);
})();
