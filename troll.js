/* Emir Uçgun — troll mode.
   Loaded only when someone asks for it (the header button, the Konami code, or a link ending in #troll);
   main.js loads this file and calls window.trollMode.start(). Nothing here runs on a normal visit.
   Every joke is an existing internet meme, used as text: no meme images.
   "Back to normal" is always on screen; the mode lasts for the tab (sessionStorage), not for the next visit. */
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const tr = root.lang.startsWith('tr');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const RICKROLL = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
  const T = tr
    ? { installing: 'troll.exe kuruluyor…', ok: 'Tamam', exit: 'Normal moda dön', visitor: 'Ziyaretçi no', respects: 'Saygı gösterildi', ram: 'Download more RAM', roll: 'Do a barrel roll' }
    : { installing: 'Installing troll.exe…', ok: 'OK', exit: 'Back to normal', visitor: 'You are visitor no.', respects: 'Respects paid', ram: 'Download more RAM', roll: 'Do a barrel roll' };

  // one meme per section, as a sticker on its heading
  const STICKERS = {
    start: 'Hello there.',
    about: "I have no idea what I'm doing.",
    experience: 'Stonks 📈',
    'white-noise': 'This is fine. 🔥',
    'harmonica-tuner': 'Hello darkness, my old friend',
    ghosted: 'Left on read.',
    subsafe: 'Not stonks 📉',
    toolkit: 'Works on my machine ✔',
    writing: 'TL;DR',
    contact: "Sir, this is a Wendy's.",
  };
  const ERRORS = [
    'Keyboard not found. Press F1 to continue.',
    'Task failed successfully.',
    'Error: Success',
    "It's not a bug, it's a feature.",
  ];

  const CSS = `
@font-face{font-family:'Comic Neue';font-weight:400;font-display:swap;src:url(/fonts/ComicNeue-400.woff2) format('woff2')}
@font-face{font-family:'Comic Neue';font-weight:700;font-display:swap;src:url(/fonts/ComicNeue-700.woff2) format('woff2')}
.troll body,.troll .btn,.troll button,.troll input{font-family:'Comic Sans MS','Comic Neue','Chalkboard SE',cursive}
.troll .brand{background:linear-gradient(90deg,#ff004c,#ff9a00,#d0de21,#4fdc4a,#3fdad8,#2fc9e2,#1c7fee,#5f15f2,#ba0cf8,#ff004c);background-size:400% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:t-rgb 3s linear infinite}
.troll .brand::after{content:'RGB ON';margin-left:8px;font:700 10px/1 monospace;color:#0f0;-webkit-text-fill-color:#0f0;border:1px solid #0f0;padding:2px 4px;border-radius:3px;vertical-align:2px}
@keyframes t-rgb{to{background-position:400% 0}}
.t-marquee{position:sticky;top:56px;z-index:29;overflow:hidden;white-space:nowrap;background:#000080;color:#ffff00;font:700 14px/28px 'Comic Sans MS','Comic Neue',cursive;border-bottom:2px ridge #c0c0c0}
.t-marquee span{display:inline-block;padding-left:100%;animation:t-scroll 22s linear infinite}
@keyframes t-scroll{to{transform:translateX(-100%)}}
.t-counter{display:inline-flex;gap:2px;margin-left:10px;vertical-align:middle}
.t-counter i{font:700 13px/1 monospace;font-style:normal;background:#000;color:#0f0;padding:3px 3px;border:1px solid #444}
.t-sticker{position:relative;display:inline-block;margin:0 0 10px;padding:6px 12px;background:#ffe600;color:#111;font:700 15px 'Comic Sans MS','Comic Neue',cursive;border-radius:4px;box-shadow:3px 3px 0 #111;transform:rotate(-2.5deg)}
.t-sticker.alt{transform:rotate(2deg);background:#7cf7ff}
.t-tbc{position:fixed;left:16px;bottom:16px;z-index:80;font:900 28px/1 'Comic Sans MS','Comic Neue',cursive;color:#fff;background:#3b2a1a;padding:10px 18px 10px 40px;clip-path:polygon(22px 0,100% 0,100% 100%,22px 100%,0 50%);text-shadow:2px 2px 0 #000;opacity:0;transform:translateX(-30px);transition:opacity .4s,transform .4s;pointer-events:none}
.t-tbc.show{opacity:1;transform:none}
.troll.t-sepia body{filter:sepia(.85) contrast(1.05)}
.t-exit{position:fixed;right:16px;bottom:16px;z-index:90;font:600 14px -apple-system,BlinkMacSystemFont,'Inter',system-ui,sans-serif!important;background:#111;color:#fff;border:0;border-radius:999px;padding:11px 16px;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.35)}
.t-fun{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}
.t-fun button{font:700 15px 'Comic Sans MS','Comic Neue',cursive;padding:10px 14px;border:3px outset #c0c0c0;background:#c0c0c0;color:#000;cursor:pointer}
.t-fun button:active{border-style:inset}
.t-dodge{position:relative;transition:transform .18s}
.t-win{position:fixed;z-index:95;left:50%;top:40%;width:min(360px,calc(100vw - 24px));transform:translate(-50%,-50%);background:#c0c0c0;color:#000;border:2px outset #fff;box-shadow:2px 2px 0 #000,6px 6px 0 rgba(0,0,0,.25);font:14px 'MS Sans Serif',Tahoma,'Segoe UI',sans-serif}
.t-win h4{margin:0;padding:4px 6px;background:linear-gradient(90deg,#000080,#1084d0);color:#fff;font:700 13px Tahoma,'Segoe UI',sans-serif;display:flex;justify-content:space-between;align-items:center}
.t-win h4 button{width:18px;height:16px;padding:0;font:700 11px/1 Tahoma,sans-serif;border:2px outset #fff;background:#c0c0c0;cursor:pointer}
.t-win .body{display:flex;gap:12px;align-items:center;padding:16px 14px 8px}
.t-win .ico{flex:none;width:32px;height:32px;border-radius:50%;background:#d00;color:#fff;display:grid;place-items:center;font:700 20px/1 Tahoma,sans-serif}
.t-win .ico.info{background:#0050d0}
.t-win .act{display:flex;justify-content:center;gap:8px;padding:6px 0 12px}
.t-win .act button{min-width:76px;padding:4px 10px;border:2px outset #fff;background:#c0c0c0;font:13px Tahoma,'Segoe UI',sans-serif;cursor:pointer}
.t-win .act button:active{border-style:inset}
.t-bar{height:18px;margin:4px 14px 6px;border:2px inset #fff;background:#fff;padding:2px;display:flex;gap:2px;overflow:hidden}
.t-bar i{width:9px;flex:none;background:#000080}
.t-pct{text-align:center;font:13px Tahoma,sans-serif;margin:0 0 8px}
.t-shade{position:fixed;inset:0;z-index:94;background:rgba(0,0,0,.35)}
.t-f{position:fixed;left:50%;top:45%;z-index:96;transform:translate(-50%,-50%) scale(.6);font:900 160px/1 'Comic Sans MS','Comic Neue',cursive;color:#fff;text-shadow:4px 4px 0 #000;opacity:0;pointer-events:none;transition:opacity .2s,transform .3s}
.t-f.show{opacity:1;transform:translate(-50%,-50%) scale(1)}
.t-rolling main{animation:t-roll 1.4s cubic-bezier(.45,.05,.55,.95)}
@keyframes t-roll{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.t-marquee span{animation:none;padding-left:16px}.troll .brand{animation:none}.t-dodge{transition:none}}
`;

  let on = false, timers = [], cleanups = [], respects = 0;
  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  /* ---------- a Windows 95 dialog ---------- */
  function dialog({ title, text, icon = 'x', buttons = [T.ok], onClose, body }) {
    const shade = el('div', 't-shade');
    const win = el('div', 't-win');
    win.setAttribute('role', 'alertdialog');
    win.setAttribute('aria-modal', 'true');
    win.setAttribute('aria-label', title);
    win.innerHTML = `<h4><span>${title}</span><button type="button" aria-label="Close">×</button></h4>`;
    if (body) win.appendChild(body);
    else win.appendChild(el('div', 'body', `<span class="ico ${icon === 'i' ? 'info' : ''}" aria-hidden="true">${icon === 'i' ? 'i' : '×'}</span><p style="margin:0">${text}</p>`));
    const act = el('div', 'act');
    buttons.forEach((b) => { const x = el('button', '', b); x.type = 'button'; act.appendChild(x); });
    if (buttons.length) win.appendChild(act);
    const close = () => { shade.remove(); win.remove(); onClose?.(); };
    $$('button', win).forEach((b) => b.addEventListener('click', close));
    document.body.append(shade, win);
    (act.querySelector('button') || win.querySelector('h4 button')).focus();
    return { win, close, act };
  }

  /* ---------- the install that gets stuck at 99% ---------- */
  function install(done) {
    const body = el('div', '', `<div class="body"><span class="ico info" aria-hidden="true">i</span><p style="margin:0">${T.installing}</p></div><div class="t-bar"></div><p class="t-pct">0%</p>`);
    const d = dialog({ title: 'troll.exe', body, buttons: [] });
    const bar = $('.t-bar', d.win), pct = $('.t-pct', d.win);
    let p = 0;
    const step = () => {
      p = Math.min(99, p + 4 + Math.random() * 11);
      pct.textContent = `${Math.floor(p)}%`;
      while (bar.children.length < Math.floor(p / 100 * 30)) bar.appendChild(document.createElement('i'));
      if (p < 99) later(step, 90);
      else later(() => { d.close(); dialog({ title: 'troll.exe', text: 'Task failed successfully.', onClose: done }); }, 1800);   // stuck at 99%
    };
    later(step, 200);
  }

  /* ---------- the effects ---------- */
  function decorate() {
    // a Geocities banner and a visitor counter
    const bar = $('.bar');
    const marquee = el('div', 't-marquee');
    const n = String(Math.floor(Math.random() * 900000) + 1337).padStart(6, '0');
    marquee.innerHTML = `<span>★ WELCOME TO MY HOMEPAGE ★ BEST VIEWED IN NETSCAPE NAVIGATOR 4.0 AT 800×600 ★ UNDER CONSTRUCTION 🚧 ★ ${T.visitor} <span class="t-counter">${[...n].map((d) => `<i>${d}</i>`).join('')}</span> ★ SIGN MY GUESTBOOK ★</span>`;
    marquee.setAttribute('aria-hidden', 'true');
    bar.after(marquee);
    cleanups.push(() => marquee.remove());

    // stickers
    let k = 0;
    for (const [id, meme] of Object.entries(STICKERS)) {
      const sec = document.getElementById(id);
      const h = sec && sec.querySelector('h1,h2,h3');
      if (!h) continue;
      const s = el('p', `t-sticker${k++ % 2 ? ' alt' : ''}`, meme);
      h.before(s);
      cleanups.push(() => s.remove());
    }

    // the CV button that runs away (three times, then it gives up)
    const cv = $('.hero a[href$=".pdf"]');
    if (cv) {
      let runs = 0;
      cv.classList.add('t-dodge');
      const dodge = (e) => {
        if (runs >= 3) return;
        runs++;
        if (e.type === 'click') e.preventDefault();
        const dx = (Math.random() < .5 ? -1 : 1) * (60 + Math.random() * 90);
        const dy = (Math.random() < .5 ? -1 : 1) * (20 + Math.random() * 40);
        cv.style.transform = `translate(${dx}px, ${dy}px)`;
      };
      const settle = () => { if (runs >= 3) cv.style.transform = ''; };
      cv.addEventListener('pointerenter', dodge);
      cv.addEventListener('click', dodge);
      cv.addEventListener('pointerleave', settle);
      cleanups.push(() => { cv.removeEventListener('pointerenter', dodge); cv.removeEventListener('click', dodge); cv.removeEventListener('pointerleave', settle); cv.style.transform = ''; cv.classList.remove('t-dodge'); });
    }

    // download more RAM, and a barrel roll
    const kit = document.getElementById('toolkit');
    if (kit) {
      const fun = el('div', 't-fun');
      const ram = el('button', '', `💾 ${T.ram}`); ram.type = 'button';
      ram.addEventListener('click', () => window.open(RICKROLL, '_blank', 'noopener'));
      const roll = el('button', '', `🛩️ ${T.roll}`); roll.type = 'button';
      roll.addEventListener('click', () => {
        if (reduced) return;
        root.classList.remove('t-rolling'); void root.offsetWidth; root.classList.add('t-rolling');
        later(() => root.classList.remove('t-rolling'), 1500);
      });
      fun.append(ram, roll);
      kit.appendChild(fun);
      cleanups.push(() => fun.remove());
    }

    // Press F to pay respects
    const f = el('div', 't-f', 'F');
    f.setAttribute('aria-hidden', 'true');
    document.body.appendChild(f);
    const contactH = $('#contact h2');
    const hint = el('p', 'note', `Press F to pay respects · ${T.respects}: <b>0</b>`);
    contactH?.after(hint);
    const onKey = (e) => {
      if (e.key !== 'f' && e.key !== 'F') return;
      if (e.target.closest('input,textarea,[contenteditable]') || e.metaKey || e.ctrlKey) return;
      respects++;
      $('b', hint).textContent = respects;
      f.classList.add('show');
      later(() => f.classList.remove('show'), 500);
    };
    addEventListener('keydown', onKey);
    cleanups.push(() => { removeEventListener('keydown', onKey); f.remove(); hint.remove(); });

    // To be continued, at the end of the page
    const contact = document.getElementById('contact');
    if (contact && 'IntersectionObserver' in window) {
      const tbc = el('div', 't-tbc', 'To Be Continued');
      tbc.setAttribute('aria-hidden', 'true');
      document.body.appendChild(tbc);
      let shown = false;
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting || shown) return;
        shown = true;
        tbc.classList.add('show');
        if (!reduced) root.classList.add('t-sepia');
        later(() => { tbc.classList.remove('show'); root.classList.remove('t-sepia'); }, 3200);
      }, { threshold: .6 });
      io.observe(contact);
      cleanups.push(() => { io.disconnect(); tbc.remove(); root.classList.remove('t-sepia'); });
    }

    // now and then, an error
    let shownErrors = 0;
    const nextError = () => later(() => {
      if (!on || document.hidden || $('.t-win')) return nextError();
      dialog({ title: 'Error', text: ERRORS[shownErrors % ERRORS.length] });
      if (++shownErrors < 4) nextError();
    }, 30000 + Math.random() * 15000);
    nextError();

    // the way out
    const exit = el('button', 't-exit', `✕ ${T.exit}`);
    exit.type = 'button';
    exit.addEventListener('click', stop);
    document.body.appendChild(exit);
    cleanups.push(() => exit.remove());
  }

  function start({ skipIntro = false } = {}) {
    if (on) return;
    on = true;
    try { sessionStorage.setItem('troll', '1'); } catch {}
    if (!$('#troll-css')) { const s = el('style'); s.id = 'troll-css'; s.textContent = CSS; document.head.appendChild(s); }
    const go = () => { root.classList.add('troll'); decorate(); };
    if (skipIntro) go(); else install(go);
    document.dispatchEvent(new CustomEvent('trollmode', { detail: true }));
  }

  function stop() {
    on = false;
    try { sessionStorage.removeItem('troll'); } catch {}
    timers.forEach(clearTimeout); timers = [];
    cleanups.forEach((f) => f()); cleanups = [];
    $$('.t-win,.t-shade').forEach((x) => x.remove());
    root.classList.remove('troll', 't-rolling', 't-sepia');
    if (location.hash === '#troll') history.replaceState(null, '', location.pathname + location.search);
    document.dispatchEvent(new CustomEvent('trollmode', { detail: false }));
  }

  window.trollMode = { start, stop, get on() { return on; } };
})();
