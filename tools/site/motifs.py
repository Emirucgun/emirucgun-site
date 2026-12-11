"""Kilim motifs, drawn knot by knot on a grid.

Every motif is a list of rows. '#' is a knot in the main colour (--m1), '+' a knot in the
accent colour (--m2), '.' is empty. Most motifs are symmetric, so only their left half is
drawn (the last column of each row is the centre column) and `mirror()` weaves the rest.

`sprite()` turns the grids into one <svg> of <symbol>s: each run of knots in a row
becomes one rectangle, so a motif is literally woven row by row. The page animates that:
a motif appears one row at a time, like on a loom (see .motif in page.html).

The meanings live in the glossary (page.html, section #glossary), not here.
"""


def mirror(half):
    """Left half incl. centre column -> full symmetric rows."""
    return [r + r[-2::-1] for r in half]


def mirror4(quarter):
    """Top-left quarter incl. centre row/column -> full, symmetric on both axes."""
    top = mirror(quarter)
    return top + top[-2::-1]


def thicken(half):
    """Doubles every diagonal knot toward the centre, as a kilim steps its diagonals by two."""
    out = []
    for row in half:
        r = list(row)
        for x, ch in enumerate(row[:-1]):
            if ch == "#" and r[x + 1] == ".":
                r[x + 1] = "#"
        out.append("".join(r))
    return out


def grid(w, h, fn):
    return ["".join(fn(x, y) for x in range(w)) for y in range(h)]


# Göz (eye) — a diamond within a diamond, with an eye at its centre.
def _goz(x, y, c=9):
    d = abs(x - c) + abs(y - c)
    if d in (8, 9):
        return "#"
    if d == 5:
        return "+"
    if d <= 1:
        return "#"
    return "."


GOZ = grid(19, 19, _goz)


# Bukağı (fetter) — two diamonds tied together.
def _bukagi(x, y):
    for cx in (5, 17):
        d = abs(x - cx) + abs(y - 5)
        if d in (4, 5):
            return "#"
        if d == 0:
            return "+"
    if y == 5 and 10 <= x <= 12:
        return "+"
    if y in (4, 6) and x == 11:
        return "+"
    return "."


BUKAGI = grid(23, 11, _bukagi)


# Koçboynuzu (ram's horn) — two curled horns meeting in a stem.
KOC = mirror([
    ".#####...",
    "#.....#..",
    "#.###.#..",
    "#.#.+.#..",
    "#.#####..",
] + thicken([
    "#........",
    ".#.......",
    "..#......",
    "...#.....",
    "....#....",
    ".....#...",
    "......#..",
    ".......##",
    "........#",
    "........#",
    "......+++",
]))


# El, parmak, tarak (hand, finger, comb) — five fingers on a palm.
EL = mirror([
    ".#.#.#",
    ".#.#.#",
    ".#.#.#",
    ".#.#.#",
    ".#####",
    ".#####",
    ".###+#",
    "..####",
    "...###",
    "....##",
    "....##",
    "..++++",
])


# Hayat ağacı (tree of life) — branches reaching up, roots reaching down.
AGAC = mirror(thicken([
    "........+",
    "........#",
    "....+...#",
    ".....#..#",
    "......#.#",
    ".......##",
    "..+.....#",
    "...#....#",
    "....#...#",
    ".....#..#",
    "......#.#",
    ".......##",
    "+.......#",
    ".#......#",
    "..#.....#",
    "...#....#",
    "....#...#",
    ".....#..#",
    "......#.#",
    ".......##",
    "........#",
    "......###",
    "....##...",
    "..++.....",
]))


# Kuş (bird) — a single bird, head left, tail up.
KUS = [
    "...##............",
    "..####...........",
    "..+###...........",
    "...###.......##..",
    "....####....###..",
    "...########.##...",
    "..############...",
    "...##########....",
    "....########.....",
    "......#..#.......",
    ".....##.##.......",
]


