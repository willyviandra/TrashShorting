/* =========================================================
   PJG · fx.js  (dimuat di akhir <body> setiap level)
   Menambah animasi & interaksi TANPA mengubah aturan tiap level:
   fungsi game dibungkus (wrap), bukan ditulis ulang.
   ========================================================= */
(function () {
  'use strict';
  var cont = document.getElementById('game-container');
  if (!cont || window.__fxLoaded || !window.PJG) return;
  window.__fxLoaded = true;

  var PJG = window.PJG, sfx = PJG.sfx;
  var LV = +((location.pathname.match(/level(\d+)/) || [])[1] || 0);
  var theme = LV <= 2 ? 'sky' : (LV <= 7 ? 'leaf' : 'ember');
  document.body.classList.add('fx-theme-' + theme, 'fx-lv-' + LV);
  if (window.fxEnsureRotate) window.fxEnsureRotate();

  function $(id) { return document.getElementById(id); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function cRect() { return cont.getBoundingClientRect(); }
  function retrigger(el, cls) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  function wrap(name, make) {
    var orig = window[name];
    if (typeof orig === 'function') window[name] = make(orig);
  }

  /* ---------- 1. HUD kanan jadi satu kolom (anti tumpang-tindih) ---------- */
  var right = document.createElement('div');
  right.id = 'fx-hud-right';
  ['stars-hud', 'timer-hud', 'lives-hud', 'speed-hud', 'chain-hud', 'lane-hud'].forEach(function (id) {
    var e = $(id); if (e) right.appendChild(e);
  });
  cont.appendChild(right);

  /* ---------- 2. belt conveyor bergerak (SVG di atas gambar latar) ---------- */
  function wheel(cx, cy) {
    var n = '';
    for (var i = 0; i < 12; i++) n += '<rect x="-5" y="-68" width="10" height="20" rx="4" transform="rotate(' + (i * 30) + ')"/>';
    return '<g transform="translate(' + cx + ' ' + cy + ')"><g class="fx-wheel" fill="#86b000" opacity=".85">' + n + '</g></g>';
  }
  cont.insertAdjacentHTML('beforeend',
    '<svg id="fx-belt" viewBox="0 0 1440 1025" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs>' +
        '<pattern id="fxTread" width="90" height="46" patternUnits="userSpaceOnUse" y="651"><rect width="90" height="46" fill="#b4a6a6"/><rect width="15" height="46" fill="#563939"/></pattern>' +
        '<pattern id="fxDots" width="170" height="87" patternUnits="userSpaceOnUse" y="709"><ellipse cx="85" cy="43.5" rx="28" ry="25" fill="#fdfff4"/></pattern>' +
      '</defs>' +
      '<rect x="236" y="651" width="968" height="46" rx="23" fill="url(#fxTread)"/>' +
      '<rect x="243" y="709" width="954" height="87" rx="43" fill="#960909"/>' +
      '<rect x="243" y="709" width="954" height="87" rx="43" fill="url(#fxDots)"/>' +
      wheel(148.5, 752.5) + wheel(1291.5, 748.5) +
    '</svg>');
  var tread = $('fxTread'), dots = $('fxDots'), wheels = cont.querySelectorAll('.fx-wheel');

  function beltSpeed() {                       // px/frame pada ruang desain 1440
    try { if (typeof currentSpeed === 'number') return currentSpeed; } catch (e) {}
    try { if (typeof SPEED === 'number') return SPEED; } catch (e) {}
    return 1.2;
  }
  var off = 0, lastT = performance.now();
  (function beltLoop(now) {
    var dt = Math.min(3, (now - lastT) / 16.667); lastT = now;
    off += beltSpeed() * dt;
    tread.setAttribute('patternTransform', 'translate(' + (off % 90).toFixed(2) + ' 0)');
    dots.setAttribute('patternTransform', 'translate(' + (off % 170).toFixed(2) + ' 0)');
    var ang = (off / 70 * 57.2958) % 360;
    for (var i = 0; i < wheels.length; i++) wheels[i].setAttribute('transform', 'rotate(' + ang.toFixed(1) + ')');
    requestAnimationFrame(beltLoop);
  })(lastT);

  /* ---------- 3. dekor latar (awan / daun / bara api) ---------- */
  var amb = document.createElement('div'); amb.id = 'fx-ambient'; cont.appendChild(amb);
  var cfg = {
    sky:   { e: ['☁️'],               n: 7,  z: [70, 130], y: [3, 34],  d: [45, 90], o: .38, a: 'fxDrift' },
    leaf:  { e: ['🍃', '🍂', '🌿'],   n: 12, z: [20, 34],  y: [0, 0],   d: [9, 16],  o: .35, a: 'fxFall'  },
    ember: { e: ['🔥', '✨', '💥'],   n: 12, z: [18, 32],  y: [0, 0],   d: [5, 10],  o: .5,  a: 'fxRise'  }
  }[theme];
  for (var i = 0; i < cfg.n; i++) {
    var s = document.createElement('span');
    s.className = 'fx-amb'; s.textContent = pick(cfg.e);
    s.style.cssText = '--x:' + rnd(0, 94).toFixed(1) + ';--y:' + rnd(cfg.y[0], cfg.y[1]).toFixed(1) +
      ';--z:' + rnd(cfg.z[0], cfg.z[1]).toFixed(0) + ';--o:' + cfg.o + ';--a:' + cfg.a +
      ';--d:' + rnd(cfg.d[0], cfg.d[1]).toFixed(1) + 's;--dl:-' + rnd(0, cfg.d[1]).toFixed(1) + 's;--sw:' + rnd(-40, 90).toFixed(0) + 'px';
    amb.appendChild(s);
  }

  /* ---------- 4. sistem partikel (kanvas) ---------- */
  var cv = document.createElement('canvas'); cv.id = 'fx-canvas'; cont.appendChild(cv);
  var g = cv.getContext('2d'), P = [], raf = 0, W = 1, H = 1, pLast = 0;
  function fit() {
    var r = cRect(), d = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    g.setTransform(d, 0, 0, d, 0, 0);
  }
  fit();
  window.addEventListener('resize', function () { setTimeout(fit, 120); });
  function uu() { return Math.max(.55, W / 1100); }

  function add(p) { P.push(p); if (!raf) { pLast = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(now) {
    var k = Math.min(2.5, (now - pLast) / 16.667); pLast = now;
    g.clearRect(0, 0, W, H);
    for (var i = P.length - 1; i >= 0; i--) {
      var p = P[i];
      p.life -= k;
      if (p.life <= 0 || p.y > H + 60) { P.splice(i, 1); continue; }
      p.vx *= Math.pow(p.drag, k); p.vy = p.vy * Math.pow(p.drag, k) + p.g * k;
      p.x += p.vx * k; p.y += p.vy * k; p.rot += p.vr * k;
      g.globalAlpha = Math.min(1, p.life / p.fade);
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
      if (p.emoji) { g.font = p.size + 'px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.emoji, 0, 0); }
      else if (p.circle) { g.fillStyle = p.color; g.beginPath(); g.arc(0, 0, p.size, 0, 6.2832); g.fill(); }
      else { g.fillStyle = p.color; g.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * .6); }
      g.restore();
    }
    g.globalAlpha = 1;
    raf = P.length ? requestAnimationFrame(tick) : 0;
    if (!raf) g.clearRect(0, 0, W, H);
  }

  var COLORS = {
    organik:   ['#4cff6b', '#b6ff3b', '#2ecc71', '#f7ff8a'],
    anorganik: ['#ffd93b', '#ffb300', '#fff176', '#ff9f1c'],
    b3:        ['#ff5252', '#ff8a3d', '#ffd1d1', '#ff1744'],
    bad:       ['#ff3b3b', '#ff7a59', '#ffffff', '#b71c1c']
  };
  function burst(x, y, kind, n) {
    var cols = COLORS[kind] || COLORS.organik, u = uu(), bad = kind === 'bad';
    n = n || 28;
    for (var i = 0; i < n; i++) {
      var a = bad ? rnd(0, 6.2832) : rnd(-2.6, -0.54), v = rnd(3, bad ? 8 : 10) * u, em = !bad && Math.random() < .22;
      add({
        x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: bad ? .1 : .28 * u, drag: .985,
        rot: rnd(0, 6), vr: rnd(-.25, .25), life: rnd(38, 64), fade: 24, size: (em ? rnd(14, 22) : rnd(5, 10)) * u,
        color: pick(cols), circle: bad || Math.random() < .35, emoji: em ? pick(['✨', '⭐', '🍃', '♻️']) : null
      });
    }
    if (bad) for (var j = 0; j < 2; j++) add({ x: x + rnd(-20, 20), y: y + rnd(-10, 10), vx: rnd(-1, 1), vy: rnd(-2, -.5), g: 0, drag: .97, rot: 0, vr: 0, life: 42, fade: 20, size: 30 * u, emoji: '💥' });
  }
  function rain(ms, rate) {
    var t = setInterval(function () {
      for (var i = 0; i < rate; i++) {
        var em = Math.random() < .2;
        add({
          x: rnd(0, W), y: -12, vx: rnd(-1.2, 1.2), vy: rnd(1.5, 4), g: .04, drag: .995, rot: rnd(0, 6), vr: rnd(-.2, .2),
          life: 220, fade: 40, size: (em ? rnd(16, 24) : rnd(6, 11)) * uu(), circle: false,
          color: pick(['#ff5252', '#ffd54a', '#4cff6b', '#4dc3ff', '#d36bff', '#ffffff']), emoji: em ? pick(['⭐', '♻️', '🌟', '🍃']) : null
        });
      }
    }, 55);
    setTimeout(function () { clearInterval(t); }, ms);
  }
  function floatText(x, y, text, color) {
    var el = document.createElement('div');
    el.className = 'fx-float'; el.textContent = text; el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.color = color;
    cont.appendChild(el);
    if (!el.animate) { setTimeout(function () { el.remove(); }, 900); return; }
    var a = el.animate([
      { transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 },
      { transform: 'translate(-50%,-110%) scale(1.25)', opacity: 1, offset: .25 },
      { transform: 'translate(-50%,-260%) scale(1)', opacity: 0 }
    ], { duration: 1000, easing: 'ease-out' });
    a.onfinish = function () { el.remove(); };
  }
  function binPoint(bin) {
    var r = bin.getBoundingClientRect(), c = cRect();
    return { x: r.left + r.width / 2 - c.left, y: r.top + r.height * .3 - c.top };
  }
  function flash(color) {
    cont.style.setProperty('--fx-flash', color);
    retrigger(cont, 'fx-flash');
  }
  function bounce(bin, cls) {
    bin.classList.remove(cls); void bin.offsetWidth; bin.classList.add(cls);
    bin.addEventListener('animationend', function h(e) { if (e.target.tagName === 'IMG') { bin.classList.remove(cls); bin.removeEventListener('animationend', h); } });
  }

  /* ---------- 5. hook ke fungsi game ---------- */
  var lastBin = null;
  function binAt(cx, cy) {
    var found = null;
    document.querySelectorAll('.bin').forEach(function (b) {
      var r = b.getBoundingClientRect();
      if (!found && cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom) found = b;
    });
    return found;
  }

  wrap('finishDrop', function (orig) {
    return function (cx, cy) {
      lastBin = binAt(cx, cy);
      clearHover();
      try { return orig.apply(this, arguments); } finally { lastBin = null; }
    };
  });

  wrap('showFeedback', function (orig) {
    return function (text) {
      var r = orig.apply(this, arguments);
      retrigger($('feedback'), 'fx-pop');
      var t = String(text);
      if (t.indexOf('Benar') > -1) {
        if (lastBin) {
          var p = binPoint(lastBin), type = lastBin.dataset.type;
          burst(p.x, p.y, type);
          floatText(p.x, p.y - 10, '+1 ✔', '#7dff9c');
          bounce(lastBin, 'fx-bounce');
        }
        flash('rgba(70,255,130,.55)');
        retrigger($('prog-correct'), 'fx-bump'); retrigger($('prog-done'), 'fx-bump');
      } else if (t.indexOf('Salah') > -1) {
        if (lastBin) {
          var q = binPoint(lastBin);
          burst(q.x, q.y, 'bad', 22);
          bounce(lastBin, 'fx-nope');
        }
        flash('rgba(255,50,50,.8)'); sfx.lock();
        retrigger($('prog-wrong'), 'fx-bump'); retrigger($('prog-done'), 'fx-bump');
      } else if (t.indexOf('lewat') > -1) {
        flash('rgba(255,120,40,.6)');
        retrigger($('prog-done'), 'fx-bump');
      }
      return r;
    };
  });

  wrap('dropAnimate', function (orig) {
    return function (el, binEl, onDone) {
      // bug bawaan: saat nyawa terakhir hilang, game over mengosongkan dragEl -> el bernilai null
      if (!el || !binEl) { if (onDone) onDone(); return; }
      if (!el.animate) return orig.apply(this, arguments);
      el.classList.add('fx-dropping'); el.style.pointerEvents = 'none';
      var er = el.getBoundingClientRect(), br = binEl.getBoundingClientRect();
      var dx = (br.left + br.width / 2) - (er.left + er.width / 2);
      var dy = (br.top + br.height * .3) - (er.top + er.height / 2);
      var lift = Math.min(100, Math.abs(dy) * .35 + 30), spin = (dx >= 0 ? 1 : -1) * 320;
      var anim = el.animate([
        { transform: 'translate(0,0) scale(1.15) rotate(0deg)', opacity: 1 },
        { transform: 'translate(' + (dx * .45) + 'px,' + (dy * .45 - lift) + 'px) scale(1.1) rotate(' + (spin * .5) + 'deg)', opacity: 1, offset: .45 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.12) rotate(' + spin + 'deg)', opacity: .15 }
      ], { duration: 380, easing: 'cubic-bezier(.4,0,.8,.6)', fill: 'forwards' });
      var ended = false;
      function end() {
        if (ended) return; ended = true;
        el.remove(); sfx.drop();
        if (onDone) onDone();
      }
      anim.onfinish = end;
      setTimeout(end, 560);
    };
  });

  wrap('triggerLock', function (orig) {
    return function (t) {
      var r = orig.apply(this, arguments);
      sfx.lock(); var b = $('bin-' + t); if (b) bounce(b, 'fx-nope');
      return r;
    };
  });
  wrap('unlockBin', function (orig) {
    return function (t) {
      var r = orig.apply(this, arguments);
      sfx.unlock(); var b = $('bin-' + t);
      if (b) { var p = binPoint(b); burst(p.x, p.y, t, 34); bounce(b, 'fx-bounce'); }
      return r;
    };
  });
  wrap('addCombo', function (orig) {
    return function () {
      var r = orig.apply(this, arguments);
      retrigger($('combo-hud'), 'fx-pop'); sfx.tick();
      return r;
    };
  });
  wrap('addTime', function (orig) {
    return function () {
      var r = orig.apply(this, arguments);
      retrigger($('bonus-hud'), 'fx-pop'); retrigger($('timer-hud'), 'fx-bump'); sfx.star(2);
      return r;
    };
  });

  /* ---------- 6. interaksi seret: suara, sorotan tong, jejak kilau ---------- */
  var hoverBin = null, pending = false, mx = 0, my = 0, lastTrail = 0;
  function clearHover() { if (hoverBin) hoverBin.classList.remove('fx-hover'); hoverBin = null; }
  function xy(e) {
    var t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]);
    return t ? [t.clientX, t.clientY] : [e.clientX, e.clientY];
  }
  function onMove(e) {
    var p = xy(e); mx = p[0]; my = p[1];
    if (!pending) { pending = true; requestAnimationFrame(applyMove); }
  }
  function applyMove() {
    pending = false;
    var dragging = cont.querySelector('.trash-item.dragging');
    var found = dragging ? binAt(mx, my) : null;
    if (dragging) {
      var now = performance.now();
      if (now - lastTrail > 35) {
        lastTrail = now; var c = cRect();
        add({ x: mx - c.left, y: my - c.top, vx: rnd(-.6, .6), vy: rnd(-.6, .6), g: .02, drag: .96, rot: 0, vr: 0, life: 24, fade: 24, size: rnd(2, 4.5) * uu(), color: '#fff59d', circle: true });
      }
    }
    if (found !== hoverBin) {
      clearHover();
      if (found) { found.classList.add('fx-hover'); sfx.tick(); }
      hoverBin = found;
    }
  }
  document.addEventListener('mousemove', onMove, { passive: true });
  document.addEventListener('touchmove', onMove, { passive: true });
  ['mouseup', 'touchend', 'touchcancel'].forEach(function (ev) { document.addEventListener(ev, clearHover, { passive: true }); });
  function grab(e) { if (e.target.closest && e.target.closest('.trash-item')) sfx.pick(); }
  cont.addEventListener('mousedown', grab, true);
  cont.addEventListener('touchstart', grab, { capture: true, passive: true });

  /* ---------- 7. bintang HUD & layar hasil ---------- */
  var lit = {};
  var starsHud = $('stars-hud');
  if (starsHud) {
    new MutationObserver(function () {
      ['star1', 'star2', 'star3'].forEach(function (id, i) {
        var e = $(id); if (!e) return;
        var on = e.classList.contains('lit');
        if (on && !lit[id]) {
          retrigger(e, 'fx-starpop'); sfx.star(i);
          var r = e.getBoundingClientRect(), c = cRect();
          burst(r.left + r.width / 2 - c.left, r.top + r.height / 2 - c.top, 'anorganik', 14);
        }
        lit[id] = on;
      });
    }).observe(starsHud, { subtree: true, attributes: true, attributeFilter: ['class'] });
  }

  function onShown(id, fn) {
    var e = $(id); if (!e) return;
    var was = false;
    new MutationObserver(function () {
      var vis = getComputedStyle(e).display !== 'none';
      if (vis && !was) fn(e);
      was = vis;
    }).observe(e, { attributes: true, attributeFilter: ['style', 'class'] });
  }
  onShown('result-screen', function () {
    var el = $('result-stars'); if (!el) return;
    var n = ((el.textContent || '').match(/★/g) || []).length;
    el.innerHTML = '';
    for (var i = 0; i < 3; i++) {
      var sp = document.createElement('span');
      sp.className = 'fx-rstar ' + (i < n ? 'on' : 'off'); sp.style.setProperty('--i', i);
      sp.textContent = i < n ? '★' : '☆'; el.appendChild(sp);
    }
    try { if (n > (+localStorage.getItem('pjg_stars_' + LV) || 0)) localStorage.setItem('pjg_stars_' + LV, n); } catch (e) {}
    for (var k = 0; k < n; k++) (function (k) { setTimeout(function () { sfx.star(k); }, 300 + k * 380); })(k);
    if (n >= 1) rain(n === 3 ? 3400 : 2200, n === 3 ? 4 : 2);
  });
  onShown('gameover-screen', function () {
    retrigger(cont, 'fx-shake'); sfx.lock();
  });

  /* ---------- 8. tombol suara + maskot interaktif ---------- */
  var fab = document.createElement('button');
  fab.type = 'button'; fab.className = 'fx-fab'; fab.setAttribute('aria-label', 'Nyalakan / matikan suara');
  document.body.appendChild(fab);
  PJG.onMute(function (m) { fab.textContent = m ? '🔇' : '🔊'; });
  fab.addEventListener('click', function () { PJG.toggleMute(); sfx.click(); });

  var facts = [
    'Kulit pisang bisa jadi kompos! 🍌', 'Baterai bekas itu B3, jangan dibuang sembarangan! 🔋',
    'Botol plastik butuh ratusan tahun untuk terurai 🧴', 'Lampu neon mengandung merkuri, masuk tong B3! 💡',
    'Kardus bersih bisa didaur ulang jadi kertas baru 📦', 'Sisa makanan bisa diolah jadi kompos 🌱',
    'Obat kedaluwarsa itu limbah B3, jangan dibuang ke wastafel 💊'
  ];
  var fi = Math.floor(Math.random() * facts.length), face = $('mascot-face'), bub = $('mascot-bubble');
  if (face && bub) face.addEventListener('click', function () {
    bub.textContent = facts[fi++ % facts.length]; bub.classList.add('show');
    retrigger(face, 'mbounce'); sfx.tick();
    clearTimeout(bub._ft); bub._ft = setTimeout(function () { bub.classList.remove('show'); }, 4200);
  });
})();
