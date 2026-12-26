/* ---------- Awards: description slides up on hover, out (upward) on leave — same motion as What I Do ---------- */
(() => {
  // Hover animation is desktop only; on tablet and touch the text is simply shown
  const desktop = matchMedia('(hover: hover) and (min-width: 1025px)');
  const EASE_OUT = 'cubic-bezier(.22,1,.36,1)';

  // Split text into one masked span per visual line
  function splitLines(node, text) {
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
    node.textContent = '';
    lines.forEach(l => {
      const line = document.createElement('span'); line.className = 'line';
      const inner = document.createElement('span'); inner.className = 'line-inner'; inner.textContent = l.text;
      line.appendChild(inner); node.appendChild(line);
    });
    return [...node.querySelectorAll('.line-inner')];
  }

  document.querySelectorAll('.award').forEach(card => {
    const desc = card.querySelector('.desc');
    const text = desc.textContent;
    let lines = [], hovering = false;
    const build = () => { lines = splitLines(desc, text); };
    build();

    const play = (n, to, opts) => {
      const from = getComputedStyle(n).transform;     // continue from wherever it is now
      n.getAnimations().forEach(a => a.cancel());
      return n.animate([{ transform: from === 'none' ? 'translateY(0)' : from }, { transform: to }], { fill: 'forwards', ...opts });
    };
    card.addEventListener('mouseenter', () => {
      if (!desktop.matches) return;
      hovering = true;
      lines.forEach((n, k) => {
        const from = n.getAnimations().length ? getComputedStyle(n).transform : 'translateY(110%)';
        n.getAnimations().forEach(a => a.cancel());
        n.animate([{ transform: from }, { transform: 'translateY(0)' }],
          { duration: 650, delay: k * 70, easing: EASE_OUT, fill: 'both' });
      });
    });
    card.addEventListener('mouseleave', () => {
      if (!desktop.matches) return;
      hovering = false;
      lines.forEach(n => {
        const a = play(n, 'translateY(-110%)', { duration: 220, easing: 'cubic-bezier(.55,0,1,.45)' });
        // once fully out, park below again so the next hover slides up from the bottom
        a.onfinish = () => { if (!hovering) { a.cancel(); } };
      });
    });
    desktop.addEventListener('change', () => lines.forEach(n => n.getAnimations().forEach(a => a.cancel())));   // clear leftovers when crossing the breakpoint
    addEventListener('resize', () => { if (!hovering) build(); });
  });
})();