# Bereket (abundance) — horns above and below, figures to the sides, a diamond at the heart.
def _bereket_q(x, y, c=10):
    dx, dy = c - x, c - y          # distance to the centre, >= 0 in this quarter
    d = dx + dy
    if d <= 1:
        return "+"
    if d in (3, 4):
        return "#"
    if dx == 0 and dy >= 5:        # stem up
        return "#"
    if dy == 0 and dx >= 5:        # stem left
        return "#"
    # horn curling left at the top of the stem
    if (x, y) in {(9, 0), (8, 0), (7, 0), (6, 1), (6, 2), (7, 3), (8, 3), (8, 2)}:
        return "#"
    # figure (hands on hips) at the end of the left stem
    if (x, y) in {(0, 9), (1, 8), (2, 7), (3, 8), (4, 9), (1, 9), (3, 9)}:
        return "#"
    if (x, y) == (2, 8):
        return "+"
    return "."


BEREKET = mirror4(grid(11, 11, _bereket_q))


# Sandık (chest) — a dowry chest with a diamond lock.
SANDIK = mirror([
    "..########",
    ".#........",
    "#..+...+..",
    "#.........",
    "##########",
    "#........#",
    "#.......#+",
    "#........#",
    "#.........",
    "##########",
    ".##.......",
])


# Su yolu (running water) — the border. One tile, repeated along a strip.
def _su(x, y, p=12):
    t = x % p
    tri = t if t < p // 2 else p - t       # 0..6..0
    row = 1 + tri * 4 // (p // 2)          # 1..5
    if y in (row, row + 1) and 0 <= y < 7:
        return "#"
    if t == 0 and y == 5:
        return "+"
    if t == p // 2 and y == 1:
        return "+"
    return "."


SU = grid(12, 7, _su)


MOTIFS = {
    "goz": GOZ,
    "kus": KUS,
    "koc": KOC,
    "bereket": BEREKET,
    "el": EL,
    "agac": AGAC,
    "bukagi": BUKAGI,
    "sandik": SANDIK,
    "su": SU,
}


def paths(rows):
    """{char: svg path data} with one rectangle per run of knots."""
    out = {}
    for y, row in enumerate(rows):
        x = 0
        while x < len(row):
            ch = row[x]
            if ch in "#+":
                start = x
                while x < len(row) and row[x] == ch:
                    x += 1
                out.setdefault(ch, []).append(f"M{start} {y}h{x - start}v1h-{x - start}z")
            else:
                x += 1
    return {k: "".join(v) for k, v in out.items()}


def size(rows):
    return len(rows[0]), len(rows)


def symbol(name, rows):
    w, h = size(rows)
    p = paths(rows)
    body = ""
    if "#" in p:
        body += f'<path class="k1" d="{p["#"]}"/>'
    if "+" in p:
        body += f'<path class="k2" d="{p["+"]}"/>'
    return f'<symbol id="m-{name}" viewBox="0 0 {w} {h}">{body}</symbol>'


def sprite():
    return ('<svg class="sprite" aria-hidden="true" width="0" height="0" '
            'shape-rendering="crispEdges">'
            + "".join(symbol(n, r) for n, r in MOTIFS.items()) + "</svg>")


def use(name, cls="motif", label=None):
    """An inline motif. Decorative unless a label is given."""
    w, h = size(MOTIFS[name])
    a11y = f'role="img" aria-label="{label}"' if label else 'aria-hidden="true"'
    return (f'<svg class="{cls}" viewBox="0 0 {w} {h}" style="--w:{w};--h:{h}" '
            f'shape-rendering="crispEdges" {a11y}><use href="#m-{name}"/></svg>')


def data_uri(name, c1, c2):
    """The motif as a standalone SVG data URI (for CSS backgrounds such as the border)."""
    rows = MOTIFS[name]
    w, h = size(rows)
    p = paths(rows)
    body = f"<path fill='{c1}' d='{p.get('#', '')}'/>"
    if "+" in p:
        body += f"<path fill='{c2}' d='{p['+']}'/>"
    svg = (f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {w} {h}' "
           f"shape-rendering='crispEdges'>{body}</svg>")
    return "url(\"data:image/svg+xml," + svg.replace("#", "%23").replace('"', "'") + "\")"


if __name__ == "__main__":
    for n, r in MOTIFS.items():
        print(n, size(r))
        print("\n".join(r).replace(".", " "))
        print()
