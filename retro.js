/* Emir Uçgun — the look switch, and the toys of the homepage look (the default):
   snow and a dove on the welcome page, a clock in a form box, the visitor counter, RGB ON,
   and the clock that follows the mouse. Everything here is an extra: without JavaScript the
   pages, the menu and the links all work. prefers-reduced-motion turns the moving toys off. */
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const tr = root.lang.startsWith('tr');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const homepage = () => !root.classList.contains('plain');
  const session = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch { return null; } };

  /* ---------- the look: homepage (default) or plain; remembered ---------- */
  function setLook(look) {
    const plain = look === 'plain';
    root.classList.toggle('plain', plain);
    $('#lookPlain').media = plain ? 'all' : 'not all';
    $('#lookRetro').media = plain ? 'not all' : 'all';
    try { localStorage.setItem('look', look); } catch {}
    if (plain) root.classList.remove('rgbmax');
    $('#start')?.scrollIntoView();
  }
  $$('[data-look]').forEach((b) => b.addEventListener('click', () => setLook(b.dataset.look)));

  /* ---------- RGB ON → RGB MAX ---------- */
  const rgb = $('#rgbBtn');
  rgb?.addEventListener('click', () => {
    const on = root.classList.toggle('rgbmax');
    rgb.textContent = on ? 'RGB MAX' : 'RGB ON';
    rgb.setAttribute('aria-pressed', String(on));
  });

  /* ---------- the visitor counter (this browser's visits, from a classic starting number) ---------- */
  const hits = $('#hits');
  if (hits) {
    let n = 1337;
    try { n = +(localStorage.getItem('hits') || 1336) + (session('counted') ? 0 : 1); localStorage.setItem('hits', n); session('counted', '1'); } catch {}
    hits.textContent = String(n).padStart(6, '0');
  }

  /* ---------- last updated ---------- */
  const updated = $('#updated');
  if (updated?.dataset.date) {
    updated.textContent = new Date(updated.dataset.date).toLocaleDateString(tr ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  /* ---------- the clock in a form box (Torino time, with seconds) ---------- */
  const face = $('#clockface');
  if (face) {
    const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Rome', hour: 'numeric', minute: '2-digit', second: '2-digit' });
    const tick = () => { face.value = fmt.format(new Date()).replace(' ', ''); };
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- snow on the welcome page ---------- */
  const splash = $('.splash');
  if (splash && !reduced) {
    let visible = true;
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(splash);
    setInterval(() => {
      if (!visible || !homepage() || document.hidden || splash.querySelectorAll('.snowflake').length > 28) return;
      const f = document.createElement('span');
      f.className = 'snowflake';
      f.textContent = Math.random() < .5 ? '❄' : '❅';
      f.style.left = `${Math.random() * 100}%`;
      f.style.fontSize = `${10 + Math.random() * 14}px`;
      f.style.setProperty('--drift', `${(Math.random() - .5) * 120}px`);
      f.style.animationDuration = `${6 + Math.random() * 6}s`;
      f.setAttribute('aria-hidden', 'true');
      f.addEventListener('animationend', () => f.remove());
      splash.appendChild(f);
    }, 280);
  }

  /* ---------- the clock that follows the mouse ----------
     The date runs round the outside, the numbers 1–12 make the face, and the hands are dots;
     each piece trails a little behind the one before, so the clock flows after the pointer. */
  if (finePointer && !reduced) {
    const box = document.createElement('div');
    box.className = 'mouseclock r-only';
    box.setAttribute('aria-hidden', 'true');
    document.body.appendChild(box);
    const days = tr ? ['PAZAR', 'PAZARTESİ', 'SALI', 'ÇARŞAMBA', 'PERŞEMBE', 'CUMA', 'CUMARTESİ'] : ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
    const months = tr ? ['OCAK', 'ŞUBAT', 'MART', 'NİSAN', 'MAYIS', 'HAZİRAN', 'TEMMUZ', 'AĞUSTOS', 'EYLÜL', 'EKİM', 'KASIM', 'ARALIK'] : ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
    const now0 = new Date();
    const dateText = ` ${days[now0.getDay()]} ${now0.getDate()} ${months[now0.getMonth()]} ${now0.getFullYear()}`.split('');
    const make = (cls, text) => { const s = document.createElement('span'); s.className = cls; s.textContent = text; box.appendChild(s); return { el: s, x: 0, y: 0 }; };
    const date = dateText.map((c) => make('d', c));
    const numbers = Array.from({ length: 12 }, (_, i) => make('f', String(i + 1)));
    const hours = Array.from({ length: 3 }, () => make('h', '•'));
    const minutes = Array.from({ length: 4 }, () => make('m', '•'));
    const seconds = Array.from({ length: 5 }, () => make('s', '•'));
    const all = [...hours, ...minutes, ...seconds, ...numbers, ...date];
    let mx = -200, my = -200, shown = false, spin = 0;
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX + 70; my = e.clientY + 40;
      if (!shown) { shown = true; all.forEach((p) => { p.x = mx; p.y = my; }); }
    }, { passive: true });
    document.addEventListener('pointerleave', () => { shown = false; box.style.opacity = 0; });
    const R = 38;
    (function frame() {
      box.style.opacity = shown && homepage() ? 1 : 0;
      if (shown && homepage()) {
        const t = new Date();
        const sec = t.getSeconds(), min = t.getMinutes(), hr = t.getHours() % 12;
        const target = new Map();
        const a = (turns) => turns * Math.PI * 2 - Math.PI / 2;
        hours.forEach((p, i) => target.set(p, [Math.cos(a((hr + min / 60) / 12)) * (i + 1) * 6, Math.sin(a((hr + min / 60) / 12)) * (i + 1) * 6]));
        minutes.forEach((p, i) => target.set(p, [Math.cos(a(min / 60)) * (i + 1) * 7, Math.sin(a(min / 60)) * (i + 1) * 7]));
        seconds.forEach((p, i) => target.set(p, [Math.cos(a(sec / 60)) * (i + 1) * 7, Math.sin(a(sec / 60)) * (i + 1) * 7]));
        numbers.forEach((p, i) => target.set(p, [Math.cos(a((i + 1) / 12)) * R, Math.sin(a((i + 1) / 12)) * R]));
        spin -= .006;
        date.forEach((p, i) => { const ang = spin + i * (Math.PI * 2 / date.length); target.set(p, [Math.cos(ang) * R * 1.6, Math.sin(ang) * R * 1.6]); });
        // each piece trails behind the previous one
        let lx = mx, ly = my;
        all.forEach((p, i) => {
          const k = i < 12 ? .35 : .22;
          p.x += (lx - p.x) * k; p.y += (ly - p.y) * k;
          lx = p.x; ly = p.y;
          const [ox, oy] = target.get(p);
          p.el.style.transform = `translate(${(p.x + ox).toFixed(1)}px, ${(p.y + oy).toFixed(1)}px)`;
        });
      }
      requestAnimationFrame(frame);
    })();
  }
})();
