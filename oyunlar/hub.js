/* ==========================================================================
   hub.js — category tabs, live search and localStorage best-score badges
   for oyunlar.html and en/games.html.
   ========================================================================== */

(function () {
  const list = document.querySelector('.games');
  if (!list) return;

  const isEn = document.documentElement.lang === 'en';
  const items = Array.from(list.querySelectorAll('li[data-cat]'));
  const catButtons = Array.from(document.querySelectorAll('.games-cats [data-cat]'));
  const searchForm = document.getElementById('games-search-form');
  const searchInput = document.getElementById('games-search');
  const clearBtn = document.getElementById('games-clear');
  const countEl = document.getElementById('games-count');
  const emptyEl = document.getElementById('games-empty');
  const resetBtn = document.getElementById('games-reset');

  let activeCat = 'all';

  // Fold Turkish diacritics so "satranc" matches "Satranç", "yilan" matches "Yılan", etc.
  function fold(str) {
    return (str || '')
      .replace(/İ/g, 'i')
      .replace(/I/g, 'i')
      .toLowerCase()
      .replace(/ı/g, 'i')
      .replace(/ş/g, 's')
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c')
      .trim();
  }

  // Precompute searchable text per card and populate saved best-score badges.
  items.forEach((li) => {
    const title = li.querySelector('h3')?.textContent || '';
    const desc = li.querySelector('p')?.textContent || '';
    const tag = li.querySelector('.game-tag')?.textContent || '';
    const extra = li.dataset.tags || '';
    li._search = fold(title + ' ' + desc + ' ' + tag + ' ' + extra);

    const slug = li.dataset.game;
    if (slug) {
      const saved = Number(localStorage.getItem('oyun-best-' + slug));
      if (saved > 0) {
        const badge = document.createElement('span');
        badge.className = 'game-rec';
        badge.textContent = (isEn ? '★ Best: ' : '★ En iyi: ') + saved;
        const meta = li.querySelector('.game-meta');
        if (meta) meta.appendChild(badge);
      }
    }
  });

  function applyFilter() {
    const q = fold(searchInput ? searchInput.value : '');
    let shown = 0;

    items.forEach((li) => {
      const catOk = activeCat === 'all' || li.dataset.cat === activeCat;
      const qOk = !q || li._search.includes(q);
      const visible = catOk && qOk;
      li.hidden = !visible;
      if (visible) shown++;
    });

    if (clearBtn) clearBtn.hidden = !q;

    if (countEl) {
      if (shown === items.length) {
        countEl.textContent = isEn
          ? `${items.length} games`
          : `${items.length} oyun`;
      } else {
        countEl.textContent = isEn
          ? `Showing ${shown} of ${items.length} games`
          : `${items.length} oyundan ${shown} tanesi gösteriliyor`;
      }
    }

    if (emptyEl) emptyEl.hidden = shown > 0;
  }

  catButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCat = btn.dataset.cat;
      catButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      applyFilter();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', applyFilter);
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && searchInput.value) {
        searchInput.value = '';
        applyFilter();
      }
    });
  }

  if (searchForm) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      applyFilter();
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
      }
      applyFilter();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      activeCat = 'all';
      catButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === 'all')));
      if (searchInput) searchInput.value = '';
      applyFilter();
    });
  }

  applyFilter();
})();
