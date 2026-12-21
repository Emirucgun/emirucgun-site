/* ==========================================================================
   oyun.js — small helpers shared by every game in this folder (oyunlar/).

   Every game page loads this file first, then has its own game code at the bottom
   of its .html file. The helpers are:
     Oyun.english          true when the page should be in English
     Oyun.t(tr, en)        pick the Turkish or the English text
     Oyun.best(name, n)    remember the best score (in this browser only)
     Oyun.controls(fn)     arrow keys, WASD, swipes and the on-screen buttons -> fn('up' | 'down' | 'left' | 'right')
     Oyun.sfx(name)        play a retro Web Audio sound effect ('click', 'eat', 'jump', 'hit', 'break', 'shoot', 'explode', 'powerup', 'win', 'lose', 'dice', 'place', 'strike', 'flip', 'error', 'move')
     Oyun.beep(f, d, t, v) play a custom Web Audio tone
     Oyun.bgm(preset)      start a gentle retro chiptune loop ('arcade' | 'adventure' | 'space' | 'dungeon')
     Oyun.bgmPause(flag)   pause or resume background music
     Oyun.bgmStop()        stop background music

   Language: a game opened from the English games page has ?lang=en in its address.
   Otherwise the "lang" cookie (set when you pick a language on the main site) decides.
   Any element with data-en="..." gets that English text; data-aria-en="..." updates aria-label.
   ========================================================================== */

