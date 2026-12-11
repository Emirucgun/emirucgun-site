"""Builds the main site from one bilingual template.

    python3 tools/site/build.py

Writes (all committed; Vercel serves them as they are, there is no build step there):
    index.html      Turkish, the default
    en/index.html   English
    404.html        the Karagöz page
    favicon.svg     the göz motif

Template syntax (tools/site/page.html):
    <x-tr>…</x-tr> <x-en>…</x-en>   a block that exists in one language only
    [[türkçe||english]]              an inline pair, usable inside attributes
    {{m:name}}                       a motif that weaves itself in when it scrolls into view
    {{m:name:static}}                the same motif, already woven
    {{CSS}} {{SPRITE}} {{QR}}        the stylesheet, the motif sprite, the QR code path
"""
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))
import motifs  # noqa: E402

PAIR = re.compile(r"\[\[(.*?)\|\|(.*?)\]\]", re.S)
MOTIF = re.compile(r"\{\{m:([a-z]+)(?::([a-z]+))?\}\}")


def css():
    c = (HERE / "site.css").read_text()
    c = c.replace("{{SU_LIGHT}}", motifs.data_uri("su", "#25386a", "#c7922b"))
    c = c.replace("{{SU_DARK}}", motifs.data_uri("su", "#e2b24c", "#ec7b6b"))
    # light minification: drop comments and indentation, keep it readable enough
    c = re.sub(r"/\*.*?\*/", "", c, flags=re.S)
    c = re.sub(r"\n\s*", "\n", c).strip()
    return c


def motif(m):
    name, mode = m.group(1), m.group(2)
    if mode == "shadow":
        return motifs.use(name, cls="motif shadow")
    return motifs.use(name, cls="motif" if mode == "static" else "motif weave")


def render(src, lang):
    keep, drop = ("tr", "en") if lang == "tr" else ("en", "tr")
    out = re.sub(rf"<x-{drop}>.*?</x-{drop}>", "", src, flags=re.S)
    out = re.sub(rf"</?x-{keep}>", "", out)
    out = PAIR.sub(lambda m: m.group(1) if lang == "tr" else m.group(2), out)
    out = MOTIF.sub(motif, out)
    if lang == "en":
        # the Turkish sayings stay Turkish on the English page: let screen readers say them in Turkish
        out = (out.replace('<a class="g" ', '<a class="g" lang="tr" ')
                  .replace('<h2 ', '<h2 lang="tr" ')
                  .replace("<small><b>", '<small lang="tr"><b>'))
    out = (out.replace("{{LANG}}", lang)
              .replace("{{CSS}}", css())
              .replace("{{SPRITE}}", motifs.sprite())
              .replace("{{QR}}", (HERE / "qr-path.txt").read_text().strip())
              .replace("{{CUR_TR}}", 'aria-current="page"' if lang == "tr" else "")
              .replace("{{CUR_EN}}", 'aria-current="page"' if lang == "en" else "")
              .replace("{{LANGATTR}}", 'lang="tr"' if lang == "tr" else ""))
    left = re.findall(r"\[\[|\]\]|\{\{[^}]*\}\}|</?x-(?:tr|en)>", out)
    if left:
        raise SystemExit(f"{lang}: unresolved template markers: {sorted(set(left))}")
    return out


def favicon():
    rows = motifs.MOTIFS["goz"]
    w, h = motifs.size(rows)
    p = motifs.paths(rows)
    pad = 3
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-pad} {-pad} {w + 2 * pad} {h + 2 * pad}" '
            f'shape-rendering="crispEdges"><rect x="{-pad}" y="{-pad}" width="{w + 2 * pad}" height="{h + 2 * pad}" '
            f'rx="5" fill="#f4ecdd"/><path fill="#a3302a" d="{p["#"]}"/><path fill="#25386a" d="{p["+"]}"/></svg>\n')


def main():
    page = (HERE / "page.html").read_text()
    (ROOT / "index.html").write_text(render(page, "tr"))
    (ROOT / "en").mkdir(exist_ok=True)
    (ROOT / "en" / "index.html").write_text(render(page, "en"))
    (ROOT / "404.html").write_text(render((HERE / "404.html").read_text(), "tr"))
    (ROOT / "favicon.svg").write_text(favicon())
    print("wrote index.html, en/index.html, 404.html, favicon.svg")


if __name__ == "__main__":
    main()
