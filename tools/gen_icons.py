# -*- coding: utf-8 -*-
"""توليد أيقونات PWA لتطبيق «ذاكرة ونسيان» باستخدام Pillow فقط."""
import math
import os
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "icons")
os.makedirs(OUT, exist_ok=True)

GOLD = (227, 189, 124, 255)
GOLD_SOFT = (217, 179, 112, 255)
TEAL = (112, 222, 208, 255)
TEAL_SOFT = (95, 214, 198, 255)


def cubic(p0, p1, p2, p3, n=26):
    pts = []
    for i in range(n + 1):
        t = i / n
        mt = 1 - t
        x = mt ** 3 * p0[0] + 3 * mt ** 2 * t * p1[0] + 3 * mt * t ** 2 * p2[0] + t ** 3 * p3[0]
        y = mt ** 3 * p0[1] + 3 * mt ** 2 * t * p1[1] + 3 * mt * t ** 2 * p2[1] + t ** 3 * p3[1]
        pts.append((x, y))
    return pts


def build_paths():
    # مسار الدماغ (نفس مسار icon.svg) في إحداثيات 48x48
    brain = [(24, 10)]
    segs = [
        ((-4, -3), (-9, -3), (-12, 0)),
        ((-3, 3), (-3, 7), (-1, 10)),
        ((-2, 3), (-2, 7), (1, 10)),
        ((3, 3), (8, 3), (12, 0)),
        ((4, 3), (9, 3), (12, 0)),
        ((3, -3), (3, -7), (1, -10)),
        ((2, -3), (2, -7), (-1, -10)),
        ((-3, -3), (-8, -3), (-12, 0)),
    ]
    cur = (24, 10)
    for (c1, c2, end) in segs:
        p1 = (cur[0] + c1[0], cur[1] + c1[1])
        p2 = (cur[0] + c2[0], cur[1] + c2[1])
        pe = (cur[0] + end[0], cur[1] + end[1])
        brain += cubic(cur, p1, p2, pe)[1:]
        cur = pe
    mid = [(24, 10), (24, 30)]
    teal = [
        cubic((17, 15), (20, 16), (22, 18), (24, 21)),
        cubic((31, 15), (28, 16), (26, 18), (24, 21)),
        cubic((16, 25), (19, 25), (21, 26), (24, 29)),
        cubic((32, 25), (29, 25), (27, 26), (24, 29)),
    ]
    return brain, mid, teal


BRAIN, MID, TEAL_LINES = build_paths()


def stroke(draw, pts, fill, width):
    w = max(1, int(round(width)))
    xy = [(int(round(x)), int(round(y))) for x, y in pts]
    draw.line(xy, fill=fill, width=w, joint="curve")
    r = w / 2.0
    for (x, y) in xy:
        draw.ellipse((x - r, y - r, x + r, y + r), fill=fill)


def gradient_bg(n, top_left=(20, 43, 73), bottom_right=(5, 10, 20)):
    small = 64
    g = Image.new("RGB", (small, small))
    px = g.load()
    for y in range(small):
        for x in range(small):
            t = (x + y) / (2 * (small - 1))
            px[x, y] = (
                int(top_left[0] + (bottom_right[0] - top_left[0]) * t),
                int(top_left[1] + (bottom_right[1] - top_left[1]) * t),
                int(top_left[2] + (bottom_right[2] - top_left[2]) * t),
            )
    return g.resize((n, n), Image.BICUBIC)


def make_icon(size, maskable=False, rounded=True, mark_scale=0.80):
    ss = 4
    n = size * ss
    base = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    bg = gradient_bg(n).convert("RGBA")

    # هالة ذهبية
    glow = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    cx = n * 0.40
    cy = n * 0.34
    rad = n * 0.50
    gd.ellipse((cx - rad, cy - rad, cx + rad, cy + rad), fill=(217, 179, 112, 60))
    glow = glow.filter(ImageFilter.GaussianBlur(n * 0.16))
    bg.alpha_composite(glow)
    glow2 = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    g2 = ImageDraw.Draw(glow2)
    g2.ellipse((n * 0.55, n * 0.58, n * 1.05, n * 1.08), fill=(95, 214, 198, 34))
    glow2 = glow2.filter(ImageFilter.GaussianBlur(n * 0.18))
    bg.alpha_composite(glow2)

    if rounded:
        mask = Image.new("L", (n, n), 0)
        md = ImageDraw.Draw(mask)
        md.rounded_rectangle((0, 0, n - 1, n - 1), radius=int(n * 0.225), fill=255)
        base.paste(bg, (0, 0), mask)
    else:
        base.alpha_composite(bg)

    draw = ImageDraw.Draw(base)

    # حلقة خارجية رقيقة
    ring_r = n * 0.466
    ring_w = max(1, int(n * 0.0045))
    draw.ellipse((n / 2 - ring_r, n / 2 - ring_r, n / 2 + ring_r, n / 2 + ring_r),
                 outline=(217, 179, 112, 62), width=ring_w)

    unit = n * mark_scale / 48.0
    def tx(p):
        return (n / 2 + (p[0] - 24) * unit, n / 2 + (p[1] - 24) * unit)
    def txs(pts):
        return [tx(p) for p in pts]

    # طبقة توهج للدماغ
    gl = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    gld = ImageDraw.Draw(gl)
    stroke(gld, txs(BRAIN), (217, 179, 112, 120), 4.2 * unit)
    gl = gl.filter(ImageFilter.GaussianBlur(unit * 0.55))
    base.alpha_composite(gl)
    draw = ImageDraw.Draw(base)

    stroke(draw, txs(BRAIN), GOLD, 1.5 * unit)
    stroke(draw, txs(MID), GOLD_SOFT, 1.25 * unit)
    for line in TEAL_LINES:
        stroke(draw, txs(line), TEAL_SOFT, 1.15 * unit)

    # نقطة مركزية
    c = tx((24, 21.4))
    r = 1.35 * unit
    draw.ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), fill=TEAL)

    # نجيمتان صغيرتان
    def spark(p, r):
        x, y = tx(p)
        rr = r * unit
        draw.polygon([(x, y - rr), (x + rr * .32, y - rr * .32), (x + rr, y), (x + rr * .32, y + rr * .32),
                      (x, y + rr), (x - rr * .32, y + rr * .32), (x - rr, y), (x - rr * .32, y - rr * .32)],
                     fill=(241, 217, 164, 220))
    spark((40.5, 9.5), 1.25)
    spark((8.0, 38.0), 0.95)

    return base.resize((size, size), Image.LANCZOS)


def main():
    specs = [
        ("icon-512.png", 512, False, True, 0.80),
        ("icon-192.png", 192, False, True, 0.80),
        ("icon-maskable-512.png", 512, True, False, 0.62),
        ("apple-touch-icon.png", 180, False, False, 0.74),
        ("favicon-32.png", 32, False, True, 0.86),
    ]
    for name, size, maskable, rounded, scale in specs:
        img = make_icon(size, maskable=maskable, rounded=rounded, mark_scale=scale)
        path = os.path.join(OUT, name)
        img.save(path, "PNG", optimize=True)
        print("saved", path, img.size)


if __name__ == "__main__":
    main()
