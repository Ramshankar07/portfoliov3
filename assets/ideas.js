/* What I'm exploring: soap bubbles of different sizes drift round the portrait. One at a time swells, bursts into its
   three parts, then grows back. The words live in the #ideas list in index.html; data-kids holds the parts,
   split by "|", and data-size sets how big the bubble is (share of half the drawing's width). */
(function () {
  var d = document, stage = d.getElementById('stage'), list = d.getElementById('ideas'), note = d.getElementById('idea-note');
  if (!stage || !list) return;
  var SPEED = .62;   // the one dial for everything: 1 is lively, lower is calmer
  var SPIN = .17, TURN = 3.6, SWELL = .4, TAU = Math.PI * 2;   // radians a second, seconds per idea, seconds of swelling
  var cv = d.createElement('canvas'), g = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion:reduce)');
  cv.setAttribute('aria-hidden', 'true'); stage.prepend(cv);
  var W, H, cx, cy, M, R, kr, ink, bg, raf = 0, last = 0, clock = 0, spin = 0, pace = 1, seen = true, bits = [];
  var drift = Math.random() * 100, kick = 1, open = -1, next = -1, left = 1.6, swell = 0, over = false, reading = false, paused = still.matches, q0 = 1;

  function body(o) { o.x = o.y = o.vx = o.vy = o.r = o.vr = 0; o.tr = 0; return o; }
  function label(tag, cls, text) { var e = d.createElement(tag); e.className = cls; e.textContent = text; stage.append(e); return e; }
  var DEPTH = [.75, .3, .85, .1, .95, .45], ORDER = [1, 4, 2, 5, 3, 0];
  var N = [].map.call(list.children, function (li, i) {
    var a = li.querySelector('a'), b = label('button', 'idea', a.textContent);
    b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-controls', 'idea-note');
    b.addEventListener('click', function () { note.setAttribute('aria-live', 'polite'); if (open === i) return; next = -1; swell = 0; pop(i); left = 8; if (paused) settle(); });
    b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') over = true; });
    b.addEventListener('pointerleave', function () { over = false; });
    b.addEventListener('focus', function () { if (b.matches(':focus-visible')) over = true; });
    b.addEventListener('blur', function () { over = false; });
    return body({ el: b, a: a, i: i, p: li.querySelector('p').textContent, share: +li.dataset.size || .18, depth: DEPTH[i % 6],
      kids: li.dataset.kids.split('|').map(function (k) { var s = label('span', 'kid', k); s.setAttribute('aria-hidden', 'true'); return body({ el: s, kid: 1 }); }) });
  });
  var tiny = []; for (var k = 0; k < 15; k++) tiny.push(body({ tiny: 1, share: .018 + (k * 7 % 15) / 15 * .055, ang: k / 15 * TAU + (k % 3) * .2, depth: (k * 4 % 15) / 14, rate: .8 + (k * 11 % 15) / 15 * .5, wait: .1 + k * .12, line: 1 }));
  list.hidden = true; note.hidden = false; note.removeAttribute('aria-live');
  note.addEventListener('pointerenter', function () { reading = true; }); note.addEventListener('pointerleave', function () { reading = false; });
  note.addEventListener('focusin', function () { reading = true; }); note.addEventListener('focusout', function () { reading = false; });
  var stop = d.createElement('button'); stop.type = 'button'; stop.id = 'idea-pause'; note.after(stop);
  function name() { stop.textContent = paused ? 'Play bubbles' : 'Pause bubbles'; }
  stop.addEventListener('click', function () { paused = !paused; name(); if (paused) { cancelAnimationFrame(raf); raf = 0; } else wake(); });
  name();

  function colours() { var c = getComputedStyle(d.documentElement); ink = c.getPropertyValue('--ink').trim(); bg = c.getPropertyValue('--bg').trim(); }
  function measure() {
    W = stage.clientWidth; H = stage.clientHeight; q0 = Math.min(devicePixelRatio || 1, 2);
    cv.width = (W + 80) * q0; cv.height = (H + 80) * q0; g.setTransform(q0, 0, 0, q0, 40 * q0, 40 * q0);   // 40px bleed so bursts are not cut off
    cx = W / 2; cy = H / 2; M = Math.min(W, H) / 2; R = M * .325; kr = Math.max(M * .118, 25);
    var a = 0, sum = 0; N.forEach(function (n) { n.size = Math.max(M * n.share, 31 + n.share * 45); sum += n.size; });
    N.forEach(function (n) { a += n.size / sum * Math.PI; n.ang = a - 1.9; a += n.size / sum * Math.PI; if (n.tr) n.tr = n.size; n.el.style.fontSize = Math.max(11.5, Math.min(17, n.size * .285)) + 'px'; });
    stage.style.setProperty('--r', R + 'px'); stage.style.setProperty('--kfs', Math.max(11, Math.min(13, kr * .46)) + 'px');
    colours();
  }
  // Smooth wandering between -1 and 1, different for every bubble and every visit.
  function wander(n, k) { var s = n.seed || (n.seed = 1 + Math.random() * 90); return .55 * Math.sin(drift * (.42 + s % .3) + s * k) + .45 * Math.sin(drift * (.93 + s % .37) + s * k * 2.7); }
  function slot(n) {   // where a body wants to be right now
    var lo = R + 7 + (n.tiny ? n.r : n.size), hi = M - (n.tiny ? n.r - 14 : n.size), o = lo + Math.max(0, hi - lo) * Math.max(0, Math.min(1.1, n.depth * .5 + .27 + .62 * wander(n, 1.3))), a = n.ang + spin * (n.rate || 1) + (n.tiny ? .7 : .3) * wander(n, 3.1);
    return [cx + Math.cos(a) * o, cy + Math.sin(a) * o];
  }
  function say(n) {
    var b = d.createElement('strong'), a = d.createElement('a'); note.textContent = '';
    b.textContent = n.a.textContent + '. '; a.href = n.a.getAttribute('href'); a.textContent = n.a.dataset.link || 'Read more'; note.append(b, n.p + ' ', a);
  }
  function splash(x, y, r, word) {
    var c = Math.round(6 + r / 5), i, a, v;
    bits.push({ ring: 1, x: x, y: y, r: r, t: 0, l: .38 });
    for (i = 0; i < c; i++) { a = i / c * TAU + Math.random() * .3; v = r * (2.4 + Math.random() * 2.2) + 30; bits.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.max(1, r * (.03 + Math.random() * .07)), t: 0, l: .45 + Math.random() * .3 }); }
    if (word) for (i = 0; i < word.length; i++) { a = i / word.length * TAU - 1.57; v = 130 + Math.random() * 120; bits.push({ c: word[i], x: x + Math.cos(a) * r * .5, y: y + Math.sin(a) * r * .5, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, l: .75 }); }
  }
  function pop(i) {
    if (open >= 0) { var o = N[open]; o.kids.forEach(function (k) { if (k.r > 3 && !paused) splash(k.x, k.y, k.r); k.tr = k.r = k.vr = 0; }); o.tr = o.size; o.r = 0; o.el.setAttribute('aria-pressed', 'false'); o.el.classList.remove('gone'); }
    var n = N[i]; open = i; if (!paused) splash(n.x, n.y, n.r, n.a.textContent.replace(/\s/g, ''));
    n.tr = n.r = n.vr = 0; n.el.setAttribute('aria-pressed', 'true'); n.el.classList.add('gone'); say(n);
    n.kids.forEach(function (k, j) { var a = j * TAU / 3 + n.ang + spin; k.off = j * TAU / 3 + n.ang; k.tr = kr; k.r = 4; k.vr = 0; k.x = n.x + Math.cos(a) * 8; k.y = n.y + Math.sin(a) * 8; k.vx = Math.cos(a) * 340; k.vy = Math.sin(a) * 340; });
  }
  function move(o, tx, ty, dt, pull) {
    o.vx += ((tx - o.x) * pull - o.vx * 4.6) * dt; o.vy += ((ty - o.y) * pull - o.vy * 4.6) * dt; o.x += o.vx * dt; o.y += o.vy * dt;
    o.vr += ((o.tr - o.r) * 130 - o.vr * 13) * dt; o.r = Math.max(0, o.r + o.vr * dt);   // springy, so bubbles wobble as they grow
  }
  function sim(dt) {
    clock += dt; pace += ((over || reading ? 0 : 1) - pace) * Math.min(1, dt * 6); drift += dt * pace; spin += SPIN * dt * pace * (1 + .7 * Math.sin(drift * .31));
    if (!paused && (kick -= dt * pace) < 0) { kick = .5 + Math.random() * 1.3; var f = Math.random() < .5 ? N[Math.random() * N.length | 0] : tiny[Math.random() * tiny.length | 0], h = Math.random() * TAU, p0 = 70 + Math.random() * 90; f.vx += Math.cos(h) * p0; f.vy += Math.sin(h) * p0; }   // a puff of air
    N.forEach(function (n) {
      var s = slot(n); move(n, s[0], s[1], dt, 15); if (n.tr === 0) { n.x = s[0]; n.y = s[1]; }
      n.kids.forEach(function (k) { if (!k.tr) return; var a = k.off + spin, e = kr * 1.2, l = Math.hypot(s[0] - cx, s[1] - cy), c = Math.max(R + kr * 2.2, Math.min(M - kr * 2.1, l)) / l; move(k, cx + (s[0] - cx) * c + Math.cos(a) * e, cy + (s[1] - cy) * c + Math.sin(a) * e, dt, 40); });
    });
    tiny.forEach(function (o) {
      var s = slot(o); if (o.wait > 0) { o.wait -= dt; if (o.wait <= 0) { o.x = s[0]; o.y = s[1]; o.vx = o.vy = o.vr = 0; o.r = .1; o.tr = M * o.share; } return; }
      move(o, s[0], s[1], dt, 13); o.age = (o.age || 0) + dt;
      if (!paused && (Math.hypot(s[0] - o.x, s[1] - o.y) > 60 || o.age > 5 + o.depth * 9)) { splash(o.x, o.y, o.r); o.r = o.tr = o.age = 0; o.wait = .8 + Math.random() * 1.6; o.ang += 1 + Math.random() * 3; }
    });
    // keep everything off the portrait and off each other
    var all = N.concat(tiny); if (open >= 0) all = all.concat(N[open].kids); all = all.filter(function (o) { return o.r > 1; });
    for (var i = 0; i < all.length; i++) {
      var a = all[i], x = a.x - cx, y = a.y - cy, l = Math.hypot(x, y) || 1, m = R + 6 + a.r; if (l < m) { a.x += x / l * (m - l); a.y += y / l * (m - l); } else if (l > M + 4 - a.r) { m = M + 4 - a.r; a.x += x / l * (m - l); a.y += y / l * (m - l); }
      for (var j = i + 1; j < all.length; j++) { var b = all[j], p = b.x - a.x, q = b.y - a.y, s = Math.hypot(p, q) || 1, gap = a.r + b.r + 3 - s; if (gap > 0) { var wa = b.r * b.r / (a.r * a.r + b.r * b.r), f = gap * .5; a.x -= p / s * f * wa; a.y -= q / s * f * wa; b.x += p / s * f * (1 - wa); b.y += q / s * f * (1 - wa); } }
    }
    bits = bits.filter(function (b) { b.t += dt; if (!b.ring) { b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 1 - 3 * dt; b.vy *= 1 - 3 * dt; } return b.t < b.l; });
  }
  function director(dt) {   // decides whose turn it is to burst
    if (over || reading) return;
    if (next >= 0) { swell += dt; N[next].tr = N[next].size * (1 + .2 * swell / SWELL); if (swell >= SWELL) { var n = next; next = -1; swell = 0; pop(n); left = TURN; } return; }
    left -= dt; if (left <= 0) next = ORDER[(ORDER.indexOf(open) + 1) % ORDER.length];
  }
  function disc(x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); }
  // The oily colours of a soap film, turning slowly and shifting as the bubble moves.
  var FILM = ['#ff5fc4', '#ffb03a', '#e9f25c', '#3fe8a0', '#35c3ff', '#8f6bff', '#ff5fc4'];
  function film(x, y, turn) { if (!g.createConicGradient) return '#8f6bff'; var c = g.createConicGradient(turn, x, y); FILM.forEach(function (h, i) { c.addColorStop(i / 6, h); }); return c; }
  function bubble(o, line) {
    if (o.r < .6) return; var r = o.r, sh = o === N[next] ? Math.sin(clock * 55) * 1.6 : 0, w = Math.min(.05, Math.hypot(o.vx, o.vy) / 2500) + .012;
    g.beginPath(); for (var i = 0; i < 40; i++) { var a = i / 40 * TAU, q = r * (1 + w * Math.sin(2 * a + clock * 2.4 + o.x * .02)); g.lineTo(o.x + sh + Math.cos(a) * q, o.y + Math.sin(a) * q); } g.closePath();
    g.fillStyle = film(o.x + sh, o.y, drift * .5 + (o.seed || 0) + (o.x + o.y) * .008); g.fill();
    var core = g.createRadialGradient(o.x + sh, o.y, 0, o.x + sh, o.y, r), c = line ? bg : ink; if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
    (line ? [[.76, 'ff'], [.92, 'dc'], [1, '70']] : [[.76, 'ff'], [.88, 'dc'], [.96, '94'], [1, '58']]).forEach(function (q) { core.addColorStop(q[0], c + q[1]); }); g.fillStyle = core; g.fill();   // colour shows only near the skin
    if (line) { g.globalAlpha = .55; g.lineWidth = 1; g.strokeStyle = ink; g.stroke(); g.globalAlpha = 1; }
    if (r > 6) { g.strokeStyle = line ? ink : bg; g.lineWidth = Math.max(1, r * .045); g.lineCap = 'round'; g.beginPath(); g.arc(o.x + sh, o.y, r * .76, 3.65, 4.3); g.stroke(); }   // the shine
  }
  function place(o, s) { var z = Math.max(o.kid ? kr : o.size, 22); if (o.z !== z) { o.z = z; o.el.style.width = o.el.style.height = z * 2 + 'px'; } o.el.style.transform = 'translate(' + (o.x - z) + 'px,' + (o.y - z) + 'px)'; var v = Math.max(0, Math.min(1, (s - .7) * 4)).toFixed(2); if (o.v !== v) { o.v = v; o.el.style.setProperty('--o', v); } }
  function draw() {
    g.clearRect(-40, -40, W + 80, H + 80); g.fillStyle = ink; disc(cx, cy, R + 3); g.fill();
    tiny.forEach(function (o) { bubble(o, o.line); });
    N.forEach(function (n) { bubble(n); place(n, n.r / n.size); n.kids.forEach(function (k) { if (k.tr) bubble(k, 1); place(k, k.tr ? k.r / kr : 0); }); });
    g.textAlign = 'center'; g.textBaseline = 'middle'; if (bits.length) g.font = '600 15px ' + getComputedStyle(stage).fontFamily;
    bits.forEach(function (b) {
      var u = 1 - b.t / b.l; g.globalAlpha = Math.min(1, u * 1.6); g.fillStyle = g.strokeStyle = ink;
      if (b.ring) { g.strokeStyle = film(b.x, b.y, drift); g.lineWidth = Math.max(.3, b.r * .1 * u); g.setLineDash([b.r * .32, b.r * .2]); disc(b.x, b.y, b.r * (1 + .5 * (1 - u * u))); g.stroke(); g.setLineDash([]); }
      else if (b.c) g.fillText(b.c, b.x, b.y); else { g.fillStyle = b.h || (b.h = FILM[Math.random() * 6 | 0]); disc(b.x, b.y, b.r * u + .4); g.fill(); }
    });
    g.globalAlpha = 1;
  }
  function frame(now) { var dt = Math.min(.033, (now - last) / 1000 || .016); last = now; dt *= SPEED; director(dt); sim(dt); draw(); raf = seen && !paused && !d.hidden ? requestAnimationFrame(frame) : 0; }
  function wake() { if (!raf && seen && !paused && !d.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function settle() {   // jump straight to a calm picture
    var was = paused, s = spin, w = drift; paused = true; for (var i = 0; i < 240; i++) { sim(.016); spin = s; drift = w; } bits = []; paused = was; draw();
  }
  measure();
  N.forEach(function (n) { n.x = cx + Math.cos(n.ang) * R; n.y = cy + Math.sin(n.ang) * R; n.tr = n.r = n.size; });   // full size, so every name shows from the first frame
  if (paused) { pop(1); settle(); } else { note.textContent = 'Pick a bubble to burst it.'; settle(); wake(); }
  new IntersectionObserver(function (e) { seen = e[0].isIntersecting; wake(); }).observe(stage);
  d.addEventListener('visibilitychange', wake);
  still.addEventListener('change', function () { paused = still.matches; name(); if (paused) settle(); else wake(); });
  function recolour() { colours(); draw(); }
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', recolour);
  new MutationObserver(recolour).observe(d.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  new ResizeObserver(function () { if (!stage.clientWidth) return; if (stage.clientWidth !== W || stage.clientHeight !== H) { measure(); settle(); } }).observe(stage);
})();
