/* Emir Uçgun — the small amount of JavaScript the page needs. No dependencies.
   Everything here is an enhancement: without it the page reads top to bottom, the glossary
   links jump to the glossary, and the projects open as plain <details>. */
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const tr = root.lang.startsWith('tr');
  const trWords = ['hiçbiri', 'biri', 'ikisi', 'üçü', 'dördü', 'beşi', 'altısı', 'yedisi', 'sekizi'];
  const trOrdinals = ['birincisi', 'ikincisi', 'üçüncüsü', 'dördüncüsü', 'beşincisi', 'altıncısı', 'yedincisi', 'sekizincisi'];
  const T = tr
    ? { copied: 'E-posta adresi kopyalandı', copyFail: 'Kopyalanamadı', toLight: 'Gündüz görünümüne geç', toDark: 'Gece görünümüne geç',
        loom: (done, total, now) => `Sekiz dönemin ${trWords[done]} dokundu${now ? `, ${trOrdinals[done]} tezgâhta.` : '.'}` }
    : { copied: 'Email address copied', copyFail: "Couldn't copy", toLight: 'Switch to the day look', toDark: 'Switch to the night look',
        loom: (done, total, now) => `${words[done]} of eight semesters woven${now ? `; the ${ordinals[done]} is on the loom.` : '.'}` };
  const words = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
  const ordinals = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
  const store = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- toast ---------- */
  const toast = $('#toast');
  let toastT;
  const say = (msg) => {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => toast.classList.remove('show'), 1800);
  };

  /* ---------- theme: wool by day, çivit by night ---------- */
  const themeBtn = $('#themeBtn');
  const metaTheme = $('meta[name="theme-color"]');
  const syncTheme = () => {
    const dark = root.dataset.theme === 'dark';
    metaTheme.content = dark ? '#111a2f' : '#f4ecdd';
    themeBtn.setAttribute('aria-label', dark ? T.toLight : T.toDark);
  };
  themeBtn.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    store('theme', root.dataset.theme);
    syncTheme();
  });
  syncTheme();

  /* ---------- language: remember an explicit choice (middleware.js reads the cookie) ---------- */
  $$('[data-lang]').forEach((a) => a.addEventListener('click', () => {
    document.cookie = `lang=${a.dataset.lang}; path=/; max-age=31536000; samesite=lax`;
  }));
  if (location.search.includes('lang=')) {
    document.cookie = `lang=${tr ? 'tr' : 'en'}; path=/; max-age=31536000; samesite=lax`;
    history.replaceState(null, '', location.pathname + location.hash);
  }

  /* ---------- weaving: motifs appear row by row as they scroll into view ---------- */
  const weaves = $$('.weave');
  if ('IntersectionObserver' in window && !reduced.matches) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('woven'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    weaves.forEach((m) => io.observe(m));
  } else {
    weaves.forEach((m) => m.classList.add('woven'));
  }

  /* ---------- header: mark the section being read ---------- */
  const navLinks = $$('.nav a');
  const bands = navLinks.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && bands.length) {
    const seen = new Map();
    const pick = () => {
      let best = null;
      for (const [el, r] of seen) if (r > 0 && (!best || r > seen.get(best))) best = el;
      navLinks.forEach((a) => {
        if (best && a.getAttribute('href') === `#${best.id}`) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    };
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => seen.set(e.target, e.intersectionRatio));
      pick();
    }, { threshold: [0, .15, .3, .5, .7], rootMargin: '-64px 0px -35% 0px' });
    bands.forEach((b) => io.observe(b));
  }

  /* ---------- copy email ---------- */
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); say(T.copied); }
    catch { say(T.copyFail); }
  }));

  /* ---------- QR ---------- */
  const qr = $('#qr');
  $$('[data-qr]').forEach((b) => b.addEventListener('click', () => qr.showModal()));
  qr.addEventListener('click', (e) => { if (e.target === qr) qr.close(); });

  /* ---------- glossary popovers: a Turkish word with a story, explained in place ----------
     The text comes from the glossary entry the link points to (#g-…), so it lives in one place. */
  const pop = $('#pop');
  const popBody = $('.pop-body', pop);
  const popMore = $('.more', pop);
  let opener = null;
  const closePop = (focusBack = true) => {
    if (pop.hidden) return;
    pop.hidden = true;
    opener?.setAttribute('aria-expanded', 'false');
    if (focusBack) opener?.focus();
    opener = null;
  };
  const openPop = (link) => {
    const entry = document.getElementById(link.dataset.g);
    if (!entry) return false;
    if (opener === link) { closePop(); return true; }
    closePop(false);
    popBody.innerHTML = entry.innerHTML.replace(/\sid="[^"]*"/g, '');
    popMore.href = `#${entry.id}`;
    pop.setAttribute('aria-label', $('h4', entry)?.textContent || '');
    pop.hidden = false;
    // place it under the word, kept inside the viewport
    const r = link.getBoundingClientRect();
    const w = pop.offsetWidth;
    const left = Math.min(Math.max(12, r.left + scrollX + r.width / 2 - w / 2), scrollX + innerWidth - w - 12);
    pop.style.left = `${left}px`;
    pop.style.top = `${r.bottom + scrollY + 10}px`;
    opener = link;
    link.setAttribute('aria-expanded', 'true');
    pop.focus({ preventScroll: true });
    return true;
  };
  pop.tabIndex = -1;
  $$('[data-g]').forEach((a) => {
    a.setAttribute('aria-haspopup', 'dialog');
    a.setAttribute('aria-expanded', 'false');
    a.addEventListener('click', (e) => {
      // inside the glossary itself, a link simply jumps to its entry
      if (a.closest('#glossary') && !a.classList.contains('motif-note')) return;
      if (openPop(a)) e.preventDefault();
    });
  });
  $('.x', pop).addEventListener('click', () => closePop());
  popMore.addEventListener('click', () => closePop(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePop(); });
  document.addEventListener('click', (e) => {
    if (!pop.hidden && !pop.contains(e.target) && !e.target.closest('[data-g]')) closePop(false);
  });
  addEventListener('resize', () => closePop(false));

  /* ---------- deep links: /#ghosted opens that project; old links still land ---------- */
  const legacy = { profile: 'about' };
  const follow = () => {
    let id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    if (legacy[id]) { id = legacy[id]; history.replaceState(null, '', `#${id}`); }
    const el = document.getElementById(id);
    if (!el) return;
    if (el.tagName === 'DETAILS') el.open = true;
    el.scrollIntoView({ block: 'start' });
  };
  addEventListener('hashchange', follow);
  if (location.hash) requestAnimationFrame(follow);

  /* ---------- degree, on the loom: weave the semesters that have passed ---------- */
  const loom = $('#loom');
  if (loom) {
    const start = new Date(loom.dataset.start), end = new Date(loom.dataset.end);
    const cells = $$('.warp i', loom);
    const total = cells.length;
    const t = Math.min(Math.max((Date.now() - start) / (end - start), 0), 1) * total;
    const done = Math.floor(t);
    cells.forEach((c, i) => {
      c.className = i < done ? 'on' : i === done && done < total ? 'now' : '';
      if (i === done) c.style.setProperty('--p', `${Math.round((t - done) * 100)}%`);
    });
    $('#loomText').textContent = T.loom(done, total, done < total);
  }
})();
