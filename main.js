/* ==========================================================================
   main.js — the small things the main page does.

   Sections in this file:
     1. Helpers (language, the little "copied" message)
     2. Remember the language you picked
     3. Copy the email address
     4. The QR code window
     5. The clock: Torino and İstanbul, right now
     6. Degree progress bar
     7. The "RGB ON" button
     8. The visitor counter and the "last updated" date
     9. The cheat code (troll mode)
    10. "Gel buraya 😎": the tab title when you switch to another tab

   main.js runs on every page. The project demos are in demos.js (only on the projects page);
   the AI images gallery and the playlist are in media.js.
   No libraries: just plain JavaScript that runs in the browser.
   ========================================================================== */

(function () {
  const page = document.documentElement;          // the <html> element
  const isTurkish = page.lang.startsWith('tr');   // index.html is Turkish, en/index.html is English

  /* ---------- 1. Helpers ---------- */

  // Pick the Turkish or the English text.
  function t(turkish, english) {
    return isTurkish ? turkish : english;
  }

  // Show a short message at the bottom of the screen for 1.8 seconds.
  const toast = document.getElementById('toast');
  let hideToastTimer;
  function showMessage(text) {
    toast.textContent = text;
    toast.classList.add('show');
    clearTimeout(hideToastTimer);
    hideToastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
  }

  /* ---------- 2. Remember the language you picked ----------
     The language links save a "lang" cookie. middleware.js (on Vercel) reads it when you open the home page. */
  function saveLanguage(language) {
    const oneYearInSeconds = 60 * 60 * 24 * 365;
    document.cookie = `lang=${language}; path=/; max-age=${oneYearInSeconds}; samesite=lax`;
  }

  document.querySelectorAll('[data-lang]').forEach((link) => {
    link.addEventListener('click', () => saveLanguage(link.dataset.lang));
  });

  // If the address has ?lang=tr or ?lang=en, save it and tidy the address bar.
  if (location.search.includes('lang=')) {
    saveLanguage(isTurkish ? 'tr' : 'en');
    history.replaceState(null, '', location.pathname + location.hash);
  }

  /* ---------- 3. Copy the email address ---------- */
  document.querySelectorAll('[data-copy]').forEach((button) => {
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        showMessage(t('E-posta adresi kopyalandı', 'Email address copied'));
      } catch (error) {
        showMessage(t('Kopyalanamadı', "Couldn't copy"));
      }
    });
  });

  /* ---------- 4. The QR code window ---------- */
  // The QR window is only on the home page.
  const qrWindow = document.getElementById('qr');
  if (qrWindow) {
    document.querySelectorAll('[data-qr]').forEach((button) => {
      button.addEventListener('click', () => qrWindow.showModal());
    });
    // Clicking outside the white box closes the window.
    qrWindow.addEventListener('click', (event) => {
      if (event.target === qrWindow) qrWindow.close();
    });
  }

  /* ---------- 5. The clock: Torino and İstanbul, right now ----------
     Each clock in the page looks like <b data-tz="Europe/Rome">--:--</b>. */
  function updateClocks() {
    document.querySelectorAll('[data-tz]').forEach((clock) => {
      const format = new Intl.DateTimeFormat(t('tr-TR', 'en-GB'), {
        timeZone: clock.dataset.tz,
        hour: '2-digit',
        minute: '2-digit',
      });
      clock.textContent = format.format(new Date());
    });
  }
  updateClocks();
  setInterval(updateClocks, 20 * 1000);   // every 20 seconds

  /* ---------- 6. Degree progress bar ----------
     The start and end dates are in the page: <div id="degree" data-start="…" data-end="…">. */
  const degree = document.getElementById('degree');
  if (degree) {
    const start = new Date(degree.dataset.start);
    const end = new Date(degree.dataset.end);
    const now = Date.now();

    // How far along, from 0 (just started) to 1 (finished).
    let progress = (now - start) / (end - start);
    progress = Math.min(1, Math.max(0, progress));

    const percent = Math.round(progress * 100);
    const semester = Math.min(8, Math.floor(progress * 8) + 1);   // the degree has 8 semesters

    document.getElementById('degreeBar').style.width = `${percent}%`;
    document.getElementById('degreeText').textContent =
      t(`${semester}. dönem · %${percent}`, `Semester ${semester} of 8 · ${percent}%`);
  }

  /* ---------- 7. The "RGB ON" button ----------
     Pressing it adds the class "rgbmax" to the page; site.css makes the colours cycle. */
  const rgbButton = document.getElementById('rgbBtn');
  if (rgbButton) {
    rgbButton.addEventListener('click', () => {
      const isMax = page.classList.toggle('rgbmax');
      rgbButton.textContent = isMax ? 'RGB MAX' : 'RGB ON';
      rgbButton.setAttribute('aria-pressed', String(isMax));
    });
  }

  /* ---------- 8. The visitor counter and the "last updated" date ----------
     There is no server: it counts this browser's visits, starting from a classic number (1337).
     localStorage keeps the number between visits; sessionStorage makes sure a reload doesn't count twice. */
  const counter = document.getElementById('hits');
  if (counter) {
    let visits = 1337;
    try {
      const alreadyCountedThisVisit = sessionStorage.getItem('counted');
      visits = Number(localStorage.getItem('hits') || 1336);
      if (!alreadyCountedThisVisit) visits = visits + 1;
      localStorage.setItem('hits', visits);
      sessionStorage.setItem('counted', '1');
    } catch (error) {
      // Some private-browsing modes block storage. Then we just show 1337.
    }
    counter.textContent = String(visits).padStart(6, '0');   // 1338 → "001338"
  }

  // "Last updated": the date is written in the footer as 2026-12-11 (data-date="…");
  // show it as "11 Aralık 2026" / "11 December 2026".
  const updated = document.getElementById('updated');
  if (updated && updated.dataset.date) {
    const date = new Date(updated.dataset.date);
    updated.textContent = date.toLocaleDateString(t('tr-TR', 'en-GB'), { day: 'numeric', month: 'long', year: 'numeric' });
  }

  /* ---------- 9. The cheat code (troll mode) ----------
     troll.js is only downloaded when someone asks for it:
       - the "Cheat code" link in the footer,
       - the Konami code on the keyboard: ↑ ↑ ↓ ↓ ← → ← → B A,
       - or a link ending in #troll.
     Once on, it stays on for this tab (troll.js remembers it in sessionStorage). */
  let trollScriptLoading = null;

  function loadTrollScript() {
    if (!trollScriptLoading) {
      trollScriptLoading = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = '/troll.js';
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
      });
    }
    return trollScriptLoading;
  }

  function startTrollMode(options) {
    if (window.trollMode && window.trollMode.on) return;   // already on
    loadTrollScript()
      .then(() => window.trollMode.start(options))
      .catch(() => { /* the file didn't load: do nothing */ });
  }

  document.querySelectorAll('[data-troll]').forEach((button) => {
    button.addEventListener('click', () => startTrollMode());
  });

  // The Konami code: count how many keys in a row match the list.
  const KONAMI_CODE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let keysMatched = 0;

  window.addEventListener('keydown', (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;

    if (key === KONAMI_CODE[keysMatched]) {
      keysMatched++;                 // the next key in the list: keep going
    } else if (key === KONAMI_CODE[0]) {
      keysMatched = 1;               // a wrong key, but it could be a new start
    } else {
      keysMatched = 0;               // a wrong key: start over
    }

    if (keysMatched === KONAMI_CODE.length) {
      keysMatched = 0;
      startTrollMode();
    }
  });

  // Start it straight away for a #troll link, or if it was on before a reload.
  let wasOnBeforeReload = false;
  try {
    wasOnBeforeReload = sessionStorage.getItem('troll') === '1';
  } catch (error) {
    // storage blocked: ignore
  }

  if (location.hash === '#troll') {
    startTrollMode();
  } else if (wasOnBeforeReload) {
    startTrollMode({ skipIntro: true });
  }

  /* ---------- 10. "Gel buraya 😎": the tab title when you switch to another tab ---------- */

  // When the visitor looks at another tab, our tab's title calls them back.
  // When they come back, the real title returns.
  const realTitle = document.title;
  const comeBackTitle = 'Gel buraya 😎';

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      document.title = comeBackTitle;
    } else {
      document.title = realTitle;
    }
  });
})();
