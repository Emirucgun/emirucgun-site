/* Emir Uçgun — the look switch, and the toys of the retro look (the default).
   Everything here is an extra: without JavaScript the windows are still windows, the links still links,
   and the Start menu's sections are also on the desktop and in the plain header.
   Nothing blocks the content; prefers-reduced-motion turns off the moving toys. No dependencies. */
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const tr = root.lang.startsWith('tr');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const retro = () => !root.classList.contains('plain');
  const session = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch { return null; } };
  const toast = (msg) => {
    const t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => t.classList.remove('show'), 2000);
  };

  /* ---------- the look: retro (default) or plain; remembered ---------- */
  function setLook(look) {
    const plain = look === 'plain';
    root.classList.toggle('plain', plain);
    $('#lookPlain').media = plain ? 'all' : 'not all';
    $('#lookRetro').media = plain ? 'not all' : 'all';
    try { localStorage.setItem('look', look); } catch {}
    closeMenu();
    if (plain) root.classList.remove('rgbmax');
  }
  $$('[data-look]').forEach((b) => b.addEventListener('click', () => setLook(b.dataset.look)));

  /* ---------- Start menu ---------- */
  const startBtn = $('#startBtn'), menu = $('#startMenu');
  function closeMenu() { if (menu && !menu.hidden) { menu.hidden = true; startBtn.setAttribute('aria-expanded', 'false'); } }
  startBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    menu.hidden = !menu.hidden;
    startBtn.setAttribute('aria-expanded', String(!menu.hidden));
    if (!menu.hidden) $('a,button', menu)?.focus();
  });
  menu?.addEventListener('click', (e) => { if (e.target.closest('a,button')) closeMenu(); });
  document.addEventListener('click', (e) => { if (menu && !menu.hidden && !menu.contains(e.target)) closeMenu(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (menu && !menu.hidden) { closeMenu(); startBtn.focus(); } $$('.win.max').forEach((w) => w.classList.remove('max')); } });

  /* ---------- window buttons: _ and × minimise, □ fills the screen (wide screens); the title bar brings it back ---------- */
  $$('.titlebar').forEach((bar) => bar.addEventListener('click', (e) => {
    const win = bar.closest('.win');
    const act = e.target.closest('[data-win]')?.dataset.win;
    const wide = matchMedia('(min-width: 700px)').matches;      // on phones the windows are already full width
    if (act === 'min' || act === 'close') { win.classList.add('min'); win.classList.remove('max'); }
    else if (act === 'max') { win.classList.remove('min'); if (wide) win.classList.toggle('max'); }
    else win.classList.remove('min', 'max');                    // the title bar brings a window back to normal
  }));

  /* ---------- RGB ON → RGB MAX ---------- */
  const rgb = $('#rgbBtn');
  rgb?.addEventListener('click', () => {
    const on = root.classList.toggle('rgbmax');
    rgb.textContent = on ? 'RGB MAX' : 'RGB ON';
    rgb.setAttribute('aria-pressed', String(on));
    if (on && reduced) toast('RGB MAX');
  });

  /* ---------- visitor counter (this browser's visits, from a classic starting number) ---------- */
  const hits = $('#hits');
  if (hits) {
    let n = 1336;
    try { n = +(localStorage.getItem('hits') || 1336) + (session('counted') ? 0 : 1); localStorage.setItem('hits', n); session('counted', '1'); } catch {}
    hits.textContent = String(n).padStart(6, '0');
  }

  /* ---------- the taskbar shows the window you are reading; the webring moves between them ---------- */
  const wins = $$('main > .win');
  let current = 0;
  const task = $('#task');
  if ('IntersectionObserver' in window && wins.length) {
    const seen = new Map();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => seen.set(en.target, en.intersectionRatio));
      let best = null;
      for (const [w, r] of seen) if (r > 0 && (!best || r > seen.get(best))) best = w;
      if (!best) return;
      current = wins.indexOf(best);
      if (task) task.textContent = $('.titlebar span', best)?.textContent || '';
    }, { threshold: [0, .25, .5, .75] });
    wins.forEach((w) => io.observe(w));
  }
  $$('[data-ring]').forEach((b) => b.addEventListener('click', () => {
    let i = current;
    if (b.dataset.ring === 'next') i = (current + 1) % wins.length;
    else if (b.dataset.ring === 'prev') i = (current - 1 + wins.length) % wins.length;
    else { do { i = Math.floor(Math.random() * wins.length); } while (wins.length > 1 && i === current); }
    wins[i].classList.remove('min');
    wins[i].scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }));

  /* ---------- last updated ---------- */
  const updated = $('#updated');
  if (updated && updated.dataset.date) {
    updated.textContent = new Date(updated.dataset.date).toLocaleDateString(tr ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  /* ---------- Do a barrel roll ---------- */
  $('#rollBtn')?.addEventListener('click', () => {
    if (reduced) { toast('Do a barrel roll'); return; }
    root.classList.remove('rolling'); void root.offsetWidth; root.classList.add('rolling');
    setTimeout(() => root.classList.remove('rolling'), 1500);
  });

  /* ---------- Press F to pay respects ---------- */
  let respects = 0;
  const bigF = document.createElement('div');
  bigF.className = 'bigf r-only'; bigF.textContent = 'F'; bigF.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bigF);
  addEventListener('keydown', (e) => {
    if (!retro() || (e.key !== 'f' && e.key !== 'F') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest('input,textarea,select,[contenteditable]')) return;
    respects++;
    const r = $('#respects'); if (r) r.textContent = respects;
    bigF.classList.add('show');
    clearTimeout(bigF.t);
    bigF.t = setTimeout(() => bigF.classList.remove('show'), 450);
  });

  /* ---------- To Be Continued, when you reach the end ---------- */
  const contact = $('#contact');
  if (contact && 'IntersectionObserver' in window) {
    const tbc = document.createElement('div');
    tbc.className = 'tbc r-only'; tbc.textContent = 'To Be Continued'; tbc.setAttribute('aria-hidden', 'true');
    document.body.appendChild(tbc);
    let done = false;
    new IntersectionObserver(([en], io) => {
      if (!en.isIntersecting || done || !retro()) return;
      done = true; io.disconnect();
      tbc.classList.add('show');
      if (!reduced) root.classList.add('sepia');
      setTimeout(() => { tbc.classList.remove('show'); root.classList.remove('sepia'); }, 3000);
    }, { threshold: .55 }).observe(contact);
  }

  /* ---------- the DVD logo; it will hit the corner eventually ---------- */
  const dvd = $('#dvd'), box = dvd?.parentElement;
  if (dvd && !reduced) {
    const colors = ['#f0f', '#0ff', '#ff0', '#0f0', '#f60', '#69f', '#fff'];
    let x = 10, y = 10, vx = 1.1, vy = .8, ci = 0, visible = false, corners = 0;
    if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(box);
    (function step() {
      if (visible && retro()) {
        const W = box.clientWidth - dvd.offsetWidth, H = box.clientHeight - dvd.offsetHeight;
        x += vx; y += vy;
        let hx = false, hy = false;
        if (x <= 0 || x >= W) { vx = -vx; x = Math.max(0, Math.min(W, x)); hx = true; }
        if (y <= 0 || y >= H) { vy = -vy; y = Math.max(0, Math.min(H, y)); hy = true; }
        if (hx || hy) dvd.style.color = colors[ci = (ci + 1) % colors.length];
        if (hx && hy) { corners++; $('#corners').textContent = corners; toast('IT HIT THE CORNER!'); }
        dvd.style.transform = `translate(${x}px, ${y}px)`;
      }
      requestAnimationFrame(step);
    })();
  }

  /* ---------- sparkles behind the mouse ---------- */
  if (finePointer && !reduced) {
    let last = 0;
    const stars = ['✨', '⭐', '✦', '★'];
    addEventListener('pointermove', (e) => {
      if (!retro() || e.pointerType !== 'mouse') return;
      const now = performance.now();
      if (now - last < 45) return;
      last = now;
      const s = document.createElement('span');
      s.className = 'spark r-only';
      s.textContent = stars[Math.floor(Math.random() * stars.length)];
      s.style.left = `${e.clientX + 6}px`;
      s.style.top = `${e.clientY + 6}px`;
      s.style.setProperty('--dx', `${(Math.random() - .5) * 30}px`);
      s.style.setProperty('--dy', `${10 + Math.random() * 24}px`);
      s.setAttribute('aria-hidden', 'true');
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 820);
    }, { passive: true });
  }

  /* ---------- Clippy, once per visit ---------- */
  if (!session('clippy')) {
    setTimeout(() => {
      if (!retro() || session('clippy')) return;
      session('clippy', '1');
      const c = document.createElement('aside');
      c.className = 'clippy r-only';
      c.setAttribute('role', 'complementary');
      c.setAttribute('aria-label', 'Clippy');
      c.innerHTML = `<div class="bubble"><p>It looks like you're trying to hire an iOS developer. Would you like help?</p><div>
        <a href="/Emir-Ucgun-CV.pdf">📄 ${tr ? "CV'yi aç" : 'Open the CV'}</a>
        <a href="mailto:emirucgun@gmail.com">✉️ ${tr ? 'E-posta' : 'Email'}</a>
        <button type="button">Don't show me this tip again</button></div></div><span class="paperclip" aria-hidden="true">📎</span>`;
      $('button', c).addEventListener('click', () => c.remove());
      document.body.appendChild(c);
    }, 15000);
  }
})();
