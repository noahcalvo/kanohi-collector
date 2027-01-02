"""Draws the proposals for the map of Mata Nui, for map.html. One pixel of a file is one cell.

python3 map-art.py <folder>   needs Pillow. The same drawings come out every time.
"""
import math, os, random, sys
from PIL import Image

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
REGIONS = ["ta", "ga", "le", "po", "ko", "onu"]


def rgb(h, a=255):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (a,)


class Layer:
    def __init__(self, w, h):
        self.im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        self.px = self.im.load()
        self.w, self.h = w, h

    def put(self, x, y, c, a=255):
        x, y = int(x), int(y)
        if 0 <= x < self.w and 0 <= y < self.h:
            c = rgb(c, a) if isinstance(c, str) else c
            if a < 255 and self.px[x, y][3]:
                o, k = self.px[x, y], a / 255
                c = tuple(round(o[i] + (c[i] - o[i]) * k) for i in range(3)) + (max(o[3], a),)
            self.px[x, y] = c

    def rect(self, x, y, w, h, c, a=255):
        for j in range(h):
            for i in range(w):
                self.put(x + i, y + j, c, a)

    def oval(self, cx, cy, rx, ry, c, a=255):
        for y in range(int(cy - ry), int(cy + ry) + 1):
            for x in range(int(cx - rx), int(cx + rx) + 1):
                if ((x - cx) / (rx + .3)) ** 2 + ((y - cy) / (ry + .3)) ** 2 <= 1:
                    self.put(x, y, c, a)

    def sprite(self, x, y, rows, pal):
        """x is the middle and y the bottom row. Returns where each letter landed."""
        rows = rows.strip("\n").split("\n")
        x0, y0 = int(x - max(map(len, rows)) // 2), int(y - len(rows) + 1)
        at = {}
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch in ". ":
                    continue
                self.put(x0 + i, y0 + j, pal[ch])
                at.setdefault(ch, []).append((x0 + i, y0 + j))
        return at

    def save(self, name):
        self.im.save(f"{OUT}/{name}.png", optimize=True)


def noise(seed, scale):
    r = random.Random(seed)
    grid = {}

    def g(i, j):
        if (i, j) not in grid:
            grid[(i, j)] = random.Random(f"{seed}/{i}/{j}").random()
        return grid[(i, j)]

    def at(x, y):
        x, y = x / scale, y / scale
        i, j = math.floor(x), math.floor(y)
        fx, fy = x - i, y - j
        fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
        return ((g(i, j) * (1 - fx) + g(i + 1, j) * fx) * (1 - fy)
                + (g(i, j + 1) * (1 - fx) + g(i + 1, j + 1) * fx) * fy)
    return at


# Light to dark. The greens, sand and sea are close to public/story/island.png.
GROUND = {
    "ta": ["#a4685c", "#8f564e", "#7a4743"],
    "ga": ["#a9d6a0", "#93c990", "#7dbb86"],
    "le": ["#7dbb5e", "#69ab52", "#579a49"],
    "po": ["#f0d9a6", "#e6c98e", "#d9b678"],
    "ko": ["#ffffff", "#eef5fb", "#dce9f5"],
    "onu": ["#a59a94", "#92867f", "#7e736e"],
}
CLIFF = {"ta": "#5c3434", "ga": "#5c9a72", "le": "#3f7a3b", "po": "#b58f58", "ko": "#a9c3dc", "onu": "#5b524f"}
WARM, HOT = "#ffd75e", "#fff6c2"


# ---- Things that stand on the land ----

def peak(L, x, y, h, half, tones, snow=0.0, seed=0, flat=0):
    """A mountain with light from the left. `snow` is how far down it goes."""
    r = random.Random(seed)
    ridge = 0
    for j in range(h):
        w = flat + (half - flat) * (j / h) ** 0.92
        ridge += r.choice([-1, 0, 0, 0, 1]) if j > 2 else 0
        ridge = max(-w * .35, min(w * .45, ridge))
        l, rr = int(-w + r.random()), int(w - r.random())
        for i in range(l, rr + 1):
            c = tones[0] if i < ridge - w * .45 else tones[1] if i < ridge else tones[2]
            line = snow * h + ((i * 7 + seed) % 5) - 2
            if j < line:
                c = "#ffffff" if i < ridge else "#cfe0f0"
            L.put(x + i, y - h + 1 + j, c)


def tree(L, x, y, dark=False, big=False):
    p = {"a": "#8fce66", "b": "#5aa548", "c": "#3b7f3c", "t": "#6b4a30"}
    if dark:
        p.update(a="#6db653", b="#468f41", c="#2f6c36")
    L.sprite(x, y, """
..aab..
.aabbb.
aabbbcc
abbbbcc
.bbccc.
...t...
...t...""" if big else """
.aab.
aabbc
abbcc
.bcc.
..t..""", p)


def palm(L, x, y):
    L.sprite(x, y, """
.gg.gg.
g.ghg.g
..gtg..
...t...
..t....""", {"g": "#4f9f57", "h": "#7cc46c", "t": "#8a6540"})


def pine(L, x, y):
    L.sprite(x, y, """
..s..
.sgg.
.ggG.
sggGG
..t..""", {"s": "#ffffff", "g": "#7fa9b0", "G": "#5f8b97", "t": "#6b5a50"})


def mesa(L, x, y, w, h, seed=0):
    r = random.Random(seed)
    for j in range(h):
        wob = r.choice([0, 0, 1])
        for i in range(w - wob):
            k = i / w
            c = "#d9ab6b" if k < .4 else "#c4935a" if k < .75 else "#a67846"
            if j % 3 == 2:
                c = "#cf9f61" if k < .4 else "#b3834e" if k < .75 else "#96693d"
            L.put(x - w // 2 + i, y - h + 1 + j, c)
    L.oval(x - .5, y - h, w / 2 - .5, 1, "#f4deae")


def rock(L, x, y, c=("#cfa870", "#a67846")):
    L.sprite(x, y, ".aa.\naabb\nabbb", {"a": c[0], "b": c[1]})


# ---- The villages. `w` is a window: dark by day, and lit once both friends have all six. ----

TA = """
.....k.......k.....
....kkd.....kkd....
....kwd.....kwd....
.kk.kkdkkkkkkkd.kk.
kkkdkkdkkkkkkkdkkkd
kwkdkkdkwkkkwkdkwkd
kkkdkkdkkkggkkdkkkd
kkkdkkdkkkggkkdkkkd
"""
TA_P = {"k": "#6f5a5e", "d": "#4a393f", "w": "#2c2027", "g": "#2c2027"}
GA_HUT = """
...h...
..hbb..
.hbbbB.
hbbbbBB
.cwcwC.
.cccCC.
"""
GA_P = {"h": "#8fd3f5", "b": "#4aa3dc", "B": "#2f7fb8", "c": "#f0e3c0", "C": "#cdb98c", "w": "#41606f"}
LE_HUT = """
...l...
..lgg..
.lgggG.
lggggGG
.cwcwC.
ppppppp
...t...
...t...
...tT..
...tT..
"""
LE_P = {"l": "#c3e86a", "g": "#7fbf3f", "G": "#558f2f", "c": "#d9b77e", "C": "#b08a55", "w": "#3f3a26",
        "p": "#8a6540", "t": "#7b5636", "T": "#5c3f28"}
PO_HUT = """
..aaa..
.aaabb.
aaaabbb
awabwbb
aaaggbb
aaaggbb
"""
PO_P = {"a": "#e9c78d", "b": "#bd915a", "w": "#5c4027", "g": "#5c4027"}
PO_GATE = """
aab....aab
.ab....ab.
aabbbbbaab
.ab....ab.
.ab....ab.
.ab....ab.
aabb..aabb
"""
KO = """
.......i.......
......iiI......
..i...iiI...i..
.iiI..iwI..iiI.
.iiI.iiiII.iiI.
.iwIiiiiIIIiwI.
.iiIiwiiIwIiiI.
.iiIiiiggIIiiI.
iiiIiiiggIIiiII
"""
KO_P = {"i": "#cfe8f8", "I": "#86b4d8", "w": "#46688a", "g": "#46688a"}
ONU = """
....aaaaaaaaa....
..aaaaabbbbbbbb..
.aaabbkkkkkkbbbb.
aaabkkkkkkkkkkbbc
aabkwkkkkkkkwkkbc
abbkkkkwkkkkkkkcc
abbkpkkkkkkkpkkcc
abbkpkkwwkkkpkkcc
"""
ONU_P = {"a": "#a79c96", "b": "#7f746f", "c": "#5f5653", "k": "#2b2628", "w": "#4b4448", "p": "#94704a"}

GLOW = {"ta": "#ffb03a", "ga": "#ffe07a", "le": "#ffe36b", "po": "#ffcf6a", "ko": "#ffe9a0", "onu": "#d9f27c"}


def light(L, spots, color, houses, r=3):
    """Halos on the ground, never on the houses, and the lights over them."""
    for x, y in spots:
        for j in range(-r, r + 1):
            for i in range(-r, r + 1):
                d = math.hypot(i, j)
                if 0 < d <= r + .2 and (x + i, y + j) not in houses and L.px[min(max(x + i, 0), L.w - 1), min(max(y + j, 0), L.h - 1)][3] < 150:
                    L.put(x + i, y + j, color, int(150 * (1 - d / (r + 1))))
    for x, y in spots:
        for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            L.put(x + i, y + j, WARM, 170)
    for x, y in spots:
        L.put(x, y, HOT)


def lamp(D, spots, x, y, post="#5c4a3c"):
    D.put(x, y, post); D.put(x, y - 1, post)
    spots.append((x, y - 2))


def village(r, x, y, B, T, U, L):
    """Base, the Toa's detail, the Turaga's detail and the lights, each on its own layer."""
    spots, extra = [], []
    under, B = B, Layer(B.w, B.h)
    if r == "ta":
        B.oval(x, y, 14, 4, "#d8481c"); B.oval(x, y, 13, 3, "#f57a24"); B.oval(x - 1, y + 1, 9, 1, "#ffb648")
        B.oval(x, y - 1, 10.5, 2, "#5a4348")
        spots = B.sprite(x, y - 1, TA, TA_P)
        gate, spots = spots["g"], spots["w"]
        for i in (-1, 0):                                   # the way in
            B.put(x + i + 1, y, "#7d6468"); B.put(x + i + 1, y + 1, "#7d6468"); B.put(x + i + 1, y + 2, "#7d6468")
        # Tahu: the board that you rode across the lava.
        T.sprite(x + 4, y + 9, "......rr\n....rrRy\n..rrRRy.\nrrRRyy..\nyyyy....", {"r": "#ff5a3c", "R": "#c4141c", "y": "#ffe79a"})
        # Vakama: his fire, which gives no smoke.
        U.sprite(x - 11, y + 4, "...o...\n..oo...\n..oyo..\n.oyyoo.\n.oywyo.\n.oywyo.\n.sssss.\nsssssss", {
            "o": "#ff8a1e", "y": "#ffd34d", "w": "#fff6c2", "s": "#59474c"})
        spots += gate[:2]
        for i in (-6, 6, -3, 4):
            extra.append((x + i, y + 1))
    if r == "ga":
        for hx, hy in ((-8, 0), (1, 3), (9, -2)):
            B.oval(x + hx, y + hy, 5, 1.4, "#3f8f5a"); B.oval(x + hx, y + hy - .4, 4.4, 1, "#6cba6b")
            spots += B.sprite(x + hx, y + hy - 1, GA_HUT, GA_P)["w"]
        for a, b in ((-3, 1), (-2, 1), (5, 1), (6, 0)):
            B.put(x + a, y + b, "#b08a55")
        # Gali: a wave that stands still.
        T.sprite(x + 13, y + 9, "..wwww...\n.wbbbbw..\nwbb..wbb.\nbbB....w.\nbbB......\nbbBB...bb\nbbbBBBbbb", {
            "w": "#ffffff", "b": "#3f8fe0", "B": "#2260b8"})
        # Nokama: the wall she reads.
        U.sprite(x - 11, y + 7, ".ppppp.\nppmpmpq\npmppmpq\nppmmppq\npmppmpq\npppppqq", {
            "p": "#a9c4d0", "q": "#6f93a6", "m": "#2f6f96"})
        extra = [(x - 13, y + 1), (x - 4, y + 4), (x + 6, y + 5), (x + 14, y)]
    if r == "le":
        for hx, hy in ((-9, 0), (8, 1), (0, 4)):
            tree(B, x + hx - 4, y + hy, True, True); tree(B, x + hx + 4, y + hy, True, True)
        for hx, hy in ((-8, -1), (8, 0), (0, 3)):
            spots += B.sprite(x + hx, y + hy, LE_HUT, LE_P)["w"]
        # Lewa: vines between the houses, and a swing.
        for i, d in enumerate((0, 1, 2, 2, 3, 3, 2, 2, 1, 0)):
            T.put(x - 4 + i, y - 9 + d, "#2f8a3a")
        T.sprite(x, y - 2, "g..g\ng..g\ng..g\nssss", {"g": "#d8e8a0", "s": "#c98f4e"})
        # Matau: the lookout at the top of the tallest tree.
        U.sprite(x + 14, y + 1, """
....tll.
....tlll
....t...
..aabb..
.aabbbb.
aabbbbcc
.pppppp.
..abbc..
.aabbcc.
aabbbccc
.bbbccc.
...tT...
...tT...
...tT...
...tT...
...tT...""", {"a": "#9ad85e", "b": "#5aa548", "c": "#2f6c36", "t": "#7b5636", "T": "#5c3f28", "l": "#c9f25c", "p": "#8a6540"})
        extra = [(x - 12, y - 6), (x - 4, y - 5), (x + 4, y - 5), (x + 12, y - 4), (x - 5, y + 2), (x + 5, y + 2)]
    if r == "po":
        B.oval(x, y, 14, 3, "#f4e2b6")
        spots += B.sprite(x - 9, y, PO_HUT, PO_P)["w"]
        spots += B.sprite(x + 10, y, PO_HUT, PO_P)["w"]
        B.sprite(x + 1, y + 2, PO_GATE, PO_P)
        # Pohatu: a boulder, and how far it rolled.
        for i in range(0, 8, 2):
            T.put(x + 3 + i, y + 5 - i // 4, "#a67846"); T.put(x + 3 + i, y + 6 - i // 4, "#c4935a")
        T.sprite(x + 14, y + 6, "..aaa.\n.aaabb\naaabbb\naabbbc\n.bbbc.", {"a": "#c08a55", "b": "#8d5a30", "c": "#673d1e"})
        # Onewa: the stone he was carving.
        U.sprite(x - 11, y + 8, ".aaaab.\naaaaabb\nadabdbb\naaacabb\naaacabb\naddddbb\n.aaabb.\nssssssS", {
            "a": "#f4dcaa", "b": "#c39a62", "c": "#b98a52", "d": "#6b4a2a", "s": "#b98f5e", "S": "#8f6742"})
        extra = [(x - 5, y + 2), (x + 7, y + 2), (x - 14, y + 2)]; spots += [(x - 3, y - 5), (x + 4, y - 5)]
    if r == "ko":
        B.oval(x, y, 11, 2, "#ffffff")
        s = B.sprite(x, y, KO, KO_P)
        spots = s["w"] + s["g"][:2]
        # Kopaka: footprints, two pairs side by side.
        for i in range(5):
            for d in (0, 4):
                T.put(x + 2 + i * 2 + d, y + 3 + i, "#5b86b5"); T.put(x + 3 + i * 2 + d, y + 3 + i, "#93b8da")
        # Nuju: a needle of ice, and the star he watches from it.
        U.sprite(x - 11, y + 2, "...s...\n...s...\n.sswss.\n...s...\n...s...\n.......\n...i...\n..iiI..\n..iiI..\n..iiI..\n.iiiII.\n.iiiII.\niiiiIII", {
            "s": "#3f7fd0", "w": "#ffffff", "i": "#b9dcf4", "I": "#6d9fc9"})
        extra = [(x - 8, y + 1), (x + 8, y + 1), (x - 3, y + 2), (x + 3, y + 2)]
    if r == "onu":
        s = B.sprite(x, y, ONU, ONU_P)
        spots = s["w"]
        B.oval(x, y + 1, 6, 1, "#b9aca4")
        # Onua: the tunnel that's wide enough for two.
        T.sprite(x + 13, y, "..aaaaaa..\n.akkkkkkb.\nakkkkkkkkb\nakkkkkkkkb\nakkkkkkkkb", {"a": "#8c807a", "b": "#544b49", "k": "#141216"})
        for i in range(10):
            T.put(x + 8 + i, y + 1, "#6b5038" if i % 2 else "#8a6a4a")
        # Whenua: a shelf of old things, by the lamps.
        U.sprite(x - 9, y + 6, "a.bb.c.\naabbcc.\nttttttt\nt.d.eet\ntdd.eet\nttttttt\nt.....t", {
            "a": "#d5b46c", "b": "#6fb0a8", "c": "#c77d62", "d": "#8fb7da", "e": "#c9cfd8", "t": "#5c3f28"})
        extra = [(x - 3, y + 2), (x + 3, y + 2), (x - 5, y - 1), (x + 5, y - 1)]
    for a, b in extra:
        if r in ("ga", "le"):
            spots.append((a, b))
        else:
            lamp(L, spots, a, b + 1)
    houses = {(i, j) for j in range(B.h) for i in range(B.w) if B.px[i, j][3]}
    if r in ("ta", "po", "ko", "ga"):               # what's flat may catch the light
        houses = {(i, j) for i, j in houses if j < y - (-1 if r == "ga" else 1)}
    under.im.alpha_composite(B.im); under.px = under.im.load()
    # Light on the ground, or on the water, then the lights themselves.
    rx, ry = {"ga": (17, 7), "le": (16, 7), "ko": (13, 5)}.get(r, (16, 6))
    G = Layer(L.w, L.h)
    for j in range(-ry, ry + 1):
        for i in range(-rx, rx + 1):
            d = math.hypot(i / rx, j / ry)
            if d < 1 and (x + i, y + 1 + j) not in houses:
                G.put(x + i, y + 1 + j, GLOW[r], int(190 * (1 - d)))
    G.im.alpha_composite(L.im); L.im = G.im; L.px = L.im.load()
    light(L, spots, GLOW[r], houses)
    if r == "ga":
        for a, b in extra + [(x - 9, y + 2), (x + 1, y + 6), (x + 9, y + 1)]:
            for k in (2, 4, 6):
                L.put(a, b + k, WARM, 230 - k * 22)


# ---- A1-a: the island from above ----

W, H = 116, 152
COAST = [(22, 24), (30, 17), (40, 19), (50, 12), (62, 15), (72, 12), (80, 6), (86, 2), (90, 6), (87, 15), (82, 23),
         (80, 31), (73, 36), (70, 42), (73, 49), (81, 50), (89, 46), (97, 50), (103, 58), (102, 68), (105, 77), (100, 88),
         (93, 96), (90, 106), (82, 113), (76, 122), (72, 132), (66, 141), (59, 145), (54, 138), (55, 129), (48, 123),
         (40, 118), (32, 109), (24, 102), (20, 92), (14, 84), (16, 74), (10, 65), (14, 54), (11, 44), (17, 36), (15, 29)]
SEEDS = {"po": [(60, 24), (78, 18)], "onu": [(26, 34), (18, 30)], "ko": [(36, 68), (24, 72), (46, 60)],
         "ga": [(84, 46), (76, 50), (96, 56)], "ta": [(84, 82), (74, 74)], "le": [(52, 110), (64, 124), (36, 104)]}
VILLAGES = {"po": (57, 34), "onu": (26, 43), "ko": (35, 78), "ga": (87, 39), "ta": (84, 90), "le": (54, 116)}


def inside(x, y, poly):
    hit = False
    for i in range(len(poly)):
        (x1, y1), (x2, y2) = poly[i - 1], poly[i]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            hit = not hit
    return hit


def island():
    nx, ny, tone, fine = noise("x", 7), noise("y", 7), noise("tone", 8), noise("fine", 2.5)
    land = {}
    for y in range(H):
        for x in range(W):
            wx, wy = x + (nx(x, y) - .5) * 7, y + (ny(x, y) - .5) * 7
            if inside(wx, wy, COAST):
                land[(x, y)] = min(SEEDS, key=lambda r: min(math.hypot(wx - a, (wy - b) * 1.05) for a, b in SEEDS[r]))
    dist = {}
    ring = [p for p in land]
    for p in ring:
        dist[p] = 0
    for d in range(1, 15):
        nxt = []
        for x, y in ring:
            for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if q not in dist:
                    dist[q] = d; nxt.append(q)
        ring = nxt
    B = Layer(W, H)
    # Keep the island and its overlays in their original coordinates. The outer
    # water continues underneath for a few cells so scaled layers meet cleanly.
    pad = 14
    sea = Layer(W + 2 * pad, H + 2 * pad)
    # The bay is wide enough for a village.
    for x in range(W + pad):
        for y in range(H):
            far = math.hypot((x - 90) / 22, (y - 40) / 16)
            if (x, y) not in land and far < 1.35:
                dist[(x, y)] = min(dist.get((x, y), 99), 5 if far < .95 else 7 if far < 1.12 else 10 if far < 1.25 else 13)
    for (x, y), d in dist.items():
        if d == 0:
            continue
        d2 = d + (fine(x, y) - .5) * 2
        if d2 < 2: color = "#c9f0f3"
        elif d2 < 5: color = "#9fdaec"
        elif d2 < 9: color = "#84c8e8"
        elif d2 < 12 or (x + y) % 2 == 0 and d2 < 14: color = "#a9d9ef"
        else: continue
        B.put(x, y, color)
        if x < 2 or x >= W - 2 or y < 2 or y >= H - 2:
            sea.put(x + pad, y + pad, color)
    sea.save("sea")
    for (x, y), r in land.items():
        t = tone(x, y) * .7 + fine(x, y) * .3
        B.put(x, y, GROUND[r][0 if t < .42 else 1 if t < .62 else 2])
        near = min((dist.get(q, 1) if dist.get(q, 1) else 9) for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1), (x, y + 2)))
        if near == 1 and r in ("ga", "le", "po"):
            B.put(x, y, "#f6e6bb")
        if near == 1 and r == "ta":
            B.put(x, y, "#5e4546")
    for (x, y), r in land.items():
        if (x, y + 1) not in land:
            B.put(x, y + 1, CLIFF[r]); B.put(x, y + 2, CLIFF[r]) if (x, y + 2) not in land else None
            if (x, y + 3) not in land:
                B.put(x, y + 3, "#e9fbfb")
    # Lava, from the crater to the lake by the village, and on to the sea.
    flow = [(75, 72), (76, 76), (79, 80), (82, 84), (85, 88), (90, 92), (95, 93), (99, 90)]
    for (x1, y1), (x2, y2) in zip(flow, flow[1:]):
        for k in range(9):
            x, y = x1 + (x2 - x1) * k / 8, y1 + (y2 - y1) * k / 8
            B.put(x, y, "#ffb648"); B.put(x + 1, y, "#f57a24"); B.put(x - 1, y, "#d8481c")
    # A stream, from the snow to the bay.
    for k in range(40):
        x, y = 47 + k * .6, 60 - k * .3 + math.sin(k / 4) * 1.6
        if (int(x), int(y)) in land:
            B.put(x, y, "#6fc0e6"); B.put(x, y + 1, "#8fd3ef")

    things = []
    owner = {}

    def add(y, f, region=None):
        def drawn():
            before = B.im.copy().load() if region else None
            f()
            for p in land if region else ():
                if before[p] != B.px[p]:
                    owner[p] = region
        things.append((y, len(things), drawn))
    KOT = ["#f4f9fd", "#cfe0ef", "#9db9d4"]
    for x, y, h, w in ((22, 62, 14, 8), (34, 60, 22, 12), (46, 66, 18, 10), (21, 76, 13, 8), (50, 76, 13, 8), (17, 88, 9, 6), (44, 90, 10, 7)):
        add(y, lambda x=x, y=y, h=h, w=w: peak(B, x, y, h, w, KOT, .5, x), "ko")

    def volcano():
        peak(B, 74, 76, 22, 17, ["#a8695a", "#8a5049", "#643a3a"], 0, 5, 4)
        B.oval(74, 55, 4, 1, "#3d2527"); B.oval(74, 55, 3, .6, "#ffb648")
        for j, i in enumerate((0, 0, 1, 1, 0, 1, 2, 2, 3, 3, 3, 4, 4, 5, 5, 4, 4, 3, 3)):
            B.put(75 + i, 56 + j, "#ff9a35"); B.put(76 + i, 56 + j, "#d8481c")
    add(76, volcano, "ta")
    for x, y, w, h in ((44, 22, 9, 6), (70, 21, 11, 8), (81, 15, 6, 6), (76, 31, 8, 5), (45, 41, 7, 5), (62, 44, 8, 5)):
        add(y, lambda x=x, y=y, w=w, h=h: mesa(B, x, y, w, h, x))
    for x, y, h, w in ((18, 38, 8, 7), (36, 29, 9, 8), (25, 28, 7, 6), (43, 50, 7, 6)):
        add(y, lambda x=x, y=y, h=h, w=w: peak(B, x, y, h, w, ["#b3a8a1", "#8c817b", "#655b58"], 0, x))
    for x, y in ((94, 74), (97, 82), (64, 82), (69, 92), (93, 100), (73, 99)):
        add(y, lambda x=x, y=y: rock(B, x, y, ("#8d6460", "#563537")))
    for x, y in ((79, 53), (98, 58), (90, 57), (84, 58), (100, 65)):
        add(y, lambda x=x, y=y: palm(B, x, y))
    for x, y in ((29, 88), (38, 90), (24, 94), (53, 84), (14, 68)):
        add(y, lambda x=x, y=y: pine(B, x, y))
    r = random.Random(4)
    vx, vy = VILLAGES["le"]
    for x in range(20, 96, 5):
        for y in range(94, 144, 4):
            a, b = x + r.randint(-1, 1), y + r.randint(-1, 1)
            if all(land.get((a + i, b + j)) == "le" for i in (-3, 3) for j in (-3, 1)) and not (abs(a - vx) < 17 and -16 < b - vy < 7):
                add(b, lambda a=a, b=b, k=r.random() < .4, g=r.random() < .5: tree(B, a, b, k, g))
    for _, _, f in sorted(things, key=lambda t: t[:2]):
        f()
    over(B, "a", VILLAGES)
    # Around the region that's chosen.
    for r in REGIONS:
        E = Layer(W, H)
        mine = {p for p, k in land.items() if owner.get(p, k) == r}
        if r == "ga":
            mine |= {(x, y) for y in range(H) for x in range(W) if ((x - 91) / 21) ** 2 + ((y - 37) / 17) ** 2 < 1 and land.get((x, y), "ga") == "ga"}
            # Include the shallows between the oval bay and the beach west of Ga-Koro.
            vx, vy = VILLAGES["ga"]
            mine.update((x, y) for y in range(vy, 50) for x in range(67, vx) if (x, y) not in land)
        for x, y in mine:
            if any(q not in mine for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))):
                E.put(x, y, "#ffffff")
                for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if q not in mine:
                        E.put(*q, "#0f3a5c", 215)
        E.save(f"a-edge-{r}")


