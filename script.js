/* =========================================================
   هدية مَلْوكه — كل الحركات هنا
   ========================================================= */
(function () {
  'use strict';

  var cfg = window.GIFT_CONFIG || {};
  var html = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- Toast ---------------- */
  var toastEl = $('#toast');
  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2200);
  }

  /* ---------------- بدائل الصور الناقصة ---------------- */
  $$('img[data-asset]').forEach(function (img) {
    function markMissing() {
      if (img.classList.contains('hero__gif')) {
        img.classList.add('is-missing');
        return;
      }
      var holder = img.closest('.chat-frame');
      if (holder) holder.classList.add('is-missing');
    }
    img.addEventListener('error', markMissing);
    img.addEventListener('load', function () {
      if (!img.naturalWidth) markMissing();
    });
    if (img.complete && img.naturalWidth === 0) markMissing();
  });

  /* ---------------- ظهور العناصر مع التمرير ---------------- */
  var revealEls = $$('.reveal-up');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------------- الموسيقى ---------------- */
  var audio = $('#music');
  var musicBtn = $('#musicBtn');

  function setMusicState(playing) {
    if (!musicBtn) return;
    musicBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    musicBtn.setAttribute('aria-label', playing ? 'إيقاف الموسيقى' : 'تشغيل الموسيقى');
  }
  function tryPlayMusic() {
    if (!audio || !musicBtn || musicBtn.hidden) return;
    var p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(function () { setMusicState(true); }).catch(function () { setMusicState(false); });
    } else {
      setMusicState(!audio.paused);
    }
  }
  if (audio && musicBtn) {
    audio.addEventListener('loadedmetadata', function () { musicBtn.hidden = false; });
    audio.addEventListener('error', function () { musicBtn.hidden = true; });
    audio.preload = 'metadata';
    try { audio.load(); } catch (e) {}

    musicBtn.addEventListener('click', function () {
      if (audio.paused) {
        tryPlayMusic();
      } else {
        audio.pause();
        setMusicState(false);
      }
    });
  }

  /* ---------------- شاشة القفل ---------------- */
  var lock = $('#lock');
  var lockForm = $('#lockForm');
  var lockInput = $('#lockCode');
  var lockMsg = $('#lockMsg');
  var lockCard = $('.lock__card');

  function normalizeCode(raw) {
    return String(raw == null ? '' : raw)
      .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
      .replace(/[۰-۹]/g, function (d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); })
      .replace(/[\s\u200c\u200d\u200e\u200f]/g, '')
      .replace(/[.،,٫٬]/g, ':');
  }

  function unlock() {
    try { sessionStorage.setItem('maloka_unlocked', '1'); } catch (e) {}
    html.classList.remove('is-locked');
    window.scrollTo(0, 0);
    if (lock) {
      lock.classList.add('lock--open');
      setTimeout(function () {
        lock.hidden = true;
      }, reduceMotion ? 0 : 640);
    }
    // نبدأ الموسيقى بعد فتح القفل مباشرة (الضغطة تعتبر تفاعل من المستخدم)
    setTimeout(tryPlayMusic, 350);
  }

  if (lockForm && lockInput) {
    if (html.classList.contains('is-locked')) {
      setTimeout(function () { try { lockInput.focus({ preventScroll: true }); } catch (e) { lockInput.focus(); } }, 120);
    }
    lockForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var val = normalizeCode(lockInput.value);
      var target = normalizeCode(cfg.code || '12:00');
      var targetNoColon = target.replace(/[:]/g, '');

      if (!val) {
        lockMsg.textContent = 'اكتبي الرمز أول…';
        lockInput.focus();
        return;
      }
      if (val === target || val === targetNoColon) {
        lockMsg.style.color = 'var(--ink)';
        lockMsg.textContent = 'صح! لحظة… تنفتح المفاجأة';
        unlock();
      } else {
        lockMsg.style.color = '';
        lockMsg.textContent = 'مو هي… جربي مرة ثانية';
        if (lockCard) {
          lockCard.classList.remove('is-shaking');
          void lockCard.offsetWidth;
          lockCard.classList.add('is-shaking');
        }
        lockInput.select();
      }
    });
    lockInput.addEventListener('input', function () {
      if (lockMsg.textContent) lockMsg.textContent = '';
    });
  }

  if (!html.classList.contains('is-locked') && lock) lock.hidden = true;

  /* ---------------- كونفيتي ---------------- */
  var canvas = $('#confetti');
  var ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
  var particles = [];
  var rafId = null;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var COLORS = ['#0b0b0b', '#f3efe6', '#d7262e', '#a3121a', '#8b8578', '#ffffff'];

  function sizeCanvas() {
    if (!canvas) return;
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  if (canvas && ctx) {
    sizeCanvas();
    window.addEventListener('resize', sizeCanvas);
  }

  function burstConfetti(nx, ny, count) {
    if (!ctx || reduceMotion) return;
    count = count || 150;
    var ox = nx * window.innerWidth;
    var oy = ny * window.innerHeight;
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var sp = 4 + Math.random() * 13;
      particles.push({
        x: ox, y: oy,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 7,
        g: 0.24 + Math.random() * 0.16,
        w: 6 + Math.random() * 8,
        h: 8 + Math.random() * 10,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.32,
        color: COLORS[(Math.random() * COLORS.length) | 0],
        round: Math.random() < 0.3,
        life: 140 + Math.random() * 90,
        age: 0,
        drag: 0.992
      });
    }
    if (!rafId) rafId = requestAnimationFrame(confettiLoop);
  }

  function confettiLoop() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    particles = particles.filter(function (p) {
      return p.age < p.life && p.y < window.innerHeight + 80;
    });
    particles.forEach(function (p) {
      p.age++;
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.g;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, Math.min(1, (p.life - p.age) / 45));
      ctx.fillStyle = p.color;
      if (p.round) {
        ctx.beginPath();
        ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
    });
    if (particles.length) {
      rafId = requestAnimationFrame(confettiLoop);
    } else {
      rafId = null;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  /* ---------------- بيانات الحساب ---------------- */
  var credEmail = $('#credEmail');
  var credPassword = $('#credPassword');
  var credsNote = $('#credsNote');

  function isFilled(v) {
    v = String(v || '').trim();
    return !!v && !/^(EMAIL|PASSWORD|ضع|—)/i.test(v);
  }
  function fillCreds() {
    var email = String(cfg.email || '').trim();
    var pass = String(cfg.password || '').trim();
    var ready = isFilled(email) && isFilled(pass);
    if (credEmail) credEmail.textContent = ready ? email : '—';
    if (credPassword) credPassword.textContent = ready ? pass : '—';
    if (credsNote) credsNote.hidden = ready;
  }
  fillCreds();

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  $$('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var which = btn.getAttribute('data-copy');
      var el = which === 'email' ? credEmail : credPassword;
      var val = el ? el.textContent.trim() : '';
      if (!isFilled(val)) { toast('ما فيه شي يننسخ'); return; }
      copyText(val).then(function (ok) {
        if (ok) {
          toast(which === 'email' ? 'تم نسخ الإيميل ✅' : 'تم نسخ الباسورد ✅');
        } else {
          toast('ما قدرنا ننسخ — انسخيه يدويًا');
        }
      });
    });
  });

  /* ---------------- البوكس والمفاجأة ---------------- */
  var giftBox = $('#giftBox');
  var giftReveal = $('#giftReveal');
  var giftHint = $('#giftHint');
  var giftOpened = false;

  function openGift() {
    if (giftOpened || !giftBox || !giftReveal) return;
    giftOpened = true;

    giftBox.classList.add('is-open');
    giftBox.setAttribute('aria-expanded', 'true');

    var rect = giftBox.getBoundingClientRect();
    var cx = (rect.left + rect.width / 2) / window.innerWidth;
    var cy = (rect.top + rect.height / 2) / window.innerHeight;
    if (!reduceMotion) burstConfetti(cx, cy, 170);

    setTimeout(function () {
      giftBox.classList.add('is-gone');
      if (giftHint) giftHint.classList.add('is-gone');
      giftReveal.hidden = false;
      giftReveal.classList.add('reveal--in');

      if (!reduceMotion) setTimeout(function () { burstConfetti(0.5, 0.3, 70); }, 420);

      setTimeout(function () {
        try {
          giftReveal.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        } catch (e) { giftReveal.scrollIntoView(); }
      }, reduceMotion ? 0 : 450);
    }, reduceMotion ? 0 : 520);
  }

  if (giftBox) giftBox.addEventListener('click', openGift);

})();
