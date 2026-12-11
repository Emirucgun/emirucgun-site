// Renders og.png, og-en.png (link previews: the open chip, with the name over it) and
// apple-touch-icon.png (from favicon.svg).
//   1. python3 -m http.server 8765   (from the repository root)
//   2. node tools/world/images.cjs
// Needs Playwright with Chromium. ?fixedstep makes the animation settle quickly in a software-rendered browser.
const { chromium } = require('playwright');
const path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const BASE = process.env.BASE || 'http://localhost:8765';

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [url, out, sub] of [
    ['/', 'og.png', 'iOS geliştirici · Sitem bir işlemci: her proje çalışan bir blok'],
    ['/en/', 'og-en.png', 'iOS developer · My site is a chip: every project is a block that runs'],
  ]) {
    const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
    await p.addInitScript(() => localStorage.setItem('mode', 'world'));
    await p.goto(`${BASE}${url}?fixedstep`, { waitUntil: 'load' });
    for (let i = 0; i < 300 && !(await p.evaluate(() => document.documentElement.classList.contains('ready'))); i++) await p.waitForTimeout(200);
    // ride to the core: the lid is off and the blocks are lit
    await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; const el = document.getElementById('about'); scrollTo(0, el.getBoundingClientRect().top + scrollY - innerHeight * .35); });
    await p.waitForTimeout(6000);
    await p.addStyleTag({ content: `
      .bar,.rail,main,.loading{visibility:hidden!important}
      .og{position:fixed;left:48px;bottom:44px;z-index:99;background:rgba(11,14,21,.78);backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,.1);border-radius:26px;padding:24px 30px;font-family:Inter,system-ui,sans-serif;color:#eef1f6}
      .og b{display:block;font-size:62px;font-weight:800;letter-spacing:-.03em;line-height:1}
      .og span{display:block;margin-top:10px;font-size:22px;color:#9ea7b6}` });
    await p.evaluate((s) => { const d = document.createElement('div'); d.className = 'og'; d.innerHTML = `<b>Emir Uçgun</b><span>${s}</span>`; document.body.appendChild(d); }, sub);
    await p.waitForTimeout(1500);
    await p.screenshot({ path: path.join(ROOT, out) });
    await p.close();
  }
  const icon = await b.newPage({ viewport: { width: 180, height: 180 } });
  await icon.goto(`${BASE}/404.html`);
  await icon.setContent(`<body style="margin:0;background:#05070b"><img src="${BASE}/favicon.svg" width="180" height="180"></body>`);
  await icon.waitForTimeout(300);
  await icon.screenshot({ path: path.join(ROOT, 'apple-touch-icon.png') });
  await b.close();
  console.log('wrote og.png, og-en.png, apple-touch-icon.png');
})();