def over(B, name, places):
    """The villages of one drawing, and every layer that can come on top of it."""
    for r in REGIONS:
        T, U, L = (Layer(B.w, B.h) for _ in range(3))
        village(r, *places[r], B, T, U, L)
        T.save(f"{name}-{r}-toa"); U.save(f"{name}-{r}-turaga"); L.save(f"{name}-{r}-lit")
    B.save(f"{name}-base")


# ---- A1-b: the island from your boat ----

def from_the_sea():
    B = Layer(W, H)
    sky = ["#dff1fb", "#e6f4fb", "#eef7fa", "#f6f8f2", "#fdf5e3"]
    for y in range(H):
        for x in range(W):
            k = y / 18
            i = min(int(k + (.5 if (x + y) % 2 else 0) * (1 if k % 1 > .6 else 0)), 4)
            B.put(x, y, sky[i])
    for cx, cy, r in ((14, 12, 4), (21, 11, 6), (30, 13, 4), (96, 8, 3), (102, 7, 5), (109, 9, 3)):
        B.oval(cx, cy, r, r * .4, "#ffffff")
    KOT = ["#f7fbfe", "#d3e3f1", "#a5bfd8"]
    for x, y, h, w in ((12, 66, 34, 20), (58, 64, 36, 22), (34, 68, 58, 30)):
        peak(B, x, y, h, w, KOT, .55, x)
    peak(B, 89, 78, 48, 32, ["#ab6f60", "#8d554d", "#693f3f"], 0, 9, 5)
    B.oval(89, 31, 5, 1, "#3d2527"); B.oval(89, 31, 4, .6, "#ffb648")
    x = 90
    r = random.Random(3)
    for y in range(32, 72):
        x += r.choice([0, 0, 0, 1, -1]) if y % 3 == 0 else 0
        B.put(x, y, "#ffb648"); B.put(x + 1, y, "#f0661f")
    for i, j, q in ((1, -5, 2), (4, -9, 3), (9, -13, 3.6), (15, -16, 3)):
        B.oval(89 + i, 31 + j, q, q * .6, "#ffffff", 190)
    n = noise("sea", 9)

    def hill(top, amp, tones, seed, x0=0, x1=W, to=H):
        m = noise(seed, 13)
        for x in range(x0, x1):
            edge = 1 - min(1, min(x - x0 + 1, x1 - x) / 8) if (x0 > 0 or x1 < W) else 0
            y0 = int(top + (m(x, 3) - .5) * amp + edge * 7)
            for y in range(y0, to):
                t = n(x * 1.3, y * 2)
                B.put(x, y, tones[0] if y < y0 + 2 else tones[1] if t < .55 else tones[2])
    hill(66, 6, GROUND["ko"], "k", 0, 66, 90)
    hill(76, 5, GROUND["ta"], "t", 58, W, 100)
    hill(84, 6, GROUND["po"], "p", 0, 62, 112)
    for x, y, w, h in ((7, 90, 12, 14), (49, 92, 11, 12), (38, 88, 7, 7)):
        mesa(B, x, y, w, h, x)
    hill(96, 5, GROUND["onu"], "o", 48, W, 120)
    peak(B, 104, 104, 13, 12, ["#b3a8a1", "#8c817b", "#655b58"], 0, 2)
    hill(112, 7, GROUND["le"], "l", 0, W, 132)
    r = random.Random(8)
    for y in (110, 113, 117, 121):
        for x in range(2, W, 6):
            if not (22 < x < 58 and y > 108) and (y > 111 or x < 48):
                tree(B, x + r.randint(-1, 2), y + r.randint(0, 2), r.random() < .45, r.random() < .6)
    for y in range(124, H):
        for x in range(W):
            shore = 126 + (n(x, 1) - .5) * 5
            if y >= shore:
                d = y - shore
                c = "#f6e6bb" if d < 3 else "#e4fafa" if d < 4 else "#aee3ef" if d < 9 else "#86cbe8" if d < 17 else "#6fbce0"
                if d > 6 and (x * 3 + y * 5) % 23 < 4 and y % 3 == 0:
                    c = "#c9eef6"
                B.put(x, y, c)
    for x, y in ((8, 128), (106, 128), (15, 130), (98, 129)):
        palm(B, x, y)
    over(B, "b", {"ko": (34, 74), "ta": (88, 86), "po": (25, 98), "onu": (76, 109), "le": (40, 124), "ga": (72, 140)})


