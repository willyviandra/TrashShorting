/* =========================================================
   PJG · boot.js  (dimuat di <head> semua halaman)
   - skala layar (--s) agar HUD proporsional di semua ukuran
   - audio: mute global, auto-resume musik, pause saat tab disembunyikan
   - efek suara sintetis (tanpa file tambahan)
   - fxK(): kecepatan sampah konsisten di semua layar & refresh rate
   - fxStart(): kartu level + hitung mundur 3-2-1-GO
   ========================================================= */
(function () {
  'use strict';
  var root = document.documentElement;
  var DW = 1440, DH = 1025;           // ukuran desain latar level (t1..t10.png)

  /* ---------- 1. skala layar ---------- */
  function calcScale() {
    var w = window.innerWidth, h = window.innerHeight;
    var cw = Math.min(w, h * DW / DH);
    var s = Math.max(0.2, cw / DW);
    window.__fxScale = s;
    root.style.setProperty('--s', s.toFixed(4));
    root.style.setProperty('--vh', (h * 0.01).toFixed(3) + 'px');
  }
  calcScale();
  window.addEventListener('resize', calcScale);
  window.addEventListener('orientationchange', function () { setTimeout(calcScale, 150); });

  /* ---------- 2. audio ---------- */
  var KEY = 'pjg_muted';
  var muted = false;
  try { muted = localStorage.getItem(KEY) === '1'; } catch (e) {}
  var tracked = [], blocked = [], listeners = [];
  var NativeAudio = window.Audio;
  var nativePlay = HTMLMediaElement.prototype.play;
  var nativePause = HTMLMediaElement.prototype.pause;

  function FxAudio(src) {
    var a = (src === undefined) ? new NativeAudio() : new NativeAudio(src);
    a.muted = muted;
    tracked.push(a);
    if (tracked.length > 60) {
      tracked = tracked.filter(function (x) { return !x.ended && !(x.paused && x.currentTime === 0 && x.loop === false && x._fxUsed); });
    }
    return a;
  }
  FxAudio.prototype = NativeAudio.prototype;
  window.Audio = FxAudio;

  // Autoplay diblokir browser? simpan, lalu putar saat sentuhan pertama.
  HTMLMediaElement.prototype.play = function () {
    var el = this; el._fxUsed = true;
    var p = nativePlay.apply(this, arguments);
    if (p && p.catch) {
      p.catch(function (err) {
        if (err && err.name === 'NotAllowedError' && el.loop && blocked.indexOf(el) < 0) blocked.push(el);
      });
    }
    return p;
  };
  HTMLMediaElement.prototype.pause = function () {
    var i = blocked.indexOf(this);
    if (i > -1) blocked.splice(i, 1);
    return nativePause.apply(this, arguments);
  };

  var AC = window.AudioContext || window.webkitAudioContext, ctx = null;
  function getCtx() {
    if (!AC) return null;
    if (!ctx) { try { ctx = new AC(); } catch (e) { return null; } }
    if (ctx.state === 'suspended') ctx.resume().catch(function () {});
    return ctx;
  }
  function onGesture() {
    getCtx();
    var list = blocked.splice(0);
    list.forEach(function (el) { if (el.paused) nativePlay.call(el).catch(function () {}); });
  }
  ['pointerdown', 'keydown', 'touchend'].forEach(function (ev) {
    window.addEventListener(ev, onGesture, { passive: true });
  });

  var resumeList = [];
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      resumeList = tracked.filter(function (a) { return !a.paused && !a.ended; });
      resumeList.forEach(function (a) { nativePause.call(a); });
    } else {
      resumeList.forEach(function (a) { nativePlay.call(a).catch(function () {}); });
      resumeList = [];
    }
  });

  /* ---------- 3. efek suara sintetis ---------- */
  function tone(freq, dur, type, vol, when, slideTo) {
    if (muted) return;
    var c = getCtx(); if (!c || c.state !== 'running') return;
    var t0 = c.currentTime + (when || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }
  var sfx = {
    click:  function () { tone(660, 0.08, 'triangle', 0.10); },
    tick:   function () { tone(980, 0.035, 'sine', 0.05); },
    pick:   function () { tone(420, 0.12, 'triangle', 0.12, 0, 760); },
    drop:   function () { tone(200, 0.16, 'sine', 0.18, 0, 80); },
    whoosh: function () { tone(280, 0.22, 'sawtooth', 0.035, 0, 1100); },
    count:  function () { tone(520, 0.14, 'square', 0.07); },
    go:     function () { tone(784, 0.10, 'square', 0.08); tone(1175, 0.28, 'square', 0.08, 0.10); },
    star:   function (i) { tone(600 + (i || 0) * 170, 0.28, 'triangle', 0.13); tone(900 + (i || 0) * 170, 0.2, 'sine', 0.06, 0.06); },
    lock:   function () { tone(210, 0.08, 'square', 0.07); tone(150, 0.14, 'square', 0.07, 0.08); },
    unlock: function () { tone(520, 0.08, 'triangle', 0.1); tone(780, 0.16, 'triangle', 0.1, 0.08); }
  };

  window.PJG = {
    sfx: sfx,
    get muted() { return muted; },
    setMuted: function (v) {
      muted = !!v;
      try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) {}
      tracked.forEach(function (a) { a.muted = muted; });
      listeners.forEach(function (f) { f(muted); });
    },
    toggleMute: function () { this.setMuted(!muted); },
    onMute: function (f) { listeners.push(f); f(muted); },
    stars: function (n) {                     // bintang terbaik per level
      try { return +localStorage.getItem('pjg_stars_' + n) || 0; } catch (e) { return 0; }
    }
  };

  /* ---------- 4. kecepatan konsisten ---------- */
  // Dipanggil dari moveItem(): kalikan dengan skala layar dan waktu antar-frame,
  // sehingga sampah butuh waktu sama untuk melintasi belt di HP maupun layar 144 Hz.
  window.fxK = function (item) {
    var now = performance.now();
    var dt = item._t ? (now - item._t) / 16.667 : 1;
    item._t = now;
    if (!(dt > 0) || dt > 15) dt = 1;        // jeda lama (drag / tab tersembunyi): mulai ulang normal
    else if (dt > 6) dt = 6;                 // frame lambat: tetap kejar waktu, tapi dibatasi
    return dt * (window.__fxScale || 1);
  };

  /* ---------- 5. overlay putar layar (HP portrait) ---------- */
  try { if (sessionStorage.getItem('fxPortraitOk') === '1') root.classList.add('fx-portrait-ok'); } catch (e) {}
  window.fxEnsureRotate = function () {
    if (document.getElementById('fx-rotate') || !document.body) return;
    var d = document.createElement('div');
    d.id = 'fx-rotate';
    d.innerHTML = '<div class="fx-rot-phone"></div><div class="fx-rot-title">Putar HP ke mode landscape</div>' +
      '<div class="fx-rot-sub">Game ini paling seru dimainkan dengan layar mendatar.</div>' +
      '<button class="fx-rot-btn" type="button">Tetap main di layar tegak</button>';
    d.querySelector('button').addEventListener('click', function () {
      root.classList.add('fx-portrait-ok');
      try { sessionStorage.setItem('fxPortraitOk', '1'); } catch (e) {}
    });
    document.body.appendChild(d);
  };

  /* ---------- 6. kartu level + hitung mundur ---------- */
  window.fxStart = function () {
    window.fxEnsureRotate();
    var rot = document.getElementById('fx-rotate');
    if (rot && getComputedStyle(rot).display !== 'none') {   // tunggu sampai HP diputar
      setTimeout(window.fxStart, 300);
      return;
    }
    var cont = document.getElementById('game-container');
    var begin = function () { if (typeof window.startGame === 'function') window.startGame(); };
    if (!cont) { begin(); return; }
    ['result-screen', 'gameover-screen'].forEach(function (id) {
      var e = document.getElementById(id); if (e) e.style.display = 'none';
    });
    var old = document.getElementById('fx-intro'); if (old) old.remove();

    var first = !window.fxStart._done; window.fxStart._done = true;
    var parts = document.title.split(/\s*[–-]\s*/);
    var lvTxt = (parts[0] || '').toUpperCase(), nmTxt = parts[1] || '';

    var box = document.createElement('div');
    box.id = 'fx-intro';
    box.innerHTML =
      '<div class="fx-intro-card"><div class="fx-intro-lv"></div><div class="fx-intro-name"></div></div>' +
      '<div class="fx-count" aria-live="assertive"></div>' +
      '<div class="fx-skip">Ketuk untuk melewati</div>';
    box.querySelector('.fx-intro-lv').textContent = lvTxt;
    box.querySelector('.fx-intro-name').textContent = nmTxt;
    cont.appendChild(box);
    if (!first) box.classList.add('no-card');

    var cnt = box.querySelector('.fx-count'), timers = [], done = false;
    function show(txt, go) {
      cnt.textContent = txt;
      cnt.classList.toggle('go', !!go);
      cnt.classList.remove('pop'); void cnt.offsetWidth; cnt.classList.add('pop');
      go ? sfx.go() : sfx.count();
    }
    function finish() {
      if (done) return; done = true;
      timers.forEach(clearTimeout);
      box.classList.add('out');
      setTimeout(function () { box.remove(); }, 260);
      begin();
    }
    var t0 = first ? 1000 : 0, step = first ? 650 : 560;
    if (first) sfx.whoosh();
    timers.push(setTimeout(function () { box.classList.add('counting'); show('3'); }, t0));
    timers.push(setTimeout(function () { show('2'); }, t0 + step));
    timers.push(setTimeout(function () { show('1'); }, t0 + step * 2));
    timers.push(setTimeout(function () { show('GO!', true); }, t0 + step * 3));
    timers.push(setTimeout(finish, t0 + step * 3 + 520));
    box.addEventListener('pointerdown', function () { setTimeout(finish, 0); });
  };
})();
