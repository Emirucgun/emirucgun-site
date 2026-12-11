/* Emir Uçgun — two small things the page does: RGB ON (press it for RGB MAX) and the visitor counter.
   The counter counts this browser's visits, from a classic starting number; there is no server. */
(() => {
  const root = document.documentElement;
  const $ = (s) => document.querySelector(s);
  const tr = root.lang.startsWith('tr');

  const rgb = $('#rgbBtn');
  rgb?.addEventListener('click', () => {
    const on = root.classList.toggle('rgbmax');
    rgb.textContent = on ? 'RGB MAX' : 'RGB ON';
    rgb.setAttribute('aria-pressed', String(on));
  });

  const hits = $('#hits');
  if (hits) {
    let n = 1337;
    try {
      const counted = sessionStorage.getItem('counted');
      n = +(localStorage.getItem('hits') || 1336) + (counted ? 0 : 1);
      localStorage.setItem('hits', n);
      sessionStorage.setItem('counted', '1');
    } catch {}
    hits.textContent = String(n).padStart(6, '0');
  }

  const updated = $('#updated');
  if (updated?.dataset.date) {
    updated.textContent = new Date(updated.dataset.date).toLocaleDateString(tr ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  }
})();
