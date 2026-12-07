/* =========================================================
   Trash Shorting — logika menu (splash, menu, pilih level, info)
   Catatan: file ini sebelumnya berisi sisa kode "Zombie Shooter"
   (kanvas, zombie, peluru) yang merujuk elemen & aset yang tidak ada
   dan menimbulkan error. Sudah dibersihkan.
   ========================================================= */
(function () {
  'use strict';
  var PJG = window.PJG;
  function $(id) { return document.getElementById(id); }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  var LEVELS = [
    ['Dasar Sortir', 'Kenali sampah organik & anorganik'],
    ['Adu Cepat', 'Pilah sampah sambil melawan waktu'],
    ['Jaga Nyawa', 'Setiap kesalahan ada harganya'],
    ['Sampah B3', 'Kenali limbah berbahaya'],
    ['Tong Terkunci', 'Jawab kuis untuk membuka tong'],
    ['Akselerasi', 'Belt makin lama makin cepat'],
    ['Label Lenyap', 'Hafalkan posisi tiap tong'],
    ['Kesalahan Berantai', 'Salah beruntun = penalti besar'],
    ['Dua Jalur Belt', 'Dua jalur berlawanan arah'],
    ['Kiamat Total', 'Tantangan terakhir. Siap?']
  ];
  var TIPS = [
    'Tahukah kamu? Kulit pisang bisa jadi kompos 🍌',
    'Botol plastik butuh ratusan tahun untuk terurai 🧴',
    'Baterai bekas termasuk limbah B3, jangan dibuang sembarangan 🔋',
    'Lampu neon mengandung merkuri, masukkan ke tong B3 💡',
    'Kardus bersih bisa didaur ulang jadi kertas baru 📦',
    'Sisa makanan bisa diolah menjadi kompos 🌱',
    'Obat kedaluwarsa termasuk limbah B3 💊'
  ];

  var screens = { menu: $('menu'), levels: $('levels'), info: $('info') };
  var current = 'menu';
  var splash = $('splash');
  var started = false;

  /* ---------- progres level ---------- */
  var fromLevel = false;
  try { fromLevel = sessionStorage.getItem('pjg_from_level') === '1'; sessionStorage.removeItem('pjg_from_level'); } catch (e) {}
  if (!fromLevel) {                       // kunjungan baru -> mulai dari level 1 (perilaku asli game)
    try { for (var i = 1; i <= 10; i++) { localStorage.removeItem('pjg_level_' + i + '_done'); localStorage.removeItem('pjg_stars_' + i); } } catch (e) {}
  }
  function isDone(n) { try { return localStorage.getItem('pjg_level_' + n + '_done') === '1'; } catch (e) { return n === 1; } }
  function isUnlocked(n) { return n === 1 || isDone(n - 1); }

  function renderLevels() {
    var nextMarked = false;
    document.querySelectorAll('.lv').forEach(function (b) {
      var n = +b.dataset.level, ok = isUnlocked(n), st = PJG.stars(n);
      b.classList.toggle('locked', !ok);
      b.setAttribute('aria-disabled', ok ? 'false' : 'true');
      var s = b.querySelector('.lv-stars');
      s.textContent = '★★★'.slice(0, st) + '☆☆☆'.slice(0, 3 - st);
      s.classList.toggle('has', st > 0);
      var isNext = ok && !isDone(n) && !nextMarked;
      if (isNext) nextMarked = true;
      b.classList.toggle('next', isNext);
    });
    var riders = document.querySelector('.riders');
    if (riders) riders.style.setProperty('--rw', riders.clientWidth + 'px');
  }

  /* ---------- navigasi layar ---------- */
  function show(name) {
    current = name;
    Object.keys(screens).forEach(function (k) { screens[k].classList.toggle('is-active', k === name); });
    if (name === 'levels') { renderLevels(); setTimeout(renderLevels, 60); }
    var inf = screens.info.querySelector('.info-scroll'); if (name === 'info' && inf) inf.scrollTop = 0;
  }
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  /* ---------- musik & suara ---------- */
  var music = new Audio('sound/mainmenu.mp3');
  music.loop = true; music.volume = 0.5;
  var soundBtn = $('btnSound');
  PJG.onMute(function (m) { soundBtn.textContent = m ? '🔇' : '🔊'; soundBtn.classList.toggle('off', m); });
  soundBtn.addEventListener('click', function (e) { e.stopPropagation(); PJG.toggleMute(); PJG.sfx.click(); });

  function startMusic() { music.play().catch(function () {}); }

  /* ---------- splash ---------- */
  function begin() {
    if (started) return; started = true;
    splash.classList.add('hide');
    PJG.sfx.whoosh();
    startMusic();
    show('menu');
  }
  splash.addEventListener('click', begin);
  splash.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); begin(); } });

  if (fromLevel) {                          // kembali dari level -> langsung ke pilih level
    started = true; splash.classList.add('hide'); splash.style.display = 'none';
    show('levels'); startMusic();
  }

  /* ---------- tombol ---------- */
  $('btnPlay').addEventListener('click', function () { PJG.sfx.click(); show('levels'); });
  $('btnInfo').addEventListener('click', function () { PJG.sfx.click(); show('info'); });
  $('btnBackLevel').addEventListener('click', function () { PJG.sfx.click(); show('menu'); });
  $('btnBackInfo').addEventListener('click', function () { PJG.sfx.click(); show('menu'); });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && current !== 'menu' && started) show('menu');
  });

  var cap = $('lvCaption'), capDefault = cap.textContent;
  document.querySelectorAll('.lv').forEach(function (b) {
    var n = +b.dataset.level;
    function setCap() {
      cap.textContent = isUnlocked(n) ? 'Level ' + n + ' · ' + LEVELS[n - 1][0] + ': ' + LEVELS[n - 1][1]
                                      : '🔒 Level ' + n + ' terkunci. Selesaikan Level ' + (n - 1) + ' dulu';
    }
    b.addEventListener('mouseenter', function () { setCap(); PJG.sfx.tick(); });
    b.addEventListener('focus', setCap);
    b.addEventListener('mouseleave', function () { cap.textContent = capDefault; });
    b.addEventListener('click', function () {
      if (!isUnlocked(n)) {
        b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
        PJG.sfx.lock(); setCap(); toast('🔒 Selesaikan Level ' + (n - 1) + ' dengan minimal ⭐ untuk membuka');
        return;
      }
      PJG.sfx.click(); music.pause();
      document.body.classList.add('leaving');
      setTimeout(function () { window.location.href = 'level' + n + '.html'; }, 340);
    });
  });

  /* ---------- dekorasi: ikon melayang, tip bergilir, parallax, percikan ---------- */
  var fl = $('floaters'), icons = ['♻️', '🍃', '🌿', '🍎', '🧴', '🔋', '📦'];
  for (var k = 0; k < 14; k++) {
    var s = document.createElement('span');
    s.className = 'fl'; s.textContent = icons[k % icons.length];
    s.style.cssText = '--x:' + rnd(2, 96).toFixed(1) + ';--z:' + rnd(18, 34).toFixed(0) + ';--d:' + rnd(14, 28).toFixed(1) +
      's;--dl:-' + rnd(0, 28).toFixed(1) + 's;--sw:' + rnd(-50, 50).toFixed(0) + 'px';
    fl.appendChild(s);
  }
  var tip = $('tip'), ti = Math.floor(Math.random() * TIPS.length);
  tip.textContent = TIPS[ti];
  setInterval(function () {
    if (document.hidden) return;
    tip.classList.add('swap');
    setTimeout(function () { ti = (ti + 1) % TIPS.length; tip.textContent = TIPS[ti]; tip.classList.remove('swap'); }, 350);
  }, 5500);

  var scene = $('scene'), pend = false, px = 0, py = 0;
  window.addEventListener('pointermove', function (e) {
    px = (e.clientX / window.innerWidth - .5) * 2; py = (e.clientY / window.innerHeight - .5) * 2;
    if (!pend) { pend = true; requestAnimationFrame(function () { pend = false; scene.style.setProperty('--px', px.toFixed(3)); scene.style.setProperty('--py', py.toFixed(3)); }); }
  }, { passive: true });

  var SPARK = ['✨', '⭐', '♻️', '🍃', '🌿'];
  window.addEventListener('pointerdown', function (e) {
    if (e.target.closest('button, .lv, .info-scroll, #splash')) return;
    for (var i = 0; i < 8; i++) {
      var el = document.createElement('span'), a = (Math.PI * 2 * i) / 8 + rnd(-.3, .3), d = rnd(50, 110);
      el.className = 'spark'; el.textContent = SPARK[i % SPARK.length];
      el.style.cssText = 'left:' + e.clientX + 'px;top:' + e.clientY + 'px;--dx:' + (Math.cos(a) * d).toFixed(0) + 'px;--dy:' + (Math.sin(a) * d).toFixed(0) + 'px;--r:' + rnd(-90, 90).toFixed(0) + 'deg';
      document.body.appendChild(el);
      el.addEventListener('animationend', function () { this.remove(); });
    }
    PJG.sfx.tick();
  });

  window.addEventListener('resize', function () { if (current === 'levels') renderLevels(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) { document.body.classList.remove('leaving'); renderLevels(); } });
})();