# ---- A1-c: six places in the mist ----

CW, CH = 54, 46


def places():
    for r in REGIONS:
        B = Layer(CW, CH)
        n = noise("c" + r, 6)
        for y in range(CH):
            for x in range(CW):
                d = math.hypot((x - 26.5) / 26.5, (y - 27) / 18) + (n(x, y) - .5) * .22
                if d < .82 or d < .98 and (x + y) % 2 == 0:
                    t = n(x + 40, y * 1.4)
                    water = r == "ga"
                    tones = ["#a9e0ee", "#8fd2ea", "#7cc5e4"] if water else GROUND[r]
                    if y > 14:
                        B.put(x, y, tones[0 if t < .42 else 1 if t < .62 else 2])
        if r == "ta":
            peak(B, 27, 26, 21, 19, ["#a8695a", "#8a5049", "#643a3a"], 0, 5, 4)
            B.oval(27, 6, 4, 1, "#3d2527"); B.oval(27, 6, 3, .6, "#ffb648")
            for j in range(19): B.put(28 + j // 5, 7 + j, "#ff9a35"); B.put(29 + j // 5, 7 + j, "#d8481c")
        if r == "ga":
            B.oval(27, 17, 20, 3, "#93c990"); B.oval(27, 19, 18, 1, "#f6e6bb")
            for x in (10, 17, 40, 46): palm(B, x, 18)
        if r == "le":
            for x in range(5, 52, 6): tree(B, x, 19 + x % 3, x % 4 == 1, True)
            for x in range(8, 50, 7): tree(B, x, 23 + x % 2, x % 3 == 1, True)
        if r == "po":
            for x, w, h in ((11, 11, 13), (27, 12, 9), (43, 13, 15)): mesa(B, x, 23, w, h, x)
        if r == "ko":
            for x, h, w in ((12, 16, 11), (43, 14, 11), (28, 23, 15)): peak(B, x, 25, h, w, ["#f4f9fd", "#cfe0ef", "#9db9d4"], .5, x)
        if r == "onu":
            for x, h, w in ((12, 11, 11), (42, 12, 12), (27, 15, 14)): peak(B, x, 25, h, w, ["#b3a8a1", "#8c817b", "#655b58"], 0, x)
        T, U, L = (Layer(CW, CH) for _ in range(3))
        village(r, 27, 32, B, T, U, L)
        for N, k in ((B, "base"), (T, "toa"), (U, "turaga"), (L, "lit")):
            N.save(f"c-{r}-{k}")


# ---- A4: beside the pack. A still picture, and one part that moves ----

def beside():
    for r in REGIONS:
        S, M = Layer(28, 20), Layer(28, 20)
        if r == "ga":
            S.oval(13.5, 16, 13, 2.6, "#9fdaec"); S.oval(13.5, 16.5, 10, 1.6, "#6fbce0")
            for x, y in ((5, 16), (12, 17), (20, 16)): S.rect(x, y, 4, 1, "#d8f4f8")
            for x, h, c in ((6, 9, "#5aa548"), (8, 13, "#3f8f3f"), (10, 10, "#6dbb55"), (18, 12, "#3f8f3f"), (20, 8, "#6dbb55")):
                M.rect(x, 16 - h, 1, h, c)
                if h > 9: M.rect(x - 0, 16 - h - 2, 1, 4, "#8a5a34"); M.rect(x + 1, 16 - h - 1, 1, 3, "#a9713f")
            M.sprite(12, 16, "...g\n..g.\n.g..\ng...", {"g": "#6dbb55"}); M.sprite(16, 16, "g...\n.g..\n..g.\n...g", {"g": "#5aa548"})
        if r == "ta":
            S.oval(13.5, 16, 13, 2.6, "#5e4546"); S.oval(13.5, 16, 9, 1.4, "#d8481c"); S.oval(13.5, 16, 6.5, .7, "#ffb648")
            rock(S, 5, 16, ("#8d6460", "#563537")); rock(S, 22, 17, ("#8d6460", "#563537"))
            for x, y, c in ((9, 11, "#ff8a1e"), (13, 7, "#ffb648"), (17, 10, "#ff5a2c"), (15, 3, "#ffb648"), (11, 4, "#ff8a1e"), (19, 5, "#ffb648")):
                M.put(x, y, c); M.put(x, y + 1, c, 130)
        if r == "le":
            S.oval(13.5, 17, 13, 1.8, "#69ab52"); tree(S, 5, 17, True, True); tree(S, 23, 17, False, True)
            S.rect(4, 3, 20, 1, "#3f7a3b"); S.rect(2, 2, 6, 2, "#5aa548"); S.rect(20, 2, 6, 2, "#5aa548")
            for y in range(4, 12): M.put(13 + (y % 4 == 1), y, "#3f8f3f")
            M.sprite(13, 13, ".aab.\naabbc\nabbcc\n.bcc.\n..c..", {"a": "#c3e86a", "b": "#7fbf3f", "c": "#558f2f"})
        if r == "po":
            S.oval(13.5, 17, 13, 1.8, "#e6c98e"); mesa(S, 9, 17, 9, 10, 3); rock(S, 20, 17)
            for x, y, w in ((3, 13, 4), (10, 15, 5), (17, 12, 4), (20, 15, 5), (12, 9, 3)): M.rect(x, y, w, 1, "#c99d5c")
        if r == "ko":
            S.oval(13.5, 17, 13, 1.8, "#dce9f5"); peak(S, 11, 17, 12, 8, ["#f4f9fd", "#cfe0ef", "#8fb2d4"], .5, 3); pine(S, 21, 17)
            for x, y in ((3, 4), (8, 1), (15, 5), (20, 2), (24, 7), (5, 11), (18, 10), (25, 13)): M.put(x, y, "#6fa3d6")
        if r == "onu":
            S.oval(13.5, 17, 13, 1.8, "#7e736e"); rock(S, 4, 17, ("#92867f", "#5b524f")); rock(S, 23, 17, ("#92867f", "#5b524f"))
            S.sprite(13, 17, "...a...\n..aab..\n..abb..\n.aabbc.\n.abbbc.\n.abbcc.\nkabbcck\nkkkkkkk", {"a": "#e9ffb0", "b": "#a9dc4e", "c": "#6f9f38", "k": "#4b4448"})
            S.sprite(18, 17, ".a.\nabc\nabc\nkkk", {"a": "#e9ffb0", "b": "#a9dc4e", "c": "#6f9f38", "k": "#4b4448"})
            for x, y in ((13, 7), (6, 11), (21, 10), (13, 5), (8, 8), (19, 7)): M.rect(x, y, 1, 1, "#a9dc4e")
            M.oval(13, 13, 7, 5, "#d9f27c", 80)
        S.save(f"beside-{r}-still"); M.save(f"beside-{r}-moves")


# ---- A5: the water in Ga-Wahi, without the reflection, which is the mask that Gali wears ----

def water():
    B, F = Layer(114, 72), Layer(114, 72)
    n = noise("water", 11)
    for y in range(72):
        for x in range(114):
            t = n(x * .8, y * 2.4) + y / 160
            c = "#c4ecf2" if t < .42 else "#aadfee" if t < .66 else "#93d1e9"
            if y < 7 + n(x, 1) * 4: c = "#f6e6bb" if y > 3 + n(x, 1) * 3 else "#93c990"
            elif y < 8.5 + n(x, 1) * 4: c = "#f2fdfd"
            elif (x * 7 + y * 13) % 97 < 3 and y % 4 == 0: c = "#e8fafb"
            B.put(x, y, c)
    for x, h in ((4, 26), (8, 34), (11, 22), (15, 28), (99, 24), (103, 36), (107, 29), (111, 20)):
        F.rect(x, 72 - h, 1, h, "#4a9a45"); F.rect(x + 1, 74 - h, 1, h, "#6dbb55")
        F.rect(x, 69 - h, 2, 6, "#8a5a34")
    for x, y in ((24, 62), (88, 58)):
        F.oval(x, y, 7, 2, "#3f8f5a"); F.oval(x, y - .5, 6, 1.4, "#6cba6b")
    B.save("water"); F.save("water-front")


island(); from_the_sea(); places(); beside(); water()
