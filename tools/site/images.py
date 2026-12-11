"""Renders the link-preview images and the home-screen icon with the site's own motifs and fonts.

    python3 tools/site/images.py        (needs Node with Playwright and Chromium)

Writes og.png (Turkish), og-en.png (English) and apple-touch-icon.png at the repository root.
"""
import json
import pathlib
import subprocess
import sys
import tempfile

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))
import motifs  # noqa: E402

FONTS = (ROOT / "fonts").as_uri()
SU = motifs.data_uri("su", "#25386a", "#c7922b")

BASE_CSS = f"""
@font-face{{font-family:F;font-weight:300 800;src:url({FONTS}/Fraunces-var-latin.woff2)}}
@font-face{{font-family:F;font-weight:300 800;src:url({FONTS}/Fraunces-var-latin-ext.woff2);unicode-range:U+0100-02BA}}
@font-face{{font-family:F;font-style:italic;font-weight:300 800;src:url({FONTS}/Fraunces-italic-var-latin.woff2)}}
@font-face{{font-family:F;font-style:italic;font-weight:300 800;src:url({FONTS}/Fraunces-italic-var-latin-ext.woff2);unicode-range:U+0100-02BA}}
@font-face{{font-family:I;font-weight:400 700;src:url({FONTS}/Inter-var-latin.woff2)}}
@font-face{{font-family:I;font-weight:400 700;src:url({FONTS}/Inter-var-latin-ext.woff2);unicode-range:U+0100-02BA}}
*{{box-sizing:border-box;margin:0}}
body{{background:#f4ecdd;color:#2a1d14;font-family:I,sans-serif}}
.k1{{fill:#a3302a}}.k2{{fill:#25386a}}
.su{{height:21px;background:{SU} repeat-x left center/auto 100%}}
svg.motif{{width:calc(var(--w) * var(--knot));height:calc(var(--h) * var(--knot))}}
"""


def og(lang):
    tr = lang == "tr"
    cells = "".join(f'<div>{motifs.use(n)}</div>' for n in ("kus", "koc", "bereket", "el", "agac", "bukagi"))
    return f"""<!doctype html><html lang="{lang}"><meta charset="utf-8"><style>{BASE_CSS}
body{{width:1200px;height:630px;display:flex;flex-direction:column;justify-content:space-between}}
main{{flex:1;display:grid;grid-template-columns:1fr 360px;gap:56px;align-items:center;padding:0 80px}}
.tale{{font-family:F;font-style:italic;font-size:32px;color:#a3302a}}
h1{{font-family:F;font-weight:600;font-size:118px;line-height:.95;letter-spacing:-.025em;margin:10px 0 18px}}
.role{{font-size:30px;color:#6a5444}}
.url{{margin-top:34px;font-size:28px;font-weight:600}}
.kilim{{background:#fbf7ef;border:6px solid #a3302a;padding:12px 0}}
.kilim .grid{{display:grid;grid-template-columns:1fr 1fr;gap:14px 0;padding:18px 10px;justify-items:center;align-items:center;--knot:3.4px}}
.kilim .top{{display:flex;justify-content:center;padding-top:14px;--knot:4.2px}}
.kilim .su{{height:14px}}
</style><body><div class="su"></div><main><div>
<p class="tale">Bir varmış, bir yokmuş…</p>
<h1>Emir Uçgun</h1>
<p class="role">{"iOS geliştirici · Torino" if tr else "iOS developer · Torino"}</p>
<p class="role" style="font-size:24px;margin-top:6px">{"Swift · SwiftUI · UIKit" }</p>
<p class="url">emirucgun.com{"" if tr else "/en"}</p>
</div><div class="kilim"><div class="su"></div><div class="top">{motifs.use("goz")}</div><div class="grid">{cells}</div><div class="su"></div></div>
</main><div class="su"></div>{motifs.sprite()}</body></html>"""


def icon():
    return f"""<!doctype html><meta charset="utf-8"><style>{BASE_CSS}
body{{width:180px;height:180px;display:grid;place-items:center;--knot:6px}}
</style><body>{motifs.use("goz")}{motifs.sprite()}</body>"""


RENDER = """
const { chromium } = require('playwright');
(async () => {
  const jobs = JSON.parse(process.argv[2]);
  const b = await chromium.launch();
  for (const j of jobs) {
    const p = await b.newPage({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: 1 });
    await p.goto(j.url); await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: j.out });
    await p.close();
  }
  await b.close();
})();
"""


def main():
    with tempfile.TemporaryDirectory() as tmp:
        tmp = pathlib.Path(tmp)
        jobs = []
        for name, html, w, h in (("og.png", og("tr"), 1200, 630), ("og-en.png", og("en"), 1200, 630),
                                 ("apple-touch-icon.png", icon(), 180, 180)):
            f = tmp / (name + ".html")
            f.write_text(html)
            jobs.append({"url": f.as_uri(), "out": str(ROOT / name), "w": w, "h": h})
        (tmp / "render.cjs").write_text(RENDER)
        subprocess.run(["node", str(tmp / "render.cjs"), json.dumps(jobs)], check=True)
    print("wrote og.png, og-en.png, apple-touch-icon.png")


if __name__ == "__main__":
    main()
