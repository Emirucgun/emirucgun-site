// Renders og.png and og-en.png (link previews: the top of the page itself, in the retro look) and
// apple-touch-icon.png (from favicon.svg). Needs Playwright with Chromium. Run after build.py:
//   node tools/site/images.cjs   (from anywhere; serves and writes the repository root)
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.pdf': 'application/pdf' };

(async () => {
  // a tiny static server, so the page loads its fonts and scripts as on the site
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  }).listen(0);
  const base = `http://localhost:${server.address().port}`;
  const b = await chromium.launch();
  for (const [url, out] of [['/', 'og.png'], ['/en/', 'og-en.png']]) {
    const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
    await p.addInitScript(() => { try { localStorage.setItem('look', 'retro'); sessionStorage.setItem('clippy', '1'); } catch {} });
    await p.emulateMedia({ reducedMotion: 'reduce' });     // a still frame: no sparkles, the loading bar at 99%
    await p.goto(base + url, { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready);
    await p.addStyleTag({ content: '.desktop{display:flex!important}main{padding-top:30px}' });
    await p.screenshot({ path: path.join(ROOT, out) });
    await p.close();
  }
  const svg = fs.readFileSync(path.join(ROOT, 'favicon.svg'), 'utf8').replace('rx="12"', 'rx="0"');
  const q = await b.newPage({ viewport: { width: 180, height: 180 } });
  await q.setContent(`<style>body{margin:0}svg{width:180px;height:180px;display:block}</style>${svg}`);
  await q.screenshot({ path: path.join(ROOT, 'apple-touch-icon.png') });
  await b.close();
  server.close();
  console.log('wrote og.png, og-en.png, apple-touch-icon.png');
})();
