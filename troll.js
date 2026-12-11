/* ==========================================================================
   troll.js — the cheat code ("troll mode"), a joke on top of the retro look.

   How it starts: main.js loads this file only when someone asks for it
   ("Cheat code" link in the footer, the Konami code, or a link ending in #troll),
   then calls window.trollMode.start(). Nothing here runs on a normal visit.

   What it does:
     1. Shows a fake "troll.exe" install that gets stuck at 99%, then says "Task failed successfully."
     2. Switches every text to Comic Sans (see troll.css).
     3. Makes the CV button run away from the mouse (three times, then it gives up).
     4. Shows a joke error window now and then.
     5. Always shows a "Turn off the cheat code" button.

   Troll mode stays on while the tab is open (sessionStorage), not on the next visit.
   ========================================================================== */

(function () {
  const page = document.documentElement;
  const isTurkish = page.lang.startsWith('tr');

  // The words shown on screen, in the page's language.
  const TEXT = isTurkish
    ? { installing: 'troll.exe kuruluyor…', ok: 'Tamam', exit: 'Hile kodunu kapat' }
    : { installing: 'Installing troll.exe…', ok: 'OK', exit: 'Turn off the cheat code' };

  // Famous joke error messages, shown one after another.
  const JOKE_ERRORS = [
    'Keyboard not found. Press F1 to continue.',
    'Task failed successfully.',
    'Error: Success',
    "It's not a bug, it's a feature.",
  ];

  let isOn = false;
  let timers = [];         // every setTimeout we start, so stop() can cancel them all
  let undoSteps = [];      // small functions that undo what decorate() changed

  /* ---------- small helpers ---------- */

  // Run a function after some milliseconds, and remember the timer so we can cancel it.
  function later(fn, milliseconds) {
    const id = setTimeout(fn, milliseconds);
    timers.push(id);
    return id;
  }

  // Create an element, for example makeElement('div', 't-win').
  function makeElement(tag, className, html) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (html !== undefined) element.innerHTML = html;
    return element;
  }

  // Add troll.css to the page (only once), then run `whenLoaded`,
  // so the windows never appear without their styles.
  function addStylesheet(whenLoaded) {
    if (document.getElementById('troll-css')) {
      whenLoaded();
      return;
    }
    const link = document.createElement('link');
    link.id = 'troll-css';
    link.rel = 'stylesheet';
    link.href = '/troll.css';
    link.onload = whenLoaded;
    link.onerror = whenLoaded;
    document.head.appendChild(link);
  }

  /* ---------- a Windows 95 style dialog window ----------
     title:    the text in the blue title bar
     text:     the message (or pass `body` to put your own content inside)
     icon:     'x' for a red error icon, 'i' for a blue info icon
     buttons:  the button labels; any button closes the window
     onClose:  a function to run after the window closes */
  function showDialog({ title, text, icon = 'x', buttons = [TEXT.ok], onClose, body }) {
    const shade = makeElement('div', 't-shade');
    const win = makeElement('div', 't-win');
    win.setAttribute('role', 'alertdialog');
    win.setAttribute('aria-modal', 'true');
    win.setAttribute('aria-label', title);
    win.innerHTML = `<h4><span>${title}</span><button type="button" aria-label="Close">×</button></h4>`;

    if (body) {
      win.appendChild(body);
    } else {
      const iconClass = icon === 'i' ? 'ico info' : 'ico';
      const iconText = icon === 'i' ? 'i' : '×';
      win.appendChild(makeElement('div', 'body',
        `<span class="${iconClass}" aria-hidden="true">${iconText}</span><p style="margin:0">${text}</p>`));
    }

    const buttonRow = makeElement('div', 'act');
    for (const label of buttons) {
      const button = makeElement('button', '', label);
      button.type = 'button';
      buttonRow.appendChild(button);
    }
    if (buttons.length > 0) win.appendChild(buttonRow);

    function close() {
      shade.remove();
      win.remove();
      if (onClose) onClose();
    }
    win.querySelectorAll('button').forEach((button) => button.addEventListener('click', close));

    document.body.append(shade, win);
    // Put the keyboard focus on the first button, so Enter closes the window.
    const firstButton = buttonRow.querySelector('button') || win.querySelector('h4 button');
    firstButton.focus();

    return { win, close };
  }

  /* ---------- the fake install that gets stuck at 99% ---------- */
  function fakeInstall(whenDone) {
    const body = makeElement('div', '',
      `<div class="body"><span class="ico info" aria-hidden="true">i</span><p style="margin:0">${TEXT.installing}</p></div>` +
      '<div class="t-bar"></div><p class="t-pct">0%</p>');
    const dialog = showDialog({ title: 'troll.exe', body, buttons: [] });
    const bar = dialog.win.querySelector('.t-bar');
    const percentText = dialog.win.querySelector('.t-pct');
    const BLOCKS_WHEN_FULL = 30;
    let percent = 0;

    function step() {
      // Go up by a random amount, but never past 99.
      percent = Math.min(99, percent + 4 + Math.random() * 11);
      percentText.textContent = `${Math.floor(percent)}%`;

      // Add blue blocks to the bar until it matches the percentage.
      const blocksNeeded = Math.floor((percent / 100) * BLOCKS_WHEN_FULL);
      while (bar.children.length < blocksNeeded) {
        bar.appendChild(document.createElement('i'));
      }

      if (percent < 99) {
        later(step, 90);
      } else {
        // Stuck at 99% for a moment... then the joke.
        later(() => {
          dialog.close();
          showDialog({ title: 'troll.exe', text: 'Task failed successfully.', onClose: whenDone });
        }, 1800);
      }
    }

    later(step, 200);
  }

  /* ---------- the CV button that runs away ---------- */
  function makeCvButtonRunAway() {
    const cvButton = document.querySelector('.hero a[href$=".pdf"]');
    if (!cvButton) return;

    const MAX_RUNS = 3;
    let runs = 0;
    cvButton.classList.add('t-dodge');

    // A random number between min and max, to the left/up or right/down.
    function randomJump(min, max) {
      const direction = Math.random() < 0.5 ? -1 : 1;
      return direction * (min + Math.random() * (max - min));
    }

    function runAway(event) {
      if (runs >= MAX_RUNS) return;     // it gives up after three tries
      runs++;
      if (event.type === 'click') event.preventDefault();
      const x = randomJump(60, 150);
      const y = randomJump(20, 60);
      cvButton.style.transform = `translate(${x}px, ${y}px)`;
    }

    function comeBack() {
      if (runs >= MAX_RUNS) cvButton.style.transform = '';
    }

    cvButton.addEventListener('pointerenter', runAway);
    cvButton.addEventListener('click', runAway);
    cvButton.addEventListener('pointerleave', comeBack);

    undoSteps.push(() => {
      cvButton.removeEventListener('pointerenter', runAway);
      cvButton.removeEventListener('click', runAway);
      cvButton.removeEventListener('pointerleave', comeBack);
      cvButton.style.transform = '';
      cvButton.classList.remove('t-dodge');
    });
  }

  /* ---------- a joke error every 30–45 seconds (four in total) ---------- */
  function showErrorsNowAndThen() {
    let shown = 0;

    function scheduleNext() {
      const waitMs = 30000 + Math.random() * 15000;
      later(() => {
        const windowAlreadyOpen = document.querySelector('.t-win');
        if (!isOn || document.hidden || windowAlreadyOpen) {
          scheduleNext();            // not a good moment: try again later
          return;
        }
        showDialog({ title: 'Error', text: JOKE_ERRORS[shown % JOKE_ERRORS.length] });
        shown++;
        if (shown < 4) scheduleNext();
      }, waitMs);
    }

    scheduleNext();
  }

  /* ---------- the "turn off" button ---------- */
  function addExitButton() {
    const exitButton = makeElement('button', 't-exit', `✕ ${TEXT.exit}`);
    exitButton.type = 'button';
    exitButton.addEventListener('click', stop);
    document.body.appendChild(exitButton);
    undoSteps.push(() => exitButton.remove());
  }

  /* ---------- turning troll mode on and off ---------- */

  // Tell main.js that troll mode changed (it updates the footer link).
  function announce(on) {
    document.dispatchEvent(new CustomEvent('trollmode', { detail: on }));
  }

  function start(options = {}) {
    if (isOn) return;
    isOn = true;
    try { sessionStorage.setItem('troll', '1'); } catch (error) { /* private mode: ignore */ }

    function turnEverythingOn() {
      page.classList.add('troll');
      makeCvButtonRunAway();
      showErrorsNowAndThen();
      addExitButton();
    }

    addStylesheet(() => {
      // After a page reload the install joke is skipped.
      if (options.skipIntro) {
        turnEverythingOn();
      } else {
        fakeInstall(turnEverythingOn);
      }
    });
    announce(true);
  }

  function stop() {
    isOn = false;
    try { sessionStorage.removeItem('troll'); } catch (error) { /* private mode: ignore */ }

    timers.forEach(clearTimeout);
    timers = [];
    undoSteps.forEach((undo) => undo());
    undoSteps = [];
    document.querySelectorAll('.t-win, .t-shade').forEach((element) => element.remove());
    page.classList.remove('troll');

    // Remove #troll from the address bar, so a reload doesn't start it again.
    if (location.hash === '#troll') {
      history.replaceState(null, '', location.pathname + location.search);
    }
    announce(false);
  }

  // main.js uses these.
  window.trollMode = {
    start,
    stop,
    get on() { return isOn; },
  };
})();
