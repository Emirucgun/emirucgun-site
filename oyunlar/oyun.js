/* ==========================================================================
   oyun.js — small helpers shared by every game in this folder (oyunlar/).

   Every game page loads this file first, then has its own game code at the bottom
   of its .html file. The helpers are:
     Oyun.english          true when the page should be in English
     Oyun.t(tr, en)        pick the Turkish or the English text
     Oyun.best(name, n)    remember the best score (in this browser only)
     Oyun.controls(fn)     arrow keys, WASD, swipes and the on-screen buttons -> fn('up' | 'down' | 'left' | 'right')

   Language: a game opened from the English games page has ?lang=en in its address.
   Otherwise the "lang" cookie (set when you pick a language on the main site) decides.
   Any element with a data-en="..." attribute gets that English text.
   ========================================================================== */

const Oyun = (function () {
  const asked = new URLSearchParams(location.search).get('lang');
  const cookie = /(?:^|;\s*)lang=(tr|en)\b/.exec(document.cookie);
  const english = asked ? asked === 'en' : (cookie ? cookie[1] === 'en' : false);

  function t(turkish, englishText) {
    return english ? englishText : turkish;
  }

  // Switch the page to English: the texts, the <html lang> and the "back" link.
  if (english) {
    document.documentElement.lang = 'en';
    document.querySelectorAll('[data-en]').forEach((element) => {
      element.textContent = element.dataset.en;
    });
    document.querySelectorAll('a[href="/oyunlar"]').forEach((link) => {
      link.href = '/en/games';
    });
    if (document.body.dataset.titleEn) {
      document.title = document.body.dataset.titleEn;
    }
  }

  // The best score is kept in localStorage, so it stays after closing the browser.
  function best(name, score) {
    const key = 'oyun-best-' + name;
    let saved = Number(localStorage.getItem(key)) || 0;
    if (score > saved) {
      saved = score;
      localStorage.setItem(key, String(score));
    }
    return saved;
  }

  // Calls onDirection('up' | 'down' | 'left' | 'right') for keys, swipes and pad buttons.
  function controls(onDirection, swipeArea) {
    const keys = {
      ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      w: 'up', s: 'down', a: 'left', d: 'right',
      W: 'up', S: 'down', A: 'left', D: 'right'
    };
    document.addEventListener('keydown', (event) => {
      const direction = keys[event.key];
      if (direction) {
        event.preventDefault();   // stop the arrow keys from scrolling the page
        onDirection(direction);
      }
    });

    document.querySelectorAll('.pad [data-dir]').forEach((button) => {
      button.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        onDirection(button.dataset.dir);
      });
    });

    // Swipe on the game: the longer side of the finger's movement wins.
    if (swipeArea) {
      let startX = 0;
      let startY = 0;
      swipeArea.addEventListener('touchstart', (event) => {
        startX = event.touches[0].clientX;
        startY = event.touches[0].clientY;
      }, { passive: true });
      swipeArea.addEventListener('touchend', (event) => {
        const dx = event.changedTouches[0].clientX - startX;
        const dy = event.changedTouches[0].clientY - startY;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;   // a tap, not a swipe
        if (Math.abs(dx) > Math.abs(dy)) onDirection(dx > 0 ? 'right' : 'left');
        else onDirection(dy > 0 ? 'down' : 'up');
      });
    }
  }

  return { english, t, best, controls };
})();
