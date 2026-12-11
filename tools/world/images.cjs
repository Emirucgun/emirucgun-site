// Renders og.png, og-en.png (link previews: the city itself, with the name over it) and
// apple-touch-icon.png (from favicon.svg).
//   1. python3 -m http.server 8765   (from the repository root)
//   2. node tools/world/images.cjs
// Needs Playwright with Chromium. ?fixedstep makes the city settle quickly in a software-rendered browser.
const { chromium } = require('playwright');
const path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const BASE = process.env.BASE || 'http://localhost:8765';

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [lang, url, out, title, sub] of [
    ['tr', '/', 'og.png', 'Emir Uçgun', 'iOS geliştirici · Minyatür Torino’da bir tramvay yolculuğu'],
    ['en', '/en/', 'og-en.png', 'Emir Uçgun', 'iOS developer · A tram ride through a miniature Torino'],
  ]) {
    const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
    await p.addInitScript(() => { localStorage.setItem('night', '0'); localStorage.setItem('mode', 'world'); });
    await p.goto(`${BASE}${url}?fixedstep`, { waitUntil: 'load' });
    for (let i = 0; i < 300 && !(await p.evaluate(() => document.documentElement.classList.contains('ready'))); i++) await p.waitForTimeout(200);
    await p.waitForTimeout(6000);
    await p.addStyleTag({ content: `
      .bar,#panel,.map,#labels,.loading{display:none!important}
      .og{position:fixed;left:56px;bottom:52px;z-index:99;background:rgba(255,251,245,.9);backdrop-filter:blur(16px);border-radius:28px;padding:26px 32px;box-shadow:0 20px 50px -20px rgba(60,35,10,.45);font-family:Inter,system-ui,sans-serif;color:#1f1a16}
      .og b{display:block;font-size:64px;font-weight:800;letter-spacing:-.03em;line-height:1}
      .og span{display:block;margin-top:10px;font-size:24px;color:#5f554c}
      .og i{display:inline-block;width:14px;height:14px;border-radius:4px;background:#e8731c;margin-right:10px;vertical-align:1px}` });
    await p.evaluate(([t, s]) => { const d = document.createElement('div'); d.className = 'og'; d.innerHTML = `<b>${t}</b><span><i></i>${s}</span>`; document.body.appendChild(d); }, [title, sub]);
    // no panel on the right: re-centre the view
    await p.evaluate(() => dispatchEvent(new Event('resize')));
    await p.waitForTimeout(1500);
    await p.screenshot({ path: path.join(ROOT, out) });
    await p.close();
  }
  const icon = await b.newPage({ viewport: { width: 180, height: 180 } });
  await icon.goto(`${BASE}/404.html`);
  await icon.setContent(`<body style="margin:0;background:#e8731c"><img src="${BASE}/favicon.svg" width="180" height="180"></body>`);
  await icon.waitForTimeout(300);
  await icon.screenshot({ path: path.join(ROOT, 'apple-touch-icon.png') });
  await b.close();
  console.log('wrote og.png, og-en.png, apple-touch-icon.png');
})();
