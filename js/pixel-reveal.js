/* Noise cover for the hero (after the "noise creation" reference). A tight grid of cells covers the photo in organic blobs: solid pink blocks,
   black cells with a white dot, black cells with a white digit or > ? symbol. The cells keep re-rolling so the noise crawls. The hero starts fully covered;
   scroll a little and the noise recedes in ragged blobs (bottom lingers longest) to reveal the sharp photo. Once clear, small patches of noise keep
   popping up at random places, swelling and fading, so the static photo is never fully still. Scroll back to the top and the noise grows back; leave the hero and return to it and the transition plays again. */
(function () {
  var hero = document.querySelector('[data-pixel-reveal]');
  if (!hero) return;
  var cv = document.createElement('canvas');
  cv.className = 'pixel-cover';
  cv.setAttribute('aria-hidden', 'true');
  hero.appendChild(cv);
  var ctx = cv.getContext('2d');

  var CLEAR = 1300, GROW = 1000, TRIGGER = 30, STEP = 80;     // ms: noise recedes; noise grows back at the top; px scrolled to fire; ms per redraw
  var SPARKS = 12, SPARK_R = [1, 2.6], SPARK_LIFE = [500, 1200], SPARK_GAP = [80, 260];   // once clear: max patches at once; radius (cells); life (ms); ms between new patches
  var FEATURE = 0.085, BOTTOM = 0.3, REROLL = 0.4;            // blob size (smaller = bigger blobs); how much the bottom hangs on; share of cells that change per frame
  var GLYPHS = '123>?';                                       // characters the text cells pick from
  var PINK = '#ff1f8e', WHITE = '#f2f2f2', BLACK = '#0b0b0b';
  var w = 0, h = 0, dpr = 1, cell = 14, cols = 0, rows = 0;
  var type = [], digit = [], jitter = [], lat = [], sparks = [], nextSpark = 0;
  var cover = 1, target = 0, inView = true, last = 0, acc = 0, running = false, t0 = performance.now();

  // smooth value noise (a few octaves) for the blob field
  for (var i = 0; i < 1024; i++) lat.push(Math.random());
  function hash(x, y) { return lat[((x * 73 + y * 151) & 1023 + 1024) & 1023]; }
  function vnoise(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y) { return (vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 7.3, y * 2.1 + 3.1) * 0.3 + vnoise(x * 4.3 + 1.7, y * 4.3 + 9.2) * 0.15); }

  function roll(n) {
    var q = Math.random();
    type[n] = q < 0.36 ? 0 : q < 0.68 ? 1 : q < 0.95 ? 2 : 3;   // pink block / digit / dot / plain black
    digit[n] = GLYPHS.charAt((Math.random() * GLYPHS.length) | 0);
  }

  function build() {
    var r = hero.getBoundingClientRect();
    dpr = window.devicePixelRatio || 1;
    w = r.width; h = r.height;
    cell = w < 720 ? 10 : 14;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cols = Math.ceil(w / cell); rows = Math.ceil(h / cell);
    type = []; digit = []; jitter = [];
    for (var n = 0; n < cols * rows; n++) { roll(n); jitter.push((Math.random() - 0.5) * 0.06); }
    draw(performance.now());
  }

  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  function paint(x, y) {
    var n = y * cols + x;
    if (Math.random() < REROLL) roll(n);
    var px = x * cell, py = y * cell, t = type[n];
    if (t === 0) { ctx.fillStyle = PINK; ctx.fillRect(px, py, cell + 0.5, cell + 0.5); return; }
    ctx.fillStyle = BLACK; ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
    ctx.fillStyle = WHITE;
    if (t === 1) ctx.fillText(digit[n], px + cell / 2, py + cell / 2 + 0.5);
    else if (t === 2) { ctx.beginPath(); ctx.arc(px + cell / 2, py + cell / 2, cell * 0.4, 0, 6.2832); ctx.fill(); }
  }

  function rand(a, b) { return a + Math.random() * (b - a); }

  function updateSparks(now) {
    sparks = sparks.filter(function (k) { return now - k.born < k.life; });
    if (target === 1 && cover === 0 && now >= nextSpark && sparks.length < SPARKS) {   // a new patch somewhere random on the photo
      sparks.push({ x: Math.random() * cols, y: Math.random() * rows, r: rand(SPARK_R[0], SPARK_R[1]), born: now, life: rand(SPARK_LIFE[0], SPARK_LIFE[1]), seed: Math.random() * 100 });
      nextSpark = now + rand(SPARK_GAP[0], SPARK_GAP[1]);
    }
  }

  function draw(now) {
    var c = ease(cover), tt = (now - t0) * 0.00035;   // c: 1 = fully covered, 0 = clear. tt: slow drift of the blob field
    var thr = (1 - c) * 1.12 - 0.06;                  // a cell is covered where its field value is above this
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.font = '500 ' + (cell * 0.78) + 'px "IBM Plex Mono", ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (cover > 0) {
      for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
        var f = (1 - BOTTOM) * fbm(x * FEATURE + tt, y * FEATURE * 1.15 - tt * 0.6) * 1.55 + BOTTOM * (y / rows) + jitter[y * cols + x];
        if (f >= thr) paint(x, y);                                    // covered; otherwise the photo shows through
      }
    }
    updateSparks(now);
    sparks.forEach(function (k) {                                     // small patches: swell then shrink, edges ragged with noise
      var life = (now - k.born) / k.life, rr = k.r * Math.sin(Math.PI * life);
      var x0 = Math.max(0, Math.floor(k.x - rr - 2)), x1 = Math.min(cols - 1, Math.ceil(k.x + rr + 2));
      var y0 = Math.max(0, Math.floor(k.y - rr - 2)), y1 = Math.min(rows - 1, Math.ceil(k.y + rr + 2));
      for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
        var d = Math.sqrt((x - k.x) * (x - k.x) + (y - k.y) * (y - k.y)) + (vnoise(x * 0.45 + k.seed, y * 0.45 + k.seed) - 0.5) * rr * 1.3;
        if (d < rr) paint(x, y);
      }
    });
  }

  function tick(now) {
    var dt = now - last; last = now;
    if (target === 1) cover = Math.max(0, cover - dt / CLEAR);
    else cover = Math.min(1, cover + dt / GROW);
    if (!inView) { running = false; return; }       // hero off-screen: stop drawing
    acc += dt;
    if (acc >= STEP) { acc = 0; draw(now); }        // keeps running once clear: the random patches never stop
    requestAnimationFrame(tick);
  }

  function start() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); } }

  function onScroll() { var y = window.scrollY; if (y > TRIGGER) target = 1; else if (y < TRIGGER / 3) target = 0; if (inView) start(); }   // dead zone (10-30px) so a small bounce near the top doesn't flip it back

  // Whenever the hero leaves the screen it re-covers itself, so scrolling back up to it plays the noise → photo transition again
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[entries.length - 1].isIntersecting;
      if (!inView) { cover = 1; sparks = []; draw(performance.now()); return; }
      target = window.scrollY > TRIGGER ? 1 : 0;
      start();
    }).observe(hero);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', build);
  build(); onScroll();
})();
