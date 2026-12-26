/* System diagram animation (Waypoint page).
   One 21-second loop, timed from the original video in the pitch deck (slide 5).
   draw(t) sets the whole picture for second t, so any moment can be shown directly.
   To change the player's request, edit QUERY. */
(() => {
  const fig = document.querySelector('.wp-system');
  if (!fig) return;
  const $ = k => fig.querySelector(`[data-sd="${k}"]`);
  const QUERY = 'Take me to X', LOOP = 21;
  const part = Object.fromEntries(['screen', 'screen-dots', 'camera', 'led', 'logo', 'head', 'head-text', 'query', 'pad', 'pointer', 'pointer-dots'].map(k => [k, $(k)]));

  // 0 before a, 1 after b, a straight ramp in between
  const ramp = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const ease = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const soft = p => p * p * (3 - 2 * p);
  const onOff = (t, a, b, c, d) => ramp(t, a, b) - ramp(t, c, d);

  // The blue dot's trips: which line, when, and how it moves
  const trips = [
    { line: $('line-1'), from: 3.3, to: 4.35 },    // screen to camera
    { line: $('line-2'), from: 5.9, to: 6.7 },     // camera to Waypoint AI
    { line: $('line-3'), from: 10.45, to: 11.35 }, // request to Waypoint AI
    { line: $('line-4'), from: 12.2, to: 13.75 },  // Waypoint AI to controller
    { line: $('line-5'), from: 17, to: 20.95, ease } // controller back to the screen
  ];
  trips.forEach(s => s.length = s.line.getTotalLength());

  // Outlines are drawn on a canvas: smoother than Chrome's thin SVG lines on a normal screen
  const svg = fig.querySelector('svg'), canvas = fig.querySelector('canvas'), [vx, vy, vw] = svg.getAttribute('viewBox').split(' ').map(Number);
  const accent = getComputedStyle(fig).getPropertyValue('--color-accent').trim();
  let pen, k = 1, dpr = 1, outlines = [], drawn = '';
  function measure() {
    const b = fig.getBoundingClientRect();
    if (!b.width) return;   // tab is hidden
    dpr = devicePixelRatio || 1;
    canvas.width = Math.round(b.right * dpr) - Math.round(b.left * dpr);
    canvas.height = Math.round(b.bottom * dpr) - Math.round(b.top * dpr);
    pen = canvas.getContext('2d', { willReadFrequently: true });   // this option picks Chrome's finer drawing method
    k = canvas.width / vw;
    outlines = [...svg.querySelectorAll('[data-o]')].map(el => {
      const snap = el.dataset.o === 'snap', fit = v => snap ? Math.floor(v) + .5 : v;
      const X = v => fit((v - vx) * k), Y = v => fit((v - vy) * k), n = a => +el.getAttribute(a), path = new Path2D();
      if (el.tagName === 'circle') path.arc(X(n('cx')), Y(n('cy')), n('r') * k, 0, 7);
      else if (el.tagName === 'rect') { const x = X(n('x')), y = Y(n('y')); path.roundRect(x, y, X(n('x') + n('width')) - x, Y(n('y') + n('height')) - y, n('rx') * k); }
      else path.addPath(new Path2D(el.getAttribute('d').replace(/([MHVC])([^MHVCZ]*)/g, (_, c, v) =>
        c + v.match(/-?[\d.]+/g).map((a, i) => (c === 'H' || (c !== 'V' && i % 2 === 0) ? X(+a) : Y(+a)).toFixed(2)).join(' '))));
      return { el, path, behind: el.dataset.o === 'behind-camera' };
    });
    drawn = '';
    fig.classList.add('is-drawn');
  }
  function outline(active, dot) {
    const now = active + '|' + dot;
    if (!pen || now === drawn) return;   // nothing changed
    drawn = now;
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.lineWidth = Math.max(1, dpr < 1.5 ? 1.4 : 1.25 * dpr);
    for (const o of outlines) {
      pen.save();
      if (o.behind) { const hide = new Path2D(); hide.rect(0, 0, canvas.width, canvas.height); hide.arc((1623 - vx) * k, (1271 - vy) * k, 89.5 * k, 0, 7); pen.clip(hide, 'evenodd'); }
      pen.strokeStyle = o.el.classList.contains('sd-line') && o.el.dataset.sd !== active ? '#999' : '#0e0e0e';
      pen.stroke(o.path);
      pen.restore();
    }
    if (!dot) return;
    const [x, y, size] = dot;
    pen.beginPath();
    pen.arc(Math.floor((x - vx) * k * 4) / 4, Math.floor((y - vy) * k * 4) / 4 , Math.max(15.5 * k, 3 * dpr) * size, 0, 7);
    pen.fillStyle = accent; pen.fill();
    pen.strokeStyle = '#0e0e0e'; pen.stroke();
  }

  function draw(t) {
    // Screen turns on, and its dots blink twice
    part.screen.style.fillOpacity = onOff(t, .9, 1.4, 3.9, 4.3);
    part['screen-dots'].style.opacity = 1 - .7 * (onOff(t, 1.6, 2, 2, 2.5) + onOff(t, 2.8, 3.25, 3.25, 3.8));
    // Camera
    const cam = onOff(t, 4.45, 4.9, 6.6, 6.9);
    part.camera.style.fillOpacity = cam;
    part.led.style.opacity = cam;
    // Waypoint AI thinks: four soft pulses
    part.logo.style.opacity = t > 7.2 && t < 10.6 ? 1 - .3 * (1 - Math.cos((t - 7.2) / .85 * 2 * Math.PI)) / 2 : 1;
    // The player's request is typed in
    const head = onOff(t, 8.75, 9, 10.1, 10.4);
    part.head.style.fillOpacity = head;
    part['head-text'].style.fill = head > .5 ? '#fff' : '#0e0e0e';
    const typed = t < .5 ? QUERY : t < 9.1 ? '' : QUERY.slice(0, Math.round(ramp(t, 9.1, 9.9) * QUERY.length));
    const text = typed + (t >= 9.05 && t < 10.2 ? '|' : '');
    if (part.query.textContent !== text) part.query.textContent = text;
    part.query.style.opacity = t < .5 ? 1 - ramp(t, 0, .5) : 1;   // last loop's request fades out
    // Controller lights up; the Pointer's two dots swing round to show the way
    const pad = onOff(t, 13.8, 14.1, 16.65, 17);
    part.pad.style.fillOpacity = part.pointer.style.fillOpacity = pad;
    const turn = 90 * soft(ramp(t, 14.75, 15.3)) - 140 * soft(ramp(t, 15.5, 16.4)) + (t < .8 ? -50 * (1 - soft(ramp(t, 0, .8))) : 0);
    part['pointer-dots'].setAttribute('transform', `rotate(${turn.toFixed(2)} 2905.5 1297.5)`);
    // Blue dot; the line it is on turns black
    const trip = trips.find(s => t >= s.from && t <= s.to);
    let dot = null;
    if (trip) {
      const p = trip.line.getPointAtLength(trip.length * (trip.ease || (x => x))(ramp(t, trip.from, trip.to)));
      dot = [p.x, p.y, Math.min(ramp(t, trip.from, trip.from + .15), 1 - ramp(t, trip.to - .1, trip.to))];
    }
    outline(trip ? trip.line.dataset.sd : '', dot);
  }

  // Plays by itself on a loop, and rests while it is off screen
  let t = 0, last = 0, frame = 0, visible = false, playing = true;
  const tick = now => { t = (t + Math.min(.1, Math.max(0, now - last) / 1000)) % LOOP; last = now; draw(t); frame = requestAnimationFrame(tick); };
  function update() {
    cancelAnimationFrame(frame);
    if (playing && visible) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }, { threshold: .25 }).observe(fig);
  new ResizeObserver(() => { measure(); draw(t); }).observe(fig);
  measure();
  draw(t);
  update();
  fig.showAt = s => { playing = false; update(); draw(t = s); };   // for checking: document.querySelector('.wp-system').showAt(9.5)
})();
