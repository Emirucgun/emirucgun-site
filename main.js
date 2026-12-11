/* Emir Uçgun — the small things the page does in both layouts (the 3D city is /world.js).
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

  /* ---------- deep links in the plain layout: /#ghosted opens that project ---------- */
  const openFromHash = () => {
    const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (el && el.tagName === 'DETAILS') el.open = true;
  };
  openFromHash();
  addEventListener('hashchange', openFromHash);

  /* ---------- safety: if the 3D city never starts, fall back to the plain layout ---------- */
  addEventListener('load', () => setTimeout(() => {
    if (root.classList.contains('world') && !root.classList.contains('ready')) {
      root.classList.remove('world');
      root.classList.add('read');
    }
  }, 6000));
})();
