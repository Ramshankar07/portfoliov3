/* Left menu, and the small character figures beside each project.
   A figure rests as plain text in the HTML. It only moves while its row is hovered,
   focused or tapped, and never under reduced motion. */
(function (root) {
  var W = 18, H = 7;
  function grid(fn) {
    var o = [];
    for (var y = 0; y < H; y++) { var r = ''; for (var x = 0; x < W; x++) r += fn(x, y) || ' '; o.push(r); }
    return o.join('\n');
  }
  function place(lines) { return lines.map(function (l) { return (l + '                  ').slice(0, W); }).join('\n'); }
  function noise(x, y) { var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }

  // Each function draws frame t. Frame 0 is the resting picture.
  var figs = {
    // Trainer, queue, spot workers. One worker is reclaimed and its job goes back in the queue.
    rl: function (t) {
      var p = t % 24, lost = p >= 8 && p < 18, jobs = lost ? '[##### ]' : '[####  ]';
      return place(['    [trainer]', '        |', ' queue ' + jobs, '     /  |  \\', '   [#] [#] ' + (lost ? '[ ]' : '[#]'),
        '    ok  ok  ' + (lost ? 'x' : 'ok'), lost ? '  spot reclaimed' : '   spot workers']);
    },
    // A grid worked tile by tile.
    nvfp4: function (t) {
      var n = t % 9, tx = n % 3, ty = Math.floor(n / 3);
      return grid(function (x, y) {
        if (y > 5) return ''; if (x % 6 === 5) return ' ';
        var cx = Math.floor(x / 6), cy = Math.floor(y / 2), k = cy * 3 + cx;
        return cx === tx && cy === ty ? '#' : k < n ? '+' : '.';
      });
    },
    // The port, and the share of peak HBM bandwidth it reaches (79 to 83%).
    qwen: function (t) {
      var p = t % 10, a = '        '.split(''); if (t) a[Math.min(7, p)] = '*';
      return place(['CUDA          HIP', '+--+          +--+', '|##| ' + (t ? a.join('') : '------> ') + ' |##|', '+--+          +--+', '', 'HBM [' + '##########'.slice(0, t ? Math.min(10, 2 + p) : 10) + '            '.slice(0, 12 - (t ? Math.min(10, 2 + p) : 10)) + ']', '    79-83% of peak']);
    },
    // Forward pass down the layers, backward pass up again.
    llama: function (t) {
      var p = t % 10, l = p < 5 ? p : 9 - p, back = p >= 5, o = [];
      for (var i = 0; i < 5; i++) o.push((t && !back && i === l ? ' v ' : '   ') + (t && i === l ? '[##########]' : '[..........]') + (t && back && i === l ? ' ^' : ''));
      return place(['  forward'].concat(o, ['        backward']));
    },
    // Noise resolving into a shape.
    ddpm: function (t) {
      var k = t ? Math.min(1, (t % 20) / 14) : .72;
      return grid(function (x, y) {
        var d = Math.abs(Math.hypot((x - 8.5) / 2, y - 3) - 2.4), s = d < .55 ? '#' : ' ';
        return noise(x + (k < 1 ? t : 0), y) < k ? s : '.:+'.charAt(Math.floor(noise(y, x) * 3));
      });
    }
  };
  if (typeof module !== 'undefined') { module.exports = figs; return; }

  var d = document, h = d.documentElement, wide = matchMedia('(min-width:1000px)'), still = matchMedia('(prefers-reduced-motion:reduce)');
  var btn = d.getElementById('menu'), nav = d.getElementById('nav'), scrim = d.getElementById('scrim');
  function isOpen() { return wide.matches ? !h.classList.contains('nav-closed') : h.classList.contains('drawer'); }
  function sync() { var o = isOpen(); btn.setAttribute('aria-expanded', o); btn.textContent = o ? 'Close' : 'Menu'; nav.inert = !o; }
  function set(o, focus) {
    if (wide.matches) { h.classList.toggle('nav-closed', !o); try { localStorage.setItem('nav-open', o ? '1' : '0'); } catch (e) {} }
    else h.classList.toggle('drawer', o);
    sync(); if (focus) btn.focus();
  }
  btn.hidden = false;
  btn.addEventListener('click', function () { set(!isOpen()); });
  scrim.addEventListener('click', function () { set(false, true); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !wide.matches && isOpen()) set(false, true); });
  wide.addEventListener('change', function () { h.classList.remove('drawer'); sync(); });
  sync();

  d.querySelectorAll('[data-fig]').forEach(function (pre) {
    var row = pre.closest('li'), f = figs[pre.dataset.fig], rest = pre.textContent, id = 0, t = 0, end = 0;
    function stop() { clearInterval(id); id = 0; pre.textContent = rest; }
    function play(ms) {
      if (still.matches) return; end = ms ? t + ms / 110 : 0; if (id) return; t = 0; end = ms ? ms / 110 : 0;
      id = setInterval(function () { t++; if (end && t > end || d.hidden) return stop(); pre.textContent = f(t); }, 110);
    }
    row.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') play(); });
    row.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') stop(); });
    row.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') play(3000); });
    row.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) play(3000); });
  });
})(this);
