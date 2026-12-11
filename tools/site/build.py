"""Builds the main site from one bilingual template.

    python3 tools/site/build.py

Writes (all committed; Vercel serves them as they are, there is no build step there):
    index.html      Turkish, the default
    en/index.html   English
    404.html        "this stop isn't on the map"

The 3D city is a separate bundle, /world.js, built from tools/world (see its package.json).

Template syntax (tools/site/page.html):
    [[türkçe||english]]          an inline pair, usable inside attributes
    {{CSS}} {{QR}} {{LANG}}      the stylesheet, the QR code path, the page language
"""
import pathlib
import re

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
PAIR = re.compile(r"\[\[(.*?)\|\|(.*?)\]\]", re.S)


def css():
    c = (HERE / "site.css").read_text()
    c = re.sub(r"/\*.*?\*/", "", c, flags=re.S)
    return re.sub(r"\n\s*", "\n", c).strip()


def render(src, lang):
    out = PAIR.sub(lambda m: m.group(1) if lang == "tr" else m.group(2), src)
    out = (out.replace("{{LANG}}", lang)
              .replace("{{CSS}}", css())
              .replace("{{QR}}", (HERE / "qr-path.txt").read_text().strip())
              .replace("{{CUR_TR}}", 'aria-current="page"' if lang == "tr" else "")
              .replace("{{CUR_EN}}", 'aria-current="page"' if lang == "en" else "")
              .replace("{{LANGATTR}}", 'lang="tr"' if lang == "tr" else ""))
    left = re.findall(r"\[\[|\]\]|\{\{[^}]*\}\}", out)
    if left:
        raise SystemExit(f"{lang}: unresolved template markers: {sorted(set(left))}")
    return out


def main():
    page = (HERE / "page.html").read_text()
    (ROOT / "index.html").write_text(render(page, "tr"))
    (ROOT / "en").mkdir(exist_ok=True)
    (ROOT / "en" / "index.html").write_text(render(page, "en"))
    (ROOT / "404.html").write_text(render((HERE / "404.html").read_text(), "tr"))
    print("wrote index.html, en/index.html, 404.html")


if __name__ == "__main__":
    main()
