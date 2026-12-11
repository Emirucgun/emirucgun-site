// Renders og.png, og-en.png (link previews: the name and a line on a plain background) and
// apple-touch-icon.png (from favicon.svg). Needs Playwright with Chromium.
//   node tools/site/images.cjs   (from anywhere; reads and writes the repository root)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const font = (f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(ROOT, 'fonts', f)).toString('base64')})`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  for (const [out, sub] of [
    ['og.png', 'iOS geliştirici · Bilgisayar Mühendisliği, Politecnico di Torino'],
    ['og-en.png', 'iOS developer · Computer Engineering, Politecnico di Torino'],
  ]) {
    await p.setContent(`<style>
      @font-face{font-family:I;font-weight:400 800;src:${font('Inter-var-latin.woff2')}}
      @font-face{font-family:I;font-weight:400 800;src:${font('Inter-var-latin-ext.woff2')};unicode-range:U+0100-02BA}
      body{margin:0;width:1200px;height:630px;background:#fafaf9;color:#18181b;font-family:I,sans-serif;display:flex;flex-direction:column;justify-content:center;padding:0 96px;box-sizing:border-box}
      b{font-size:92px;font-weight:750;letter-spacing:-.02em;line-height:1}
      span{margin-top:24px;font-size:32px;color:#5f5f66}
      i{margin-top:56px;font-style:normal;font-size:26px;color:#2453c7;font-weight:600}
    </style><b>Emir Uçgun</b><span>${sub}</span><i>emirucgun.com</i>`);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(ROOT, out) });
  }
  const svg = fs.readFileSync(path.join(ROOT, 'favicon.svg'), 'utf8').replace('rx="14"', 'rx="0"');
  const q = await b.newPage({ viewport: { width: 180, height: 180 } });
  await q.setContent(`<style>body{margin:0}svg{width:180px;height:180px;display:block}</style>${svg}`);
  await q.screenshot({ path: path.join(ROOT, 'apple-touch-icon.png') });
  await b.close();
  console.log('wrote og.png, og-en.png, apple-touch-icon.png');
})();
