"""Builds the main page in two languages from one template.

How to run it (from the repository folder):

    python3 tools/site/build.py

What it reads:
    tools/site/page.html   the main page, with both languages side by side
    tools/site/404.html    the "page not found" screen

What it writes (commit these; Vercel serves them as they are):
    index.html      the Turkish page (the default, at emirucgun.com/)
    en/index.html   the English page (at emirucgun.com/en)
    404.html        the "page not found" screen

How the template works:
    [[merhaba||hello]]   a Turkish/English pair. The Turkish file keeps "merhaba",
                         the English file keeps "hello". Works inside attributes too.
    {{LANG}}             becomes "tr" or "en"
    {{UPDATED}}          becomes today's date, for "Last updated" in the footer
    {{QR}}               becomes the QR code drawing from tools/site/qr-path.txt
    {{CUR_TR}} {{CUR_EN}}  marks the current language link as the current page
    {{LANGATTR}}         adds lang="tr" on the Turkish page (for English titles inside it)

The stylesheet (site.css) and the scripts (main.js, demos.js, troll.js) are separate files
in the repository root. The build does not touch them.
"""
import datetime
import pathlib
import re

THIS_FOLDER = pathlib.Path(__file__).resolve().parent     # tools/site
REPO_ROOT = THIS_FOLDER.parents[1]                        # the repository folder

# Finds [[turkish||english]] pairs. The (.*?) parts are the two texts.
LANGUAGE_PAIR = re.compile(r"\[\[(.*?)\|\|(.*?)\]\]", re.S)


def pick_language(match, language):
    """For one [[turkish||english]] pair, return the text for this language."""
    turkish, english = match.group(1), match.group(2)
    return turkish if language == "tr" else english


def render(template, language):
    """Turn the template into the finished page for one language ("tr" or "en")."""
    page = LANGUAGE_PAIR.sub(lambda match: pick_language(match, language), template)

    qr_drawing = (THIS_FOLDER / "qr-path.txt").read_text().strip()
    is_turkish = language == "tr"

    replacements = {
        "{{LANG}}": language,
        "{{UPDATED}}": datetime.date.today().isoformat(),
        "{{QR}}": qr_drawing,
        "{{CUR_TR}}": 'aria-current="page"' if is_turkish else "",
        "{{CUR_EN}}": 'aria-current="page"' if not is_turkish else "",
        "{{LANGATTR}}": 'lang="tr"' if is_turkish else "",
    }
    for marker, value in replacements.items():
        page = page.replace(marker, value)

    # Safety check: stop if a marker was left behind (usually a typo like [[a|b]]).
    leftovers = re.findall(r"\[\[|\]\]|\{\{[^}]*\}\}", page)
    if leftovers:
        raise SystemExit(f"{language}: unresolved template markers: {sorted(set(leftovers))}")

    return page


def main():
    template = (THIS_FOLDER / "page.html").read_text()

    (REPO_ROOT / "index.html").write_text(render(template, "tr"))

    (REPO_ROOT / "en").mkdir(exist_ok=True)
    (REPO_ROOT / "en" / "index.html").write_text(render(template, "en"))

    not_found = (THIS_FOLDER / "404.html").read_text()
    (REPO_ROOT / "404.html").write_text(render(not_found, "tr"))

    print("wrote index.html, en/index.html, 404.html")


if __name__ == "__main__":
    main()
