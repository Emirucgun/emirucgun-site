"""Draws the homepage look's background tiles as SVG (no images borrowed from anywhere).

    python3 tools/site/tiles.py

Writes img/bg-red.svg (the welcome page: red flowers), img/bg-pink.svg (the pages: pale pink flowers),
img/bg-stars.svg (the menu: a night sky) and img/vine.svg (the flower line between sections).
"""
import math
import pathlib
import random

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "img"
rnd = random.Random(7)


def flower(cx, cy, r, petals, colors, stroke, center, leaf=None, rot=0):
    s = []
    if leaf:
        for k in range(3):
            a = rot + k * 120 + 30
            s.append(f'<ellipse cx="{cx}" cy="{cy - r * .9:.1f}" rx="{r * .28:.1f}" ry="{r * .7:.1f}" fill="{leaf}" '
                     f'transform="rotate({a:.0f} {cx} {cy})"/>')
    for k in range(petals):
        a = rot + k * 360 / petals
        c = colors[k % len(colors)]
        s.append(f'<ellipse cx="{cx}" cy="{cy - r * .55:.1f}" rx="{r * .3:.1f}" ry="{r * .58:.1f}" fill="{c}" '
                 f'stroke="{stroke}" stroke-width="1" transform="rotate({a:.1f} {cx} {cy})"/>')
    s.append(f'<circle cx="{cx}" cy="{cy}" r="{r * .2:.1f}" fill="{center}"/>')
    for k in range(6):
        a = k * 60 * math.pi / 180
        s.append(f'<circle cx="{cx + math.cos(a) * r * .12:.1f}" cy="{cy + math.sin(a) * r * .12:.1f}" r="{max(1, r * .04):.1f}" fill="#ffe066"/>')
    return "".join(s)


def tile(size, bg, flowers):
    """Each flower is drawn at every wrap-around offset, so the tile repeats without seams."""
    body = [f'<rect width="{size}" height="{size}" fill="{bg}"/>']
    for f in flowers:
        for dx in (-size, 0, size):
            for dy in (-size, 0, size):
                x, y = f["x"] + dx, f["y"] + dy
                if -f["r"] * 1.6 < x < size + f["r"] * 1.6 and -f["r"] * 1.6 < y < size + f["r"] * 1.6:
                    body.append(flower(x, y, f["r"], f["petals"], f["colors"], f["stroke"], f["center"], f.get("leaf"), f["rot"]))
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 {size} {size}">{"".join(body)}</svg>\n'


def red():
    reds = ["#e8150f", "#cf0d0b", "#f0261c"]
    spots = [(30, 34), (100, 24), (66, 84), (130, 100), (20, 118), (88, 140)]
    fl = [{"x": x, "y": y, "r": rnd.uniform(24, 30), "petals": 7, "colors": reds, "stroke": "#7a0000",
           "center": "#4d7d17", "leaf": "#1d6b1f", "rot": rnd.uniform(0, 50)} for x, y in spots]
    return tile(160, "#9e0000", fl)


def pink():
    soft = ["#fbe3ea", "#f6cdd8", "#fdeef2"]
    spots = [(50, 50), (150, 70), (100, 150), (20, 170), (180, 180)]
    fl = [{"x": x, "y": y, "r": rnd.uniform(34, 44), "petals": 6, "colors": soft, "stroke": "#f1c3cf",
           "center": "#f4b3c4", "rot": rnd.uniform(0, 60)} for x, y in spots]
    return tile(200, "#f8dbe2", fl)


def stars():
    s = ['<rect width="160" height="160" fill="#000"/>']
    for _ in range(40):
        s.append(f'<circle cx="{rnd.uniform(0, 160):.1f}" cy="{rnd.uniform(0, 160):.1f}" r="{rnd.choice([.6, .8, 1])}" fill="#fff" opacity="{rnd.uniform(.5, 1):.2f}"/>')
    for _ in range(5):
        x, y, r = rnd.uniform(10, 150), rnd.uniform(10, 150), rnd.uniform(4, 7)
        s.append(f'<path d="M{x} {y - r}L{x + r * .2} {y - r * .2}L{x + r} {y}L{x + r * .2} {y + r * .2}L{x} {y + r}L{x - r * .2} {y + r * .2}L{x - r} {y}L{x - r * .2} {y - r * .2}Z" fill="#cfe3ff"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">{"".join(s)}</svg>\n'


def vine():
    w, h = 480, 48
    pts = " ".join(f"{x},{h / 2 + math.sin(x / 38) * 9:.1f}" for x in range(0, w + 1, 6))
    s = [f'<polyline points="{pts}" fill="none" stroke="#2f8f2f" stroke-width="2.5" stroke-linecap="round"/>']
    cols = [("#ff5fa2", "#ffd1e6"), ("#b05cff", "#ead6ff"), ("#ff3b3b", "#ffd0d0"), ("#ff9de0", "#fff0fb")]
    for i, x in enumerate(range(20, w, 46)):
        y = h / 2 + math.sin(x / 38) * 9
        lx = x + 18
        ly = h / 2 + math.sin(lx / 38) * 9
        s.append(f'<ellipse cx="{lx}" cy="{ly - 6:.1f}" rx="7" ry="3" fill="#4caf50" transform="rotate(-30 {lx} {ly - 6:.1f})"/>')
        c, c2 = cols[i % len(cols)]
        for k in range(5):
            a = k * 72 * math.pi / 180
            s.append(f'<circle cx="{x + math.cos(a) * 5:.1f}" cy="{y + math.sin(a) * 5:.1f}" r="4.2" fill="{c}" stroke="{c2}" stroke-width=".8"/>')
        s.append(f'<circle cx="{x}" cy="{y:.1f}" r="2.6" fill="#ffe066"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{"".join(s)}</svg>\n'


def main():
    OUT.mkdir(exist_ok=True)
    for name, svg in (("bg-red.svg", red()), ("bg-pink.svg", pink()), ("bg-stars.svg", stars()), ("vine.svg", vine())):
        (OUT / name).write_text(svg)
    print("wrote img/bg-red.svg, img/bg-pink.svg, img/bg-stars.svg, img/vine.svg")


if __name__ == "__main__":
    main()
