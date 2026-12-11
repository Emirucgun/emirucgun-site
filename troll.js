/* Emir Uçgun — troll mode, the cheat code on top of the retro look.
   Loaded only when someone asks for it ("Cheat code" in the Start menu, the Konami code, or a link ending in #troll);
   main.js loads this file and calls window.trollMode.start(). Nothing here runs on a normal visit.
   Every joke is an existing internet meme, used as text: no meme images.
   "Back to normal" is always on screen; the mode lasts for the tab (sessionStorage), not for the next visit. */
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const tr = root.lang.startsWith('tr');
  const T = tr
    ? { installing: 'troll.exe kuruluyor…', ok: 'Tamam', exit: 'Hile kodunu kapat' }
    : { installing: 'Installing troll.exe…', ok: 'OK', exit: 'Turn off the cheat code' };

  const ERRORS = [
    'Keyboard not found. Press F1 to continue.',
    'Task failed successfully.',
    'Error: Success',
    "It's not a bug, it's a feature.",
  ];

  const CSS = `
@font-face{font-family:'Comic Neue';font-weight:400;font-display:swap;src:url(/fonts/ComicNeue-400.woff2) format('woff2')}
@font-face{font-family:'Comic Neue';font-weight:700;font-display:swap;src:url(/fonts/ComicNeue-700.woff2) format('woff2')}
.troll body,.troll .btn,.troll button,.troll input,.troll h1,.troll h2,.troll h3,.troll .wb{font-family:'Comic Sans MS','Comic Neue','Chalkboard SE',cursive!important}
.t-exit{position:fixed;right:16px;bottom:50px;z-index:90;font:600 14px -apple-system,BlinkMacSystemFont,'Inter',system-ui,sans-serif!important;background:#111;color:#fff;border:0;border-radius:999px;padding:11px 16px;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.35)}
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
@media (prefers-reduced-motion:reduce){.t-dodge{transition:none}}
`;

  let on = false, timers = [], cleanups = [];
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

  /* ---------- the effects ----------
     The retro look (retro.css, retro.js) already has the marquee, the stickers, RGB, Download more RAM,
     the barrel roll, Press F and To Be Continued. Troll mode adds the part that gets in the way:
     Comic Sans everywhere, a CV button that runs away, and error dialogs now and then. */
  function decorate() {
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
    root.classList.remove('troll');
    if (location.hash === '#troll') history.replaceState(null, '', location.pathname + location.search);
    document.dispatchEvent(new CustomEvent('trollmode', { detail: false }));
  }

  window.trollMode = { start, stop, get on() { return on; } };
})();
