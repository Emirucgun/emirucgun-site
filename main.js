/* Emir Uçgun — the small things the page does (the project demos are /demos.js).
   No dependencies. */
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const tr = root.lang.startsWith('tr');

  /* ---------- toast ---------- */
  const toast = $('#toast');
  let toastT;
  const say = (msg) => {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => toast.classList.remove('show'), 1800);
  };

  /* ---------- language: remember an explicit choice (middleware.js reads the cookie) ---------- */
  $$('[data-lang]').forEach((a) => a.addEventListener('click', () => {
    document.cookie = `lang=${a.dataset.lang}; path=/; max-age=31536000; samesite=lax`;
  }));
  if (location.search.includes('lang=')) {
    document.cookie = `lang=${tr ? 'tr' : 'en'}; path=/; max-age=31536000; samesite=lax`;
    history.replaceState(null, '', location.pathname + location.hash);
  }

  /* ---------- copy email ---------- */
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); say(tr ? 'E-posta adresi kopyalandı' : 'Email address copied'); }
    catch { say(tr ? 'Kopyalanamadı' : "Couldn't copy"); }
  }));

  /* ---------- QR ---------- */
  const qr = $('#qr');
  $$('[data-qr]').forEach((b) => b.addEventListener('click', () => qr.showModal()));
  qr.addEventListener('click', (e) => { if (e.target === qr) qr.close(); });

  /* ---------- Torino and İstanbul, right now ---------- */
  const tick = () => $$('[data-tz]').forEach((b) => {
    b.textContent = new Intl.DateTimeFormat(tr ? 'tr-TR' : 'en-GB', { timeZone: b.dataset.tz, hour: '2-digit', minute: '2-digit' }).format(new Date());
  });
  tick();
  setInterval(tick, 20000);

  /* ---------- degree progress ---------- */
  const deg = $('#degree');
  if (deg) {
    const s = new Date(deg.dataset.start), e = new Date(deg.dataset.end);
    const p = Math.min(1, Math.max(0, (Date.now() - s) / (e - s)));
    const sem = Math.min(8, Math.floor(p * 8) + 1);
    $('#degreeBar').style.width = `${Math.round(p * 100)}%`;
    $('#degreeText').textContent = tr ? `${sem}. dönem · %${Math.round(p * 100)}` : `Semester ${sem} of 8 · ${Math.round(p * 100)}%`;
  }

  /* ---------- troll mode: /troll.js is loaded only when someone asks for it ----------
     "Cheat code" in the Start menu, the Konami code (↑↑↓↓←→←→BA) or a link ending in #troll; it stays on for the tab.
     The retro look already has the stickers and the marquee: troll mode adds the disruptive part (see troll.js). */
  const trollBtn = $('#trollBtn');
  let trollScript = null;
  const loadTroll = () => trollScript || (trollScript = new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = '/troll.js'; s.onload = ok; s.onerror = fail;
    document.head.appendChild(s);
  }));
  const startTroll = (opts) => loadTroll().then(() => window.trollMode.start(opts)).catch(() => {});
  trollBtn?.addEventListener('click', () => (window.trollMode?.on ? window.trollMode.stop() : startTroll()));
  $$('[data-troll]').forEach((b) => b.addEventListener('click', () => { if (!window.trollMode?.on) startTroll(); }));
  document.addEventListener('trollmode', (e) => trollBtn?.setAttribute('aria-pressed', String(e.detail)));
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let konami = 0;
  addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    konami = k === KONAMI[konami] ? konami + 1 : k === KONAMI[0] ? 1 : 0;
    if (konami === KONAMI.length) { konami = 0; if (!window.trollMode?.on) startTroll(); }
  });
  let resume = false;
  try { resume = sessionStorage.getItem('troll') === '1'; } catch {}
  if (location.hash === '#troll') startTroll();
  else if (resume) startTroll({ skipIntro: true });
})();
