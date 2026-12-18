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
      var cover = img.closest('.song-card__cover');
      if (cover) cover.classList.add('is-missing');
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

  /* ---------------- إيموجي البليتش: ستيكرات + تفاعلات ---------------- */
  var chatFrame = $('#chatFrame');
  var EMOJI_SRC = {
    'yoruichi-grin': 'assets/emojis/yoruichi-grin.svg',
    'yoruichi-cat': 'assets/emojis/yoruichi-cat.svg',
    'soifon-blush': 'assets/emojis/soifon-blush.svg',
    'soifon-bee': 'assets/emojis/soifon-bee.svg'
  };
  var EMOJI_KEYS = Object.keys(EMOJI_SRC);

  function floatEmoji(emoji, xPct, yPct) {
    if (!chatFrame || reduceMotion) return;
    var img = document.createElement('img');
    img.className = 'emoji-float';
    img.src = EMOJI_SRC[emoji] || EMOJI_SRC[EMOJI_KEYS[0]];
    img.alt = '';
    img.setAttribute('aria-hidden', 'true');
    img.style.left = (xPct == null ? 50 : xPct) + '%';
    img.style.top = (yPct == null ? 55 : yPct) + '%';
    img.style.setProperty('--dx', ((Math.random() * 2 - 1) * 48).toFixed(0) + 'px');
    img.style.setProperty('--rot', ((Math.random() * 2 - 1) * 28).toFixed(0) + 'deg');
    chatFrame.appendChild(img);
    setTimeout(function () {
      if (img.parentNode) img.parentNode.removeChild(img);
    }, 1150);
  }

  function popOnce(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  if (chatFrame) {
    chatFrame.addEventListener('click', function () {
      popOnce(chatFrame, 'is-pop');
      for (var i = 0; i < 4; i++) {
        (function (n) {
          setTimeout(function () {
            floatEmoji(EMOJI_KEYS[(Math.random() * EMOJI_KEYS.length) | 0],
              12 + Math.random() * 76, 28 + Math.random() * 56);
          }, n * 85);
        })(i);
      }
    });
  }

  $$('.reaction').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var on = !btn.classList.contains('is-on');
      var base = parseInt(btn.getAttribute('data-base'), 10) || 0;
      var countEl = $('.reaction__count', btn);
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (countEl) countEl.textContent = String(base + (on ? 1 : 0));
      if (on) {
        var emoji = btn.getAttribute('data-emoji');
        var img = $('img', btn);
        if (img) {
          img.style.animation = 'none';
          void img.offsetWidth;
          img.style.animation = '';
        }
        floatEmoji(emoji, 50, 55);
        popOnce(chatFrame, 'is-pop');
      }
    });
  });

  $$('.bubble').forEach(function (bubble) {
    bubble.addEventListener('click', function () {
      popOnce(bubble, 'is-pop');
      toast(bubble.getAttribute('data-emoji') === 'soifon-bee' ? 'سوي فون تنطنط 🐝' : 'يوريتشي وسوي فون يباركون 🤍');
    });
  });

  /* ---------------- أغنية الهدية: كلمات كاريوكي متزامنة ---------------- */
  (function initSong() {
    var audioEl = audio;
    var card = $('#songCard');
    if (!audioEl || !card) return;

    var playBtn = $('#songPlay');
    var playLabel = $('#songPlayLabel');
    var nowEl = $('#songNow');
    var lyricsBtn = $('#lyricsBtn');
    var lyricsPanel = $('#lyricsPanel');
    var lyricsList = $('#lyricsList');
    var lyricsFallback = $('#lyricsFallback');
    var seek = $('#songSeek');
    var timeEl = $('#songTime');
    var durEl = $('#songDur');
    var errEl = $('#songError');

    var data = window.SONG_LYRICS || null;
    var lines = data && data.lines && data.lines.length ? data.lines : [];
    var lineEls = [];
    var wordEls = [];
    var wordStarts = [];
    var lyricsReady = false;
    var audioReady = false;
    var started = false;

    /* بناء أسطر الكلمات من البيانات */
    if (lines.length && lyricsList) {
      lines.forEach(function (line, idx) {
        var li = document.createElement('li');
        li.className = 'lyric-line';
        var words = line.w || [];
        var wEls = [];
        words.forEach(function (w, wi) {
          var span = document.createElement('span');
          span.className = 'w';
          span.textContent = w[0];
          li.appendChild(span);
          if (wi < words.length - 1) li.appendChild(document.createTextNode(' '));
          wEls.push(span);
        });
        lyricsList.appendChild(li);
        lineEls.push(li);
        wordEls.push(wEls);
        wordStarts.push(words.map(function (w) { return w[1]; }));
        li.addEventListener('click', function () { seekToLine(idx); });
      });
      lyricsReady = true;
      if (lyricsFallback) lyricsFallback.hidden = true;
    } else {
      if (lyricsList) lyricsList.hidden = true;
      if (lyricsFallback) lyricsFallback.hidden = false;
      if (lyricsBtn) { lyricsBtn.disabled = true; lyricsBtn.setAttribute('aria-expanded', 'true'); }
    }

    /* ---- حالة الكلمات ---- */
    var activeIdx = -2;
    var fullUntil = -2;
    var curWordCount = -1;
    var nowWordEl = null;

    function findState(tMs) {
      var active = -1;
      var lastPast = -1;
      for (var i = 0; i < lines.length; i++) {
        if (lines[i].e <= tMs) lastPast = i;
        if (active < 0 && lines[i].s <= tMs && tMs < lines[i].e) active = i;
      }
      return { active: active, fullUntil: active >= 0 ? active - 1 : lastPast };
    }

    function countWords(i, tMs) {
      var starts = wordStarts[i] || [];
      var n = 0;
      for (var k = 0; k < starts.length; k++) {
        if (starts[k] <= tMs) n++;
        else break;
      }
      return n;
    }

    function scrollToLine(idx) {
      if (!lyricsList || !lyricsPanel || lyricsPanel.hidden) return;
      var li = lineEls[idx];
      if (!li) return;
      var top = li.offsetTop - lyricsList.clientHeight / 2 + li.offsetHeight / 2;
      if (top < 0) top = 0;
      try {
        lyricsList.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
      } catch (e) {
        lyricsList.scrollTop = top;
      }
    }

    function renderLyrics(tMs, forceScroll) {
      if (!lyricsReady) return;
      var st = findState(tMs);
      if (st.active !== activeIdx || st.fullUntil !== fullUntil) {
        if (nowWordEl) { nowWordEl.classList.remove('is-now'); nowWordEl = null; }
        for (var i = 0; i < lineEls.length; i++) {
          var li = lineEls[i];
          var isPast = i <= st.fullUntil;
          var isActive = i === st.active;
          li.classList.toggle('is-past', isPast && !isActive);
          li.classList.toggle('is-active', isActive);
          if (isActive) li.setAttribute('aria-current', 'true');
          else li.removeAttribute('aria-current');
          var ws = wordEls[i];
          var k;
          if (isPast) {
            for (k = 0; k < ws.length; k++) ws[k].classList.add('is-sung');
          } else if (!isActive) {
            for (k = 0; k < ws.length; k++) ws[k].classList.remove('is-sung');
          }
        }
        var changedLine = st.active !== activeIdx;
        activeIdx = st.active;
        fullUntil = st.fullUntil;
        curWordCount = -1;
        if (activeIdx >= 0) {
          var activeWordEls = wordEls[activeIdx];
          for (var z = 0; z < activeWordEls.length; z++) activeWordEls[z].classList.remove('is-sung');
          if (changedLine || forceScroll) scrollToLine(activeIdx);
        }
      }
      if (st.active >= 0) {
        var n = countWords(st.active, tMs);
        if (n !== curWordCount) {
          var ws2 = wordEls[st.active];
          var a;
          if (n > curWordCount) {
            for (a = Math.max(0, curWordCount); a < n; a++) ws2[a].classList.add('is-sung');
          } else {
            for (a = n; a < curWordCount; a++) ws2[a].classList.remove('is-sung');
          }
          if (nowWordEl) nowWordEl.classList.remove('is-now');
          nowWordEl = n > 0 ? ws2[n - 1] : null;
          if (nowWordEl) nowWordEl.classList.add('is-now');
          curWordCount = n;
        }
      } else {
        if (nowWordEl) { nowWordEl.classList.remove('is-now'); nowWordEl = null; }
        curWordCount = 0;
      }
    }

    /* ---- الوقت وشريط التقدّم ---- */
    var draggingSeek = false;

    function fmtTime(sec) {
      if (!isFinite(sec) || sec < 0) sec = 0;
      sec = Math.floor(sec);
      var m = Math.floor(sec / 60);
      var s = sec % 60;
      return m + ':' + (s < 10 ? '0' : '') + s;
    }
    function getDuration() {
      var dur = audioEl.duration;
      if (isFinite(dur) && dur > 0) return dur;
      if (data && data.duration) return data.duration / 1000;
      return 182;
    }
    function paintSeek(pct) {
      if (seek) seek.style.setProperty('--pct', Math.max(0, Math.min(100, pct)) + '%');
    }
    function updateProgress() {
      var dur = getDuration();
      var cur = Math.min(Math.max(audioEl.currentTime || 0, 0), dur);
      if (timeEl) timeEl.textContent = fmtTime(cur);
      if (durEl) durEl.textContent = fmtTime(dur);
      if (!draggingSeek && seek) {
        if (Math.abs(parseFloat(seek.max) - dur) > 0.25) seek.max = String(dur);
        seek.value = String(cur);
        paintSeek((cur / dur) * 100);
      }
    }
    paintSeek(0);

    function seekToLine(idx) {
      var line = lines[idx];
      if (!line) return;
      var target = Math.max(0, (line.s + 30) / 1000);
      try { audioEl.currentTime = target; } catch (e) {}
      renderLyrics(target * 1000, true);
      updateProgress();
      if (audioEl.paused) {
        var p = audioEl.play();
        if (p && p.catch) p.catch(function () {});
      }
    }

    /* ---- حلقة الرسم (rAF) مع الصوت ---- */
    var songRaf = null;
    function songFrame() {
      if (audioEl.paused) { songRaf = null; return; }
      var t = audioEl.currentTime || 0;
      renderLyrics(t * 1000, false);
      updateProgress();
      songRaf = requestAnimationFrame(songFrame);
    }
    function startLoop() {
      if (songRaf == null) songRaf = requestAnimationFrame(songFrame);
    }
    function stopLoop() {
      if (songRaf != null) { cancelAnimationFrame(songRaf); songRaf = null; }
    }

    /* ---- تزامن واجهة المشغّل ---- */
    function syncPlayingUI(playing) {
      card.classList.toggle('is-playing', playing);
      if (playBtn) {
        playBtn.disabled = !audioReady;
        playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
        playBtn.setAttribute('aria-label', playing ? 'إيقاف الأغنية مؤقتًا' : 'تشغيل الأغنية');
      }
      if (playLabel) playLabel.textContent = playing ? 'إيقاف مؤقت' : 'شغّلي الأغنية';
      if (nowEl) {
        if (!audioReady) nowEl.textContent = 'جاهزة للتشغيل';
        else if (playing) nowEl.textContent = 'تشتغل الحين… استمتعي';
        else nowEl.textContent = started ? 'موقفة مؤقتًا' : 'جاهزة للتشغيل';
      }
      setMusicState(playing);
    }

    function onReady() {
      if (audioReady) return;
      audioReady = true;
      if (playBtn) playBtn.disabled = false;
      if (seek) seek.disabled = false;
      if (errEl) errEl.hidden = true;
      updateProgress();
      renderLyrics((audioEl.currentTime || 0) * 1000, true);
      syncPlayingUI(!audioEl.paused);
    }
    audioEl.addEventListener('loadedmetadata', onReady);
    audioEl.addEventListener('durationchange', onReady);
    audioEl.addEventListener('canplay', onReady);
    if (audioEl.readyState >= 1) onReady();

    audioEl.addEventListener('play', function () {
      started = true;
      syncPlayingUI(true);
      startLoop();
    });
    audioEl.addEventListener('pause', function () {
      syncPlayingUI(false);
      stopLoop();
      renderLyrics((audioEl.currentTime || 0) * 1000, false);
      updateProgress();
    });
    audioEl.addEventListener('seeked', function () {
      renderLyrics((audioEl.currentTime || 0) * 1000, false);
      updateProgress();
    });
    audioEl.addEventListener('error', function () {
      card.classList.remove('is-playing');
      if (errEl) errEl.hidden = false;
      if (nowEl) nowEl.textContent = 'الصوت مو متاح';
      if (playBtn) playBtn.disabled = true;
      if (seek) seek.disabled = true;
      stopLoop();
    });

    if (playBtn) {
      playBtn.addEventListener('click', function () {
        if (audioEl.paused) {
          var p = audioEl.play();
          if (p && p.catch) {
            p.catch(function () {
              toast('ما قدرنا نشغّل الأغنية… جرّبي مرة ثانية');
            });
          }
        } else {
          audioEl.pause();
        }
      });
    }

    if (seek) {
      seek.max = String(getDuration());
      seek.addEventListener('input', function () {
        draggingSeek = true;
        var dur = parseFloat(seek.max) || getDuration();
        var val = Math.max(0, Math.min(parseFloat(seek.value) || 0, dur));
        if (timeEl) timeEl.textContent = fmtTime(val);
        paintSeek((val / dur) * 100);
        try { audioEl.currentTime = val; } catch (e) {}
        renderLyrics(val * 1000, false);
      });
      var endDrag = function () {
        if (!draggingSeek) return;
        draggingSeek = false;
        updateProgress();
      };
      seek.addEventListener('change', endDrag);
      seek.addEventListener('pointerup', endDrag);
      seek.addEventListener('touchend', endDrag);
    }

    if (lyricsBtn && lyricsPanel) {
      lyricsBtn.addEventListener('click', function () {
        var expanded = lyricsBtn.getAttribute('aria-expanded') === 'true';
        var next = !expanded;
        lyricsBtn.setAttribute('aria-expanded', next ? 'true' : 'false');
        lyricsPanel.hidden = !next;
        if (next) {
          renderLyrics((audioEl.currentTime || 0) * 1000, true);
          if (activeIdx >= 0) scrollToLine(activeIdx);
        }
      });
    }

    /* الحالة الأولية */
    updateProgress();
    syncPlayingUI(!audioEl.paused);
    if (!audioEl.paused) {
      started = true;
      startLoop();
    }
  })();

})();
