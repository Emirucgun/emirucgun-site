"""Checks every text colour pair of the palette (tools/site/site.css) against WCAG AA.
    python3 tools/site/check-contrast.py"""
import re, pathlib, sys

css = (pathlib.Path(__file__).parent / "site.css").read_text()

def block(sel):
    m = re.search(re.escape(sel) + r"\{(.*?)\n\}", css, re.S)
    return dict(re.findall(r"--([\w-]+):(#[0-9a-f]{6})", m.group(1)))

def lum(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4 for x in c]
    return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]

def ratio(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + .05) / (lb + .05)

bad = 0
for name, sel in (("light", ":root"), ("dark", '[data-theme="dark"]')):
    t = block(sel)
    for fg in ("ink", "ink2", "kok", "civit", "yesil"):
        for bg in ("yun", "yun2"):
            r = ratio(t[fg], t[bg])
            ok = r >= 4.5
            bad += not ok
            print(f"{name:5} {fg:6} on {bg:5} {r:5.2f} {'ok' if ok else 'FAIL'}")
    r = ratio(t["yun"], t["ink"]); print(f"{name:5} yun on ink (buttons) {r:5.2f}")
sys.exit(1 if bad else 0)