const Oyun = (function () {
  const asked = new URLSearchParams(location.search).get('lang');
  const cookie = /(?:^|;\s*)lang=(tr|en)\b/.exec(document.cookie);
  const english = asked ? asked === 'en' : (cookie ? cookie[1] === 'en' : false);

  function t(turkish, englishText) {
    return english ? englishText : turkish;
  }

  // Switch the page to English: texts, aria-labels, <html lang> and the "back" link.
  if (english) {
    document.documentElement.lang = 'en';
    document.querySelectorAll('[data-en]').forEach((element) => {
      element.textContent = element.dataset.en;
    });
    document.querySelectorAll('[data-aria-en]').forEach((element) => {
      element.setAttribute('aria-label', element.dataset.ariaEn);
    });
    document.querySelectorAll('[data-title-en]').forEach((element) => {
      element.setAttribute('title', element.dataset.titleEn);
    });
    document.querySelectorAll('a[href="/oyunlar"]').forEach((link) => {
      link.href = '/en/games';
    });
    if (document.body.dataset.titleEn) {
      document.title = document.body.dataset.titleEn;
    }
  }

  // The best score is kept in localStorage, so it stays after closing the browser.
  function best(name, score) {
    const key = 'oyun-best-' + name;
    let saved = Number(localStorage.getItem(key)) || 0;
    if (score > saved) {
      saved = score;
      localStorage.setItem(key, String(score));
    }
    return saved;
  }

  // Calls onDirection('up' | 'down' | 'left' | 'right') for keys, swipes and pad buttons.
  function controls(onDirection, swipeArea) {
    const keys = {
      ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      w: 'up', s: 'down', a: 'left', d: 'right',
      W: 'up', S: 'down', A: 'left', D: 'right'
    };
    document.addEventListener('keydown', (event) => {
      const direction = keys[event.key];
      if (direction) {
        event.preventDefault();   // stop the arrow keys from scrolling the page
        onDirection(direction);
      }
    });

    document.querySelectorAll('.pad [data-dir]').forEach((button) => {
      button.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        onDirection(button.dataset.dir);
      });
    });

    // Swipe on the game: the longer side of the finger's movement wins.
    if (swipeArea) {
      let startX = 0;
      let startY = 0;
      swipeArea.addEventListener('touchstart', (event) => {
        startX = event.touches[0].clientX;
        startY = event.touches[0].clientY;
      }, { passive: true });
      swipeArea.addEventListener('touchend', (event) => {
        const dx = event.changedTouches[0].clientX - startX;
        const dy = event.changedTouches[0].clientY - startY;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;   // a tap, not a swipe
        if (Math.abs(dx) > Math.abs(dy)) onDirection(dx > 0 ? 'right' : 'left');
        else onDirection(dy > 0 ? 'down' : 'up');
      });
    }
  }

  // ---------- Retro Web Audio SFX + Chiptune Background Music ----------

  let audioCtx = null;
  let sfxOn = localStorage.getItem('oyun-sfx') !== '0';
  let bgmOn = localStorage.getItem('oyun-bgm') !== '0';
  let bgmPreset = null;
  let bgmTimer = null;
  let bgmStep = 0;
  let bgmPaused = false;
  let sfxBtn = null;
  let bgmBtn = null;

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      try { audioCtx = new Ctx(); } catch { return null; }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function updateAudioButtons() {
    if (sfxBtn) {
      sfxBtn.setAttribute('aria-pressed', String(sfxOn));
      sfxBtn.textContent = sfxOn ? t('Ses', 'SFX') : t('Sessiz', 'Mute');
      sfxBtn.title = sfxOn ? t('Ses efektlerini kapat', 'Mute sound effects') : t('Ses efektlerini aç', 'Enable sound effects');
    }
    if (bgmBtn) {
      bgmBtn.style.display = bgmPreset ? '' : 'none';
      bgmBtn.setAttribute('aria-pressed', String(bgmOn));
      bgmBtn.textContent = bgmOn ? t('♪ Müzik', '♪ Music') : t('♪ Kapalı', '♪ Off');
      bgmBtn.title = bgmOn ? t('Müziği kapat', 'Mute music') : t('Müziği aç', 'Enable music');
    }
  }

  // Inject compact audio toggles into .game-bar automatically.
  const bar = document.querySelector('.game-bar');
  if (bar) {
    const wrap = document.createElement('span');
    wrap.className = 'game-audio';
    sfxBtn = document.createElement('button');
    sfxBtn.type = 'button';
    sfxBtn.addEventListener('click', () => {
      sfxOn = !sfxOn;
      localStorage.setItem('oyun-sfx', sfxOn ? '1' : '0');
      updateAudioButtons();
      sfxBtn.blur();
      if (sfxOn) sfx('click');
    });
    bgmBtn = document.createElement('button');
    bgmBtn.type = 'button';
    bgmBtn.style.display = 'none';
    bgmBtn.addEventListener('click', () => {
      bgmOn = !bgmOn;
      localStorage.setItem('oyun-bgm', bgmOn ? '1' : '0');
      updateAudioButtons();
      bgmBtn.blur();
      if (bgmOn && bgmPreset && !bgmPaused) startBgmLoop();
      else stopBgmLoop();
    });
    wrap.append(sfxBtn, bgmBtn);
    bar.appendChild(wrap);
    updateAudioButtons();
  }

  function tone(freq, dur, type, vol, delay, endFreq) {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(Math.max(40, freq), now);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol || 0.08, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.015);
    } catch {}
  }

  function noise(dur, vol, delay, highpass) {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + (delay || 0);
      const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = highpass ? 'highpass' : 'lowpass';
      filter.frequency.setValueAtTime(highpass || 900, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.01);
    } catch {}
  }

  function beep(freq, dur, type, vol) {
    if (!sfxOn) return;
    tone(freq || 440, dur || 0.08, type || 'square', vol || 0.07, 0);
  }

  function sfx(name) {
    if (!sfxOn) return;
    switch (name) {
      case 'click':
        tone(680, 0.035, 'triangle', 0.06, 0);
        break;
      case 'move':
        tone(260, 0.03, 'triangle', 0.045, 0);
        break;
      case 'place':
      case 'tile':
        tone(320, 0.045, 'triangle', 0.075, 0, 180);
        break;
      case 'eat':
      case 'coin':
        tone(587, 0.06, 'square', 0.06, 0);
        tone(880, 0.09, 'square', 0.06, 0.055);
        break;
      case 'jump':
        tone(240, 0.13, 'square', 0.055, 0, 560);
        break;
      case 'hit':
      case 'bump':
        tone(190, 0.06, 'triangle', 0.08, 0, 95);
        break;
      case 'break':
      case 'pop':
        tone(520, 0.055, 'square', 0.06, 0, 740);
        break;
      case 'shoot':
        tone(900, 0.08, 'sawtooth', 0.045, 0, 260);
        break;
      case 'explode':
      case 'crash':
        noise(0.22, 0.1, 0, 0);
        tone(160, 0.22, 'sawtooth', 0.07, 0, 48);
        break;
      case 'powerup':
        tone(440, 0.06, 'square', 0.055, 0);
        tone(554, 0.06, 'square', 0.055, 0.055);
        tone(659, 0.06, 'square', 0.055, 0.11);
        tone(880, 0.12, 'square', 0.06, 0.165);
        break;
      case 'win':
        tone(523, 0.08, 'square', 0.06, 0);
        tone(659, 0.08, 'square', 0.06, 0.08);
        tone(784, 0.08, 'square', 0.06, 0.16);
        tone(1046, 0.22, 'square', 0.065, 0.24);
        break;
      case 'lose':
      case 'over':
        tone(392, 0.11, 'sawtooth', 0.06, 0);
        tone(330, 0.11, 'sawtooth', 0.06, 0.11);
        tone(262, 0.14, 'sawtooth', 0.06, 0.22);
        tone(196, 0.28, 'sawtooth', 0.06, 0.36);
        break;
      case 'dice':
        noise(0.03, 0.05, 0, 1400);
        noise(0.03, 0.05, 0.045, 1600);
        noise(0.035, 0.055, 0.09, 1200);
        break;
      case 'strike':
        noise(0.14, 0.08, 0, 600);
        tone(523, 0.08, 'triangle', 0.07, 0.05);
        tone(659, 0.08, 'triangle', 0.07, 0.12);
        tone(784, 0.18, 'triangle', 0.075, 0.19);
        break;
      case 'flip':
        tone(330, 0.07, 'triangle', 0.06, 0, 660);
        break;
      case 'error':
        tone(170, 0.1, 'sawtooth', 0.055, 0, 130);
        break;
      default:
        tone(440, 0.06, 'triangle', 0.05, 0);
    }
  }

  // Gentle procedural chiptune tracks (MIDI note numbers; 0 = rest).
  const TRACKS = {
    arcade: {
      ms: 170,
      leadType: 'triangle',
      bassType: 'sine',
      lead: [72, 0, 76, 79, 76, 0, 72, 0, 74, 0, 77, 81, 79, 0, 76, 0,
             72, 0, 76, 79, 84, 0, 81, 79, 76, 74, 72, 74, 76, 0, 0, 0],
      bass: [48, 0, 48, 0, 55, 0, 55, 0, 50, 0, 50, 0, 55, 0, 55, 0,
             48, 0, 48, 0, 53, 0, 53, 0, 55, 0, 55, 0, 48, 0, 48, 0]
    },
    adventure: {
      ms: 165,
      leadType: 'triangle',
      bassType: 'triangle',
      lead: [69, 72, 76, 0, 79, 76, 72, 0, 74, 76, 79, 81, 79, 0, 76, 0,
             69, 72, 76, 0, 81, 79, 76, 74, 72, 74, 76, 72, 69, 0, 0, 0],
      bass: [45, 0, 52, 0, 48, 0, 55, 0, 50, 0, 57, 0, 52, 0, 55, 0,
             45, 0, 52, 0, 53, 0, 57, 0, 52, 0, 55, 0, 45, 0, 45, 0]
    },
    space: {
      ms: 155,
      leadType: 'square',
      bassType: 'sawtooth',
      lead: [64, 0, 67, 0, 71, 0, 67, 64, 62, 0, 66, 0, 69, 0, 66, 0,
             64, 0, 67, 71, 76, 0, 74, 71, 69, 67, 66, 67, 64, 0, 0, 0],
      bass: [40, 40, 47, 40, 40, 40, 47, 40, 38, 38, 45, 38, 43, 43, 45, 43,
             40, 40, 47, 40, 45, 45, 52, 45, 47, 47, 45, 43, 40, 0, 40, 0]
    },
    dungeon: {
      ms: 260,
      leadType: 'sine',
      bassType: 'triangle',
      lead: [62, 0, 0, 65, 64, 0, 61, 0, 62, 0, 0, 69, 67, 0, 65, 0,
             64, 0, 62, 0, 61, 0, 0, 57, 62, 0, 0, 0, 0, 0, 0, 0],
      bass: [38, 0, 0, 0, 41, 0, 0, 0, 38, 0, 0, 0, 45, 0, 0, 0,
             43, 0, 0, 0, 40, 0, 0, 0, 38, 0, 0, 0, 38, 0, 0, 0]
    }
  };

  function midiHz(note) {
    return 440 * Math.pow(2, (note - 69) / 12);
  }

  function stopBgmLoop() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  function startBgmLoop() {
    stopBgmLoop();
    if (!bgmOn || !bgmPreset || bgmPaused || document.hidden) return;
    const track = TRACKS[bgmPreset];
    if (!track) return;
    const ctx = ensureAudio();
    if (!ctx || ctx.state !== 'running') return;
    bgmTimer = setInterval(() => {
      if (!bgmOn || bgmPaused || document.hidden || !audioCtx || audioCtx.state !== 'running') return;
      const i = bgmStep % track.lead.length;
      const l = track.lead[i];
      const b = track.bass[i];
      const dur = (track.ms / 1000) * 0.85;
      if (l) tone(midiHz(l), dur, track.leadType, track.leadType === 'square' ? 0.018 : 0.028, 0);
      if (b) tone(midiHz(b), dur, track.bassType, track.bassType === 'sawtooth' ? 0.016 : 0.026, 0);
      bgmStep++;
    }, track.ms);
  }

  function bgm(preset) {
    bgmPreset = TRACKS[preset] ? preset : 'arcade';
    bgmPaused = false;
    bgmStep = 0;
    updateAudioButtons();
    startBgmLoop();
  }

  function bgmPause(flag) {
    bgmPaused = !!flag;
    if (bgmPaused) stopBgmLoop();
    else startBgmLoop();
  }

  function bgmStop() {
    bgmPreset = null;
    bgmPaused = false;
    stopBgmLoop();
    updateAudioButtons();
  }

  // Unlock AudioContext on first user interaction and start BGM if requested.
  function unlock() {
    const ctx = ensureAudio();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().then(() => {
        if (bgmOn && bgmPreset && !bgmPaused) startBgmLoop();
      }).catch(() => {});
    } else if (bgmOn && bgmPreset && !bgmPaused && !bgmTimer) {
      startBgmLoop();
    }
  }

  document.addEventListener('pointerdown', unlock, { passive: true });
  document.addEventListener('keydown', unlock, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopBgmLoop();
    else if (bgmOn && bgmPreset && !bgmPaused) startBgmLoop();
  });

  return { english, t, best, controls, sfx, beep, bgm, bgmPause, bgmStop };
})();
