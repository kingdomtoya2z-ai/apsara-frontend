#!/usr/bin/env python3
"""
Generate the branded category artwork and avatar fallback in public/.

The three category cards historically shipped generic stock photos with a
different palette from apsaraofindia.com. This script replaces them with editorial
illustrations in the site's palette - deep navy, champagne gold and muted rose
- keeping the existing filenames and dimensions so nothing in the app changes:

  public/category1.jpg   800x449   Call Girls & Companions
  public/cat2.webp       800x600   Massage & Wellness
  public/cat3.webp       800x533   Couple Friendly & Social
  public/usericon.png    512x512   default member avatar

Run from frontend-next/:  python3 scripts/build-category-assets.py
"""
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

PUBLIC = os.path.join(os.path.dirname(__file__), "..", "public")

NAVY_DEEP = (11, 20, 36)
NAVY = (23, 36, 58)
NAVY_LIGHT = (32, 49, 78)
GOLD = (199, 166, 106)
GOLD_LIGHT = (230, 208, 164)
GOLD_DARK = (150, 118, 66)
ROSE = (183, 124, 135)
ROSE_LIGHT = (214, 166, 174)
ROSE_DARK = (110, 64, 73)
IVORY = (247, 244, 237)

SS = 2  # supersampling factor; final output is downscaled with LANCZOS


# ---------------------------------------------------------------------------
# Geometry helpers
# ---------------------------------------------------------------------------

def bezier(p0, p1, p2, p3, n=40):
    pts = []
    for i in range(n + 1):
        t = i / n
        mt = 1 - t
        x = mt**3 * p0[0] + 3 * mt**2 * t * p1[0] + 3 * mt * t**2 * p2[0] + t**3 * p3[0]
        y = mt**3 * p0[1] + 3 * mt**2 * t * p1[1] + 3 * mt * t**2 * p2[1] + t**3 * p3[1]
        pts.append((x, y))
    return pts


def quad(p0, p1, p2, n=32):
    pts = []
    for i in range(n + 1):
        t = i / n
        mt = 1 - t
        x = mt**2 * p0[0] + 2 * mt * t * p1[0] + t**2 * p2[0]
        y = mt**2 * p0[1] + 2 * mt * t * p1[1] + t**2 * p2[1]
        pts.append((x, y))
    return pts


def path(start, segments, n=40):
    """Build a polyline from ('C', c1, c2, end) / ('Q', c, end) / ('L', end)."""
    pts = [start]
    cur = start
    for seg in segments:
        kind = seg[0]
        if kind == "C":
            pts += bezier(cur, seg[1], seg[2], seg[3], n)[1:]
            cur = seg[3]
        elif kind == "Q":
            pts += quad(cur, seg[1], seg[2], n)[1:]
            cur = seg[2]
        elif kind == "L":
            pts.append(seg[1])
            cur = seg[1]
    return pts


def mirror_x(pts, cx):
    return [(2 * cx - x, y) for x, y in pts]


def draw_stroke(draw, pts, fill, width, cap=True):
    if len(pts) < 2:
        return
    draw.line(pts, fill=fill, width=max(1, int(round(width))), joint="curve")
    if cap:
        r = max(1, int(round(width / 2)))
        for p in (pts[0], pts[-1]):
            draw.ellipse((p[0] - r, p[1] - r, p[0] + r, p[1] + r), fill=fill)


def circle_pts(cx, cy, r, a0=0, a1=360, n=120):
    return [
        (cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)),
         cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n)))
        for i in range(n + 1)
    ]


# ---------------------------------------------------------------------------
# Background / texture helpers
# ---------------------------------------------------------------------------

def make_base(w, h, seed=1):
    """Navy diagonal gradient with soft gold and rose glows, grain and vignette."""
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = xx / max(w - 1, 1)
    v = yy / max(h - 1, 1)
    t = np.clip(0.55 * u + 0.45 * v, 0, 1)[..., None]

    c0 = np.array(NAVY_DEEP, dtype=np.float32)
    c1 = np.array(NAVY_LIGHT, dtype=np.float32)
    img = c0 + (c1 - c0) * (t ** 1.05) * 0.95
    # deepen the lower-left and upper-left corners slightly
    img *= (1.0 - 0.18 * (1 - u) * (1 - v))[..., None]

    def glow(cx, cy, rx, ry, color, strength):
        nonlocal img
        d = np.sqrt(((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2)
        falloff = np.clip(1 - d, 0, 1) ** 2.2
        img += np.array(color, dtype=np.float32) * falloff[..., None] * strength

    glow(0.72, 0.28, 0.62, 0.78, GOLD, 0.36)
    glow(0.16, 0.88, 0.58, 0.75, ROSE, 0.30)
    glow(0.45, 0.52, 0.75, 0.85, NAVY_LIGHT, 0.25)

    # Vignette
    dx = (u - 0.5) / 0.72
    dy = (v - 0.5) / 0.72
    vig = np.clip(1 - (dx * dx + dy * dy) * 0.55, 0.55, 1.0)
    img *= vig[..., None]

    # Fine grain
    grain = rng.normal(0, 3.0, (h, w, 1)).astype(np.float32)
    img = np.clip(img + grain, 0, 255)
    return Image.fromarray(img.astype(np.uint8), "RGB").convert("RGBA")


def add_grain(img, amount=2.2, seed=4):
    rng = np.random.default_rng(seed)
    arr = np.asarray(img.convert("RGB")).astype(np.float32)
    arr += rng.normal(0, amount, arr.shape[:2] + (1,))
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")


def composite_color(base, mask, color, alpha=1.0, gradient=None):
    """Composite a flat or vertical-gradient colour through an `L` mask."""
    if isinstance(color, tuple) and gradient is not None:
        top, bottom = gradient
        w, h = mask.size
        yy = np.linspace(0, 1, h, dtype=np.float32)[:, None]
        col = np.array(top, dtype=np.float32) * (1 - yy[..., None]) + np.array(bottom, dtype=np.float32) * yy[..., None]
        col = np.broadcast_to(col, (h, w, 3)).astype(np.uint8)
        layer = Image.fromarray(col, "RGB").convert("RGBA")
        layer.putalpha(mask.point(lambda p: int(p * alpha)))
        base.alpha_composite(layer)
    else:
        layer = Image.new("RGBA", base.size, (*color, 0))
        layer.putalpha(mask.point(lambda p: int(p * alpha)))
        base.alpha_composite(layer)


def gold_sheen_mask(size, y0, y1, top=GOLD_LIGHT, bottom=GOLD_DARK):
    """A vertical gold gradient layer used with mask compositing."""
    w, h = size
    yy = np.linspace(0, 1, h, dtype=np.float32)[:, None]
    col = np.array(top, dtype=np.float32) * (1 - yy[..., None]) + np.array(bottom, dtype=np.float32) * yy[..., None]
    return np.broadcast_to(col, (h, w, 3))


def overlay_gradient_mask(base, mask, top, bottom, alpha=1.0):
    w, h = base.size
    yy = np.linspace(0, 1, h, dtype=np.float32)[:, None]
    col = np.array(top, dtype=np.float32) * (1 - yy[..., None]) + np.array(bottom, dtype=np.float32) * yy[..., None]
    col = np.broadcast_to(col, (h, w, 3)).astype(np.uint8)
    layer = Image.fromarray(col, "RGB").convert("RGBA")
    layer.putalpha(mask.point(lambda p: int(p * alpha)))
    base.alpha_composite(layer)


def soft_ellipse(base, cx, cy, rx, ry, color, alpha=0.5, blur=60):
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    draw.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=(*color, int(255 * alpha)))
    layer = layer.filter(ImageFilter.GaussianBlur(blur))
    base.alpha_composite(layer)


def art_deco_frame(base, inset, color=GOLD, alpha=70):
    w, h = base.size
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    r = int(min(w, h) * 0.028)
    d.rounded_rectangle((inset, inset, w - 1 - inset, h - 1 - inset), radius=r, outline=(*color, alpha), width=max(2, int(w * 0.0016)))
    inset2 = inset + int(min(w, h) * 0.016)
    d.rounded_rectangle((inset2, inset2, w - 1 - inset2, h - 1 - inset2), radius=max(2, r - 4), outline=(*color, int(alpha * 0.55)), width=max(1, int(w * 0.0008)))
    # corner diamonds
    for cx, cy in ((inset2, inset2), (w - 1 - inset2, inset2), (inset2, h - 1 - inset2), (w - 1 - inset2, h - 1 - inset2)):
        s = max(4, int(min(w, h) * 0.009))
        d.polygon([(cx, cy - s), (cx + s, cy), (cx, cy + s), (cx - s, cy)], fill=(*GOLD_LIGHT, int(alpha * 1.3)))
    base.alpha_composite(layer)


def scattered_sparkles(base, points, color=GOLD_LIGHT, seed=3):
    rng = random.Random(seed)
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for (x, y, r, a) in points:
        col = (*color, a)
        # four-point star
        d.polygon([(x, y - r), (x + r * 0.22, y - r * 0.22), (x + r, y), (x + r * 0.22, y + r * 0.22),
                   (x, y + r), (x - r * 0.22, y + r * 0.22), (x - r, y), (x - r * 0.22, y - r * 0.22)], fill=col)
        d.ellipse((x - r * 0.45, y - r * 0.45, x + r * 0.45, y + r * 0.45), fill=(*color, int(a * 0.9)))
    # faint dust
    w, h = base.size
    for _ in range(70):
        x = rng.uniform(0, w)
        y = rng.uniform(0, h)
        r = rng.uniform(1.2, 3.2) * SS
        a = rng.randint(28, 90)
        d.ellipse((x - r, y - r, x + r, y + r), fill=(*color, a))
    base.alpha_composite(layer)


# ---------------------------------------------------------------------------
# Shared botanical / ornamental pieces
# ---------------------------------------------------------------------------

def draw_spiral_rose(draw, cx, cy, r, strokes, width, color=GOLD, fill_mask=None, fill_color=ROSE):
    """Stylised rose: a soft filled disc with layered petal arcs spiralling in."""
    if fill_mask is not None:
        fill_mask.ellipse((cx - r * 0.92, cy - r * 0.92, cx + r * 0.92, cy + r * 0.92), fill=fill_color)
    # outer petals
    petals = [
        (0, 1.0, 200, 340, 0.55),
        (140, 0.95, 190, 335, 0.66),
        (250, 0.92, 180, 330, 0.62),
        (40, 0.68, 190, 350, 0.6),
        (160, 0.62, 170, 345, 0.62),
        (270, 0.62, 190, 340, 0.55),
        (90, 0.4, 200, 360, 0.7),
        (220, 0.36, 180, 330, 0.65),
    ]
    for rot, scale, a0, a1, _ in petals:
        pts = circle_pts(cx, cy, r * scale, a0 + rot, a1 + rot, 44)
        draw_stroke(draw, pts, color, width, cap=False)
    # inner spiral
    pts = []
    for i in range(70):
        t = i / 69
        ang = math.radians(-90 + t * 560)
        rad = r * 0.30 * (1 - t * 0.85)
        pts.append((cx + rad * math.cos(ang), cy + rad * math.sin(ang)))
    draw_stroke(draw, pts, color, width * 0.9, cap=True)


def draw_leaf(draw, p0, p1, width, color=GOLD, curve=0.35):
    """A simple pointed leaf between two points."""
    mx, my = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2
    dx, dy = p1[0] - p0[0], p1[1] - p0[1]
    nx, ny = -dy, dx
    ln = math.hypot(nx, ny) or 1
    cx1 = mx + nx / ln * (math.hypot(dx, dy) * curve)
    cy1 = my + ny / ln * (math.hypot(dx, dy) * curve)
    side1 = quad(p0, (cx1, cy1), p1, 28)
    side2 = quad(p0, (2 * mx - cx1, 2 * my - cy1), p1, 28)
    draw.polygon(side1 + list(reversed(side2)), fill=(color[0], color[1], color[2], int(color[3] * 0.14)))
    draw_stroke(draw, side1, color, width)
    draw_stroke(draw, side2, color, width)
    draw_stroke(draw, [p0, p1], color, width * 0.7)


def draw_sprig(draw, start, angle_deg, length, width, color=GOLD, leaves=6):
    """A curved botanical sprig with paired leaves, used to frame the corners."""
    ang = math.radians(angle_deg)
    # gentle arc spine
    p0 = start
    p3 = (start[0] + math.cos(ang) * length, start[1] + math.sin(ang) * length)
    bend = length * 0.18
    p1 = (start[0] + math.cos(ang) * length * 0.35 + math.sin(ang) * bend,
          start[1] + math.sin(ang) * length * 0.35 - math.cos(ang) * bend)
    p2 = (start[0] + math.cos(ang) * length * 0.72 + math.sin(ang) * bend * 0.7,
          start[1] + math.sin(ang) * length * 0.72 - math.cos(ang) * bend * 0.7)
    spine = bezier(p0, p1, p2, p3, 60)
    draw_stroke(draw, spine, color, width, cap=True)
    for i in range(leaves):
        t = 0.18 + 0.68 * i / max(leaves - 1, 1)
        idx = int(t * (len(spine) - 1))
        px, py = spine[idx]
        tx, ty = spine[min(idx + 1, len(spine) - 1)]
        ta = math.atan2(ty - py, tx - px)
        side = 1 if i % 2 == 0 else -1
        leaf_ang = ta + side * math.radians(46)
        ll = length * 0.20 * (1 - t * 0.25)
        end = (px + math.cos(leaf_ang) * ll, py + math.sin(leaf_ang) * ll)
        draw_leaf(draw, (px, py), end, width * 0.7, color, curve=0.38 * side)
    # tip bud
    draw.ellipse((p3[0] - width * 1.8, p3[1] - width * 1.8, p3[0] + width * 1.8, p3[1] + width * 1.8), fill=(*ROSE_LIGHT, 200))


def draw_stars(draw, cx, cy, count, r_in, r_out, color=GOLD, width=2, seed=5):
    rng = random.Random(seed)
    for _ in range(count):
        ang = rng.uniform(0, 2 * math.pi)
        rr = rng.uniform(r_in, r_out)
        x, y = cx + math.cos(ang) * rr, cy + math.sin(ang) * rr
        s = rng.uniform(3, 8) * SS
        a = rng.randint(90, 190)
        draw.line((x - s, y, x + s, y), fill=(*color, a), width=max(2, int(width)))
        draw.line((x, y - s, x, y + s), fill=(*color, a), width=max(2, int(width)))


# ---------------------------------------------------------------------------
# Artwork 1 - Call Girls & Companions (800x449)
# ---------------------------------------------------------------------------

def build_companions():
    w, h = 800 * SS, 449 * SS
    base = make_base(w, h, seed=11)

    cx = int(w * 0.615)
    cy = int(h * 0.47)
    s = h * 0.385  # face half-height unit

    # ---- Halo and light ----
    halo_r = s * 1.52
    soft_ellipse(base, cx, cy - s * 0.08, halo_r * 0.92, halo_r * 0.92, GOLD, 0.13, blur=int(s * 0.55))
    soft_ellipse(base, cx - s * 0.2, cy + s * 1.55, s * 1.9, s * 0.75, ROSE, 0.14, blur=int(s * 0.55))

    ornament = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    od = ImageDraw.Draw(ornament)

    # Concentric rings
    for k, (scale, alpha, lw) in enumerate([(1.0, 95, 2.2), (1.14, 50, 1.4), (1.28, 32, 1.1)]):
        pts = circle_pts(cx, cy - s * 0.08, halo_r * scale, 0, 360, 180)
        draw_stroke(od, pts, (*GOLD_LIGHT, alpha), lw * SS, cap=False)

    # Deco rays around the halo
    for i in range(36):
        ang = math.radians(i * 10 + 5)
        inner = halo_r * 1.32
        outer = halo_r * (1.42 if i % 2 == 0 else 1.37)
        od.line((cx + math.cos(ang) * inner, cy - s * 0.08 + math.sin(ang) * inner,
                 cx + math.cos(ang) * outer, cy - s * 0.08 + math.sin(ang) * outer),
                fill=(*GOLD, 85 if i % 2 == 0 else 55), width=max(2, int(1.4 * SS)))

    # Dotted orbit
    for i in range(60):
        ang = math.radians(i * 6)
        rr = halo_r * 1.22
        x = cx + math.cos(ang) * rr
        y = cy - s * 0.08 + math.sin(ang) * rr
        rad = (1.6 if i % 3 else 2.6) * SS
        od.ellipse((x - rad, y - rad, x + rad, y + rad), fill=(*GOLD_LIGHT, 95))

    base.alpha_composite(ornament)

    # ---- Veil behind the figure ----
    veil_layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    vd = ImageDraw.Draw(veil_layer)
    # translucent rose veil sweeping from the crown out to the left and down
    veil_outer = path(
        (cx - s * 0.10, cy - s * 1.22),
        [
            ("C", (cx - s * 1.15, cy - s * 1.42), (cx - s * 2.15, cy - s * 0.72), (cx - s * 2.05, cy + s * 0.30)),
            ("C", (cx - s * 1.98, cy + s * 1.05), (cx - s * 1.45, cy + s * 1.78), (cx - s * 0.62, cy + s * 2.05)),
            ("C", (cx - s * 1.18, cy + s * 1.18), (cx - s * 1.32, cy + s * 0.25), (cx - s * 0.62, cy - s * 0.52)),
            ("C", (cx - s * 0.38, cy - s * 0.82), (cx - s * 0.2, cy - s * 1.05), (cx - s * 0.10, cy - s * 1.22)),
        ],
        n=50,
    )
    vd.polygon(veil_outer, fill=(*ROSE, 72))
    veil_edge = path(
        (cx - s * 0.10, cy - s * 1.22),
        [
            ("C", (cx - s * 1.15, cy - s * 1.42), (cx - s * 2.15, cy - s * 0.72), (cx - s * 2.05, cy + s * 0.30)),
            ("C", (cx - s * 1.98, cy + s * 1.05), (cx - s * 1.45, cy + s * 1.78), (cx - s * 0.62, cy + s * 2.05)),
        ],
        n=60,
    )
    draw_stroke(vd, veil_edge, (*GOLD_LIGHT, 145), 2.2 * SS)
    # inner gold fold lines
    for off, alpha in ((0.28, 80), (0.52, 55)):
        fold = path(
            (cx - s * (0.18 + off * 0.1), cy - s * (1.16 - off * 0.1)),
            [
                ("C", (cx - s * (1.0 + off * 0.2), cy - s * 1.18), (cx - s * (1.72 + off * 0.3), cy - s * 0.55),
                 (cx - s * (1.66 + off * 0.35), cy + s * 0.25)),
                ("C", (cx - s * (1.6 + off * 0.32), cy + s * 0.85), (cx - s * (1.2 + off * 0.2), cy + s * 1.38),
                 (cx - s * (0.62 + off * 0.1), cy + s * 1.62)),
            ],
            n=50,
        )
        draw_stroke(vd, fold, (*GOLD_LIGHT, alpha), 1.5 * SS)
    base.alpha_composite(veil_layer)

    # ---- Back hair silhouette ----
    hair_mask = Image.new("L", (w, h), 0)
    hd = ImageDraw.Draw(hair_mask)
    hair_outer = path(
        (cx, cy - s * 1.10),
        [
            ("C", (cx + s * 0.68, cy - s * 1.18), (cx + s * 1.20, cy - s * 0.72), (cx + s * 1.24, cy - s * 0.02)),
            ("C", (cx + s * 1.30, cy + s * 0.62), (cx + s * 1.48, cy + s * 0.98), (cx + s * 1.30, cy + s * 1.62)),
            ("C", (cx + s * 1.15, cy + s * 1.94), (cx + s * 0.86, cy + s * 2.05), (cx + s * 0.62, cy + s * 2.06)),
            ("L", (cx - s * 0.62, cy + s * 2.06)),
            ("C", (cx - s * 0.92, cy + s * 2.02), (cx - s * 1.22, cy + s * 1.84), (cx - s * 1.34, cy + s * 1.46)),
            ("C", (cx - s * 1.48, cy + s * 0.98), (cx - s * 1.24, cy + s * 0.56), (cx - s * 1.22, cy - s * 0.02)),
            ("C", (cx - s * 1.18, cy - s * 0.72), (cx - s * 0.68, cy - s * 1.18), (cx, cy - s * 1.10)),
        ],
        n=50,
    )
    hd.polygon(hair_outer, fill=255)
    overlay_gradient_mask(base, hair_mask, (36, 27, 42), (12, 19, 33), alpha=0.97)

    # ---- Shoulders / sari blouse ----
    body_layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    bd = ImageDraw.Draw(body_layer)
    shoulders = path(
        (cx - s * 0.34, cy + s * 0.62),
        [
            ("C", (cx - s * 0.62, cy + s * 0.76), (cx - s * 1.16, cy + s * 0.86), (cx - s * 1.40, cy + s * 1.32)),
            ("C", (cx - s * 1.52, cy + s * 1.56), (cx - s * 1.58, cy + s * 1.84), (cx - s * 1.62, cy + s * 2.12)),
            ("L", (cx + s * 1.62, cy + s * 2.12)),
            ("C", (cx + s * 1.58, cy + s * 1.84), (cx + s * 1.52, cy + s * 1.56), (cx + s * 1.40, cy + s * 1.32)),
            ("C", (cx + s * 1.16, cy + s * 0.86), (cx + s * 0.62, cy + s * 0.76), (cx + s * 0.34, cy + s * 0.62)),
        ],
        n=50,
    )
    bd.polygon(shoulders, fill=(*ROSE_DARK, 255))
    # gold sari border sweeping across the bust
    border = path(
        (cx - s * 1.56, cy + s * 1.95),
        [
            ("C", (cx - s * 1.02, cy + s * 1.50), (cx - s * 0.40, cy + s * 1.46), (cx + s * 0.12, cy + s * 1.62)),
            ("C", (cx + s * 0.72, cy + s * 1.80), (cx + s * 1.12, cy + s * 1.56), (cx + s * 1.58, cy + s * 1.18)),
        ],
        n=60,
    )
    draw_stroke(bd, border, (*GOLD_LIGHT, 220), 3.2 * SS)
    border2 = [(x, y + s * 0.11) for x, y in border]
    draw_stroke(bd, border2, (*GOLD, 150), 1.6 * SS)
    # subtle diagonal drape folds
    for i, off in enumerate((0.22, 0.48)):
        fold = path(
            (cx + s * (0.1 + off * 0.3), cy + s * (1.74 + off * 0.1)),
            [("Q", (cx + s * (0.55 + off * 0.3), cy + s * (1.92 + off * 0.1)),
                   (cx + s * (1.1 + off * 0.2), cy + s * (1.88 + off * 0.08)))],
            n=30,
        )
        draw_stroke(bd, fold, (*NAVY_DEEP, 110), 2 * SS)
    base.alpha_composite(body_layer)

    # ---- Neck ----
    neck_layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    nd = ImageDraw.Draw(neck_layer)
    neck = path(
        (cx - s * 0.27, cy + s * 0.42),
        [
            ("C", (cx - s * 0.25, cy + s * 0.66), (cx - s * 0.26, cy + s * 0.88), (cx - s * 0.42, cy + s * 1.02)),
            ("Q", (cx, cy + s * 1.24), (cx + s * 0.42, cy + s * 1.02)),
            ("C", (cx + s * 0.26, cy + s * 0.88), (cx + s * 0.25, cy + s * 0.66), (cx + s * 0.27, cy + s * 0.42)),
        ],
        n=40,
    )
    nd.polygon(neck, fill=(*ROSE_DARK, 255))
    base.alpha_composite(neck_layer)

    # ---- Face ----
    face_mask = Image.new("L", (w, h), 0)
    fd = ImageDraw.Draw(face_mask)
    face_right = path(
        (cx, cy - s * 0.80),
        [
            ("C", (cx + s * 0.36, cy - s * 0.80), (cx + s * 0.62, cy - s * 0.56), (cx + s * 0.65, cy - s * 0.16)),
            ("C", (cx + s * 0.68, cy + s * 0.08), (cx + s * 0.60, cy + s * 0.36), (cx + s * 0.44, cy + s * 0.56)),
            ("C", (cx + s * 0.30, cy + s * 0.71), (cx + s * 0.12, cy + s * 0.78), (cx, cy + s * 0.79)),
        ],
        n=50,
    )
    face_poly = face_right + list(reversed(mirror_x(face_right, cx)))
    fd.polygon(face_poly, fill=255)
    overlay_gradient_mask(base, face_mask, (126, 86, 94), (66, 48, 68), alpha=0.96)

    # soft blush
    soft_ellipse(base, cx + s * 0.36, cy + s * 0.22, s * 0.22, s * 0.14, ROSE, 0.35, blur=int(s * 0.12))
    soft_ellipse(base, cx - s * 0.36, cy + s * 0.22, s * 0.22, s * 0.14, ROSE, 0.35, blur=int(s * 0.12))

    # ---- Line work: face, features, hair strands, jewelry ----
    line_layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ld = ImageDraw.Draw(line_layer)
    LW = 2.6 * SS

    # face outline
    draw_stroke(ld, face_right, (*GOLD_LIGHT, 230), LW)
    draw_stroke(ld, mirror_x(face_right, cx), (*GOLD_LIGHT, 230), LW)

    # eyebrows
    for sign in (-1, 1):
        brow = path(
            (cx + sign * s * 0.16, cy - s * 0.10),
            [("C", (cx + sign * s * 0.28, cy - s * 0.18), (cx + sign * s * 0.44, cy - s * 0.19),
                   (cx + sign * s * 0.54, cy - s * 0.12))],
            n=30,
        )
        draw_stroke(ld, brow, (*GOLD_LIGHT, 235), 3.4 * SS)

    # closed eyes with lashes
    for sign in (-1, 1):
        lid = path(
            (cx + sign * s * 0.16, cy + s * 0.02),
            [("C", (cx + sign * s * 0.28, cy + s * 0.11), (cx + sign * s * 0.42, cy + s * 0.11),
                   (cx + sign * s * 0.52, cy + s * 0.01))],
            n=36,
        )
        draw_stroke(ld, lid, (*GOLD_LIGHT, 245), 3.6 * SS)
        for j, tpos in enumerate((0.35, 0.55, 0.75)):
            idx = int(tpos * (len(lid) - 1))
            px, py = lid[idx]
            ex = px + sign * s * 0.045
            ey = py + s * (0.07 + 0.015 * (j % 2))
            draw_stroke(ld, [(px, py), (ex, ey)], (*GOLD_LIGHT, 220), 2.0 * SS)
        # small kohl wing
        wing =[(cx + sign * s * 0.52, cy + s * 0.01), (cx + sign * s * 0.58, cy - s * 0.035)]
        draw_stroke(ld, wing, (*GOLD_LIGHT, 230), 2.8 * SS)

    # nose
    nose = path(
        (cx + s * 0.015, cy + s * 0.04),
        [
            ("C", (cx + s * 0.02, cy + s * 0.16), (cx + s * 0.05, cy + s * 0.25), (cx + s * 0.09, cy + s * 0.29)),
            ("Q", (cx + s * 0.02, cy + s * 0.34), (cx - s * 0.06, cy + s * 0.30)),
        ],
        n=30,
    )
    draw_stroke(ld, nose, (*GOLD_LIGHT, 185), 2.4 * SS)
    # nostril hint
    draw_stroke(ld, [(cx - s * 0.13, cy + s * 0.285), (cx - s * 0.09, cy + s * 0.305)], (*GOLD_LIGHT, 140), 2.0 * SS)

    # lips - filled rose with gold outline
    lips_layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    lpd = ImageDraw.Draw(lips_layer)
    upper_lip = path(
        (cx - s * 0.19, cy + s * 0.44),
        [
            ("C", (cx - s * 0.11, cy + s * 0.39), (cx - s * 0.05, cy + s * 0.37), (cx, cy + s * 0.40)),
            ("C", (cx + s * 0.05, cy + s * 0.37), (cx + s * 0.11, cy + s * 0.39), (cx + s * 0.19, cy + s * 0.44)),
            ("C", (cx + s * 0.10, cy + s * 0.47), (cx - s * 0.10, cy + s * 0.47), (cx - s * 0.19, cy + s * 0.44)),
        ],
        n=30,
    )
    lower_lip = path(
        (cx - s * 0.19, cy + s * 0.44),
        [
            ("C", (cx - s * 0.12, cy + s * 0.55), (cx + s * 0.12, cy + s * 0.55), (cx + s * 0.19, cy + s * 0.44)),
            ("C", (cx + s * 0.10, cy + s * 0.475), (cx - s * 0.10, cy + s * 0.475), (cx - s * 0.19, cy + s * 0.44)),
        ],
        n=30,
    )
    lpd.polygon(upper_lip, fill=(*ROSE_LIGHT, 245))
    lpd.polygon(lower_lip, fill=(*ROSE, 250))
    draw_stroke(lpd, upper_lip, (*GOLD_LIGHT, 220), 2.0 * SS)
    draw_stroke(lpd, [(cx - s * 0.11, cy + s * 0.50), (cx + s * 0.11, cy + s * 0.50)], (*GOLD_LIGHT, 180), 1.8 * SS)
    base.alpha_composite(lips_layer)

    # hairline & strands
    for sign in (-1, 1):
        hairline = path(
            (cx, cy - s * 0.80),
            [
                ("C", (cx + sign * s * 0.22, cy - s * 0.88), (cx + sign * s * 0.48, cy - s * 0.74),
                 (cx + sign * s * 0.65, cy - s * 0.34)),
                ("C", (cx + sign * s * 0.71, cy - s * 0.12), (cx + sign * s * 0.72, cy + s * 0.14),
                 (cx + sign * s * 0.70, cy + s * 0.40)),
            ],
            n=45,
        )
        draw_stroke(ld, hairline, (*GOLD_LIGHT, 190), 2.4 * SS)

        # flowing hair strands down both sides
        for k, (vol, sweep, alpha) in enumerate([(1.02, 0.70, 125), (1.16, 0.95, 100), (1.30, 1.22, 80)]):
            strand = path(
                (cx + sign * s * 0.66, cy - s * 0.26),
                [
                    ("C", (cx + sign * s * (0.84 * vol), cy + s * 0.24), (cx + sign * s * (0.72 * vol), cy + s * 0.86),
                     (cx + sign * s * (sweep + 0.32), cy + s * 1.42)),
                    ("C", (cx + sign * s * (sweep + 0.42), cy + s * 1.68), (cx + sign * s * (sweep + 0.28), cy + s * 1.88),
                     (cx + sign * s * (sweep + 0.08), cy + s * 2.04)),
                ],
                n=45,
            )
            draw_stroke(ld, strand, (*GOLD, alpha), 1.9 * SS)

    # Maang tikka chain down the centre part
    draw_stroke(ld, [(cx, cy - s * 1.12), (cx, cy - s * 0.62)], (*GOLD_LIGHT, 200), 2.2 * SS)
    for j in range(3):
        yy = cy - s * (1.02 - j * 0.14)
        ld.ellipse((cx - 3.5 * SS, yy - 3.5 * SS, cx + 3.5 * SS, yy + 3.5 * SS), fill=(*GOLD_LIGHT, 220))
    # pendant
    pend = path(
        (cx, cy - s * 0.62),
        [("C", (cx + s * 0.10, cy - s * 0.54), (cx + s * 0.08, cy - s * 0.40), (cx, cy - s * 0.36)),
         ("C", (cx - s * 0.08, cy - s * 0.40), (cx - s * 0.10, cy - s * 0.54), (cx, cy - s * 0.62))],
        n=30,
    )
    ld.polygon(pend, fill=(*ROSE_LIGHT, 240))
    draw_stroke(ld, pend, (*GOLD_LIGHT, 240), 2.2 * SS)
    ld.ellipse((cx - s * 0.032, cy - s * 0.51, cx + s * 0.032, cy - s * 0.45), fill=(*GOLD_LIGHT, 255))

    # Bindi
    bindi_r = s * 0.036
    ld.ellipse((cx - bindi_r, cy - s * 0.24 - bindi_r, cx + bindi_r, cy - s * 0.24 + bindi_r), fill=(*ROSE_LIGHT, 255))
    ld.ellipse((cx - bindi_r * 0.45, cy - s * 0.24 - bindi_r * 0.45, cx + bindi_r * 0.45, cy - s * 0.24 + bindi_r * 0.45), fill=(*GOLD_LIGHT, 255))

    # Jhumka earrings
    for sign in (-1, 1):
        ex = cx + sign * s * 0.665
        ey = cy + s * 0.26
        ld.ellipse((ex - s * 0.045, ey - s * 0.045, ex + s * 0.045, ey + s * 0.045), fill=(*GOLD_LIGHT, 250))
        # bell
        bell_top = ey + s * 0.06
        bell = path(
            (ex - s * 0.11, bell_top + s * 0.16),
            [("C", (ex - s * 0.12, bell_top + s * 0.02), (ex - s * 0.06, bell_top - s * 0.01), (ex, bell_top)),
             ("C", (ex + s * 0.06, bell_top - s * 0.01), (ex + s * 0.12, bell_top + s * 0.02), (ex + s * 0.11, bell_top + s * 0.16))],
            n=30,
        )
        ld.polygon(bell, fill=(*GOLD, 235))
        draw_stroke(ld, bell, (*GOLD_LIGHT, 255), 2.0 * SS)
        ld.line((ex - s * 0.11, bell_top + s * 0.16, ex + s * 0.11, bell_top + s * 0.16), fill=(*GOLD_LIGHT, 255), width=int(2 * SS))
        for j in (-1, 0, 1):
            bx = ex + j * s * 0.065
            by = bell_top + s * 0.215
            r = s * 0.024
            ld.ellipse((bx - r, by - r, bx + r, by + r), fill=(*GOLD_LIGHT, 250))

    # Necklace
    for off, alpha in ((0.0, 235), (0.065, 150)):
        neckl = path(
            (cx - s * 0.23, cy + s * 1.00 + off * s),
            [("Q", (cx, cy + s * (1.18 + off * 1.4)), (cx + s * 0.23, cy + s * 1.00 + off * s))],
            n=40,
        )
        draw_stroke(ld, neckl, (*GOLD_LIGHT, alpha), 2.2 * SS)
    for i in range(7):
        bx = cx + s * (i - 3) * 0.062
        by = cy + s * (1.145 + abs(i - 3) * 0.008)
        br = s * 0.011
        ld.ellipse((bx - br, by - br, bx + br, by + br), fill=(*GOLD_LIGHT, 235))
    # pendant drop
    px, py = cx, cy + s * 1.23
    drop = path(
        (px, py),
        [("C", (px + s * 0.06, py + s * 0.09), (px + s * 0.05, py + s * 0.16), (px, py + s * 0.19)),
         ("C", (px - s * 0.05, py + s * 0.16), (px - s * 0.06, py + s * 0.09), (px, py))],
        n=24,
    )
    ld.polygon(drop, fill=(*ROSE_LIGHT, 240))
    draw_stroke(ld, drop, (*GOLD_LIGHT, 245), 2.0 * SS)

    base.alpha_composite(line_layer)

    # ---- Foreground botanicals on the left + sparkles ----
    flora = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    fl = ImageDraw.Draw(flora)
    draw_sprig(fl, (w * 0.08, h * 0.84), -58, w * 0.24, 2.2 * SS, color=(*GOLD_LIGHT, 175), leaves=7)
    draw_sprig(fl, (w * 0.12, h * 0.92), -18, w * 0.20, 2.0 * SS, color=(*GOLD, 150), leaves=6)
    draw_spiral_rose(fl, w * 0.165, h * 0.74, h * 0.105, None, 2.2 * SS, color=(*GOLD_LIGHT, 195),
                     fill_mask=None)
    draw_spiral_rose(fl, w * 0.075, h * 0.86, h * 0.06, None, 1.8 * SS, color=(*ROSE_LIGHT, 190))
    draw_sprig(fl, (w * 0.92, h * 0.16), 118, w * 0.15, 1.8 * SS, color=(*GOLD, 120), leaves=5)
    base.alpha_composite(flora)

    stars = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    sd = ImageDraw.Draw(stars)
    draw_stars(sd, cx, cy - s * 0.08, 26, halo_r * 1.04, halo_r * 1.5, color=GOLD_LIGHT, width=1.5 * SS, seed=8)
    base.alpha_composite(stars)
    scattered_sparkles(base, [
        (w * 0.28, h * 0.22, 9 * SS, 210),
        (w * 0.36, h * 0.36, 5 * SS, 160),
        (w * 0.22, h * 0.48, 6 * SS, 150),
        (w * 0.86, h * 0.26, 7 * SS, 180),
        (w * 0.92, h * 0.62, 5 * SS, 150),
        (w * 0.44, h * 0.14, 4 * SS, 150),
        (w * 0.55, h * 0.86, 5 * SS, 130),
    ], seed=12)

    art_deco_frame(base, int(min(w, h) * 0.032), GOLD, alpha=75)

    out = base.convert("RGB").resize((800, 449), Image.LANCZOS)
    out = add_grain(out, 1.6, seed=21)
    out.save(os.path.join(PUBLIC, "category1.jpg"), "JPEG", quality=88, optimize=True, progressive=True)
    print("wrote category1.jpg 800x449")






# ---------------------------------------------------------------------------
# Artwork 2 - Massage & Wellness (800x600)
# ---------------------------------------------------------------------------

def rotate_point(x, y, ang):
    c, s = math.cos(ang), math.sin(ang)
    return x * c - y * s, x * s + y * c


def petal_points(cx, cy, angle, r0, r1, width, n=34):
    """A pointed petal growing outward from (cx, cy), angle 0 = up."""
    half = width / 2
    span = r1 - r0
    left = path(
        (0, -r0),
        [("C", (-half * 0.96, -r0 - span * 0.34), (-half * 0.78, -r1 + span * 0.16), (0, -r1))],
        n=n,
    )
    right = path(
        (0, -r0),
        [("C", (half * 0.96, -r0 - span * 0.34), (half * 0.78, -r1 + span * 0.16), (0, -r1))],
        n=n,
    )
    poly = left + list(reversed(right[1:]))
    out = []
    for x, y in poly:
        rx, ry = rotate_point(x, y, angle)
        out.append((cx + rx, cy + ry))
    return out


def draw_petal(draw, cx, cy, angle, r0, r1, width, outline, fill=None, vein=True):
    poly = petal_points(cx, cy, angle, r0, r1, width)
    if fill:
        draw.polygon(poly, fill=fill)
    draw_stroke(draw, poly, outline, 2.2 * SS)
    if vein:
        tip = (cx + math.sin(angle) * r1, cy - math.cos(angle) * r1)
        base = (cx + math.sin(angle) * (r0 + (r1 - r0) * 0.22),
                cy - math.cos(angle) * (r0 + (r1 - r0) * 0.22))
        draw_stroke(draw, [base, tip], (outline[0], outline[1], outline[2], int(outline[3] * 0.55)), 1.4 * SS)


def draw_lotus(base, cx, cy, scale):
    halo = Image.new("RGBA", base.size, (0, 0, 0, 0))
    hd = ImageDraw.Draw(halo)
    for k, (r, a, lw) in enumerate([(scale * 1.55, 65, 1.6), (scale * 1.72, 40, 1.2), (scale * 1.92, 26, 1.0)]):
        hd.ellipse((cx - r, cy - r * 0.82, cx + r, cy + r * 0.82), outline=(*GOLD_LIGHT, a), width=int(lw * SS))
    for i in range(48):
        ang = math.radians(i * 7.5)
        rr = scale * 1.58
        x = cx + math.cos(ang) * rr
        y = cy + math.sin(ang) * rr * 0.82
        rad = (1.4 if i % 2 else 2.3) * SS
        hd.ellipse((x - rad, y - rad, x + rad, y + rad), fill=(*GOLD_LIGHT, 90))
    base.alpha_composite(halo)

    # water ripples
    ripple = Image.new("RGBA", base.size, (0, 0, 0, 0))
    rd = ImageDraw.Draw(ripple)
    for i, (rx, ry, a) in enumerate([(scale * 1.18, scale * 0.24, 90), (scale * 1.55, scale * 0.33, 60), (scale * 1.95, scale * 0.43, 36)]):
        rd.arc((cx - rx, cy + scale * 0.88 - ry, cx + rx, cy + scale * 0.88 + ry), 10, 170,
               fill=(*GOLD_LIGHT, a), width=max(2, int(1.5 * SS)))
    base.alpha_composite(ripple)

    petals = Image.new("RGBA", base.size, (0, 0, 0, 0))
    pd = ImageDraw.Draw(petals)
    # outer ring
    for i in range(12):
        ang = math.radians(i * 30)
        draw_petal(pd, cx, cy, ang, scale * 0.13, scale * 1.00, scale * 0.43,
                   (*GOLD_LIGHT, 190), fill=(*ROSE, 24))
    # middle ring
    for i in range(10):
        ang = math.radians(i * 36 + 18)
        draw_petal(pd, cx, cy, ang, scale * 0.10, scale * 0.76, scale * 0.35,
                   (*GOLD_LIGHT, 220), fill=(*ROSE_LIGHT, 32))
    # inner ring
    for i in range(8):
        ang = math.radians(i * 45 + 9)
        draw_petal(pd, cx, cy, ang, scale * 0.08, scale * 0.54, scale * 0.26,
                   (*GOLD_LIGHT, 240), fill=(*ROSE, 42))
    # centre
    cr = scale * 0.19
    pd.ellipse((cx - cr, cy - cr, cx + cr, cy + cr), fill=(*GOLD, 190), outline=(*GOLD_LIGHT, 255), width=int(2.2 * SS))
    for ring_i, (rr, count) in enumerate([(cr * 0.62, 8), (cr * 0.30, 5)]):
        for i in range(count):
            ang = math.radians(i * (360 / count) + ring_i * 12)
            x = cx + math.cos(ang) * rr
            y = cy + math.sin(ang) * rr
            rad = (2.2 if ring_i == 0 else 2.6) * SS
            pd.ellipse((x - rad, y - rad, x + rad, y + rad), fill=(*NAVY_DEEP, 180))
    pd.ellipse((cx - cr * 0.12, cy - cr * 0.12, cx + cr * 0.12, cy + cr * 0.12), fill=(*GOLD_LIGHT, 255))
    base.alpha_composite(petals)


def build_wellness():
    w, h = 800 * SS, 600 * SS
    base = make_base(w, h, seed=22)

    cx = int(w * 0.50)
    cy = int(h * 0.47)
    scale = h * 0.235

    soft_ellipse(base, cx, cy + scale * 0.1, scale * 1.15, scale * 1.0, GOLD, 0.16, blur=int(scale * 0.7))
    soft_ellipse(base, cx, cy + scale * 1.05, scale * 1.7, scale * 0.55, ROSE, 0.18, blur=int(scale * 0.5))

    # rising incense / steam curls
    smoke = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    sd = ImageDraw.Draw(smoke)
    for side in (-1, 1):
        x0 = cx + side * scale * 1.42
        pts = path(
            (x0, cy + scale * 0.38),
            [
                ("C", (x0 + side * scale * 0.20, cy - scale * 0.15), (x0 - side * scale * 0.20, cy - scale * 0.55),
                 (x0 + side * scale * 0.08, cy - scale * 1.02)),
                ("C", (x0 + side * scale * 0.26, cy - scale * 1.34), (x0 + side * scale * 0.02, cy - scale * 1.55),
                 (x0 - side * scale * 0.10, cy - scale * 1.72)),
            ],
            n=50,
        )
        draw_stroke(sd, pts, (*GOLD_LIGHT, 68), 1.8 * SS)
    base.alpha_composite(smoke)

    draw_lotus(base, cx, cy, scale)

    # botanical frame
    flora = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    fd = ImageDraw.Draw(flora)
    draw_sprig(fd, (w * 0.05, h * 0.80), -62, w * 0.22, 2.0 * SS, color=(*GOLD_LIGHT, 165), leaves=7)
    draw_sprig(fd, (w * 0.11, h * 0.94), -25, w * 0.22, 1.8 * SS, color=(*GOLD, 140), leaves=6)
    draw_sprig(fd, (w * 0.95, h * 0.20), 118, w * 0.18, 1.8 * SS, color=(*GOLD, 125), leaves=5)
    draw_sprig(fd, (w * 0.93, h * 0.10), 148, w * 0.13, 1.6 * SS, color=(*GOLD_LIGHT, 120), leaves=4)
    draw_spiral_rose(fd, w * 0.085, h * 0.70, h * 0.085, None, 2.0 * SS, color=(*GOLD_LIGHT, 185))
    draw_spiral_rose(fd, w * 0.155, h * 0.87, h * 0.055, None, 1.7 * SS, color=(*ROSE_LIGHT, 180))
    draw_spiral_rose(fd, w * 0.91, h * 0.78, h * 0.06, None, 1.7 * SS, color=(*ROSE_LIGHT, 160))
    # floating petals
    rng = random.Random(31)
    for _ in range(9):
        x = rng.uniform(w * 0.18, w * 0.84)
        y = rng.uniform(h * 0.70, h * 0.95)
        rw, rh = rng.uniform(4, 8) * SS, rng.uniform(2, 4) * SS
        ang = rng.uniform(0, 180)
        # simple rotated petal
        poly = petal_points(x, y, math.radians(ang), 0, rh * 2, rw * 2, 12)
        fd.polygon(poly, fill=(*ROSE_LIGHT, 120), outline=(*GOLD_LIGHT, 90))
    base.alpha_composite(flora)

    stars = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    sd = ImageDraw.Draw(stars)
    draw_stars(sd, cx, cy, 20, scale * 1.7, scale * 2.2, color=GOLD_LIGHT, width=1.4 * SS, seed=33)
    base.alpha_composite(stars)
    scattered_sparkles(base, [
        (w * 0.24, h * 0.20, 7 * SS, 180),
        (w * 0.78, h * 0.26, 5 * SS, 150),
        (w * 0.14, h * 0.52, 5 * SS, 130),
        (w * 0.88, h * 0.58, 6 * SS, 140),
        (w * 0.68, h * 0.86, 4 * SS, 130),
        (w * 0.32, h * 0.90, 4 * SS, 120),
    ], seed=34)

    art_deco_frame(base, int(min(w, h) * 0.033), GOLD, alpha=70)

    out = base.convert("RGB").resize((800, 600), Image.LANCZOS)
    out = add_grain(out, 1.5, seed=35)
    out.save(os.path.join(PUBLIC, "cat2.webp"), "WEBP", quality=86, method=6)
    print("wrote cat2.webp 800x600")


# ---------------------------------------------------------------------------
# Artwork 3 - Couple Friendly & Social (800x533)
# ---------------------------------------------------------------------------

def ring_mask(size, center, radius, width, arc=None):
    mask = Image.new("L", size, 0)
    d = ImageDraw.Draw(mask)
    box = (center[0] - radius, center[1] - radius, center[0] + radius, center[1] + radius)
    if arc:
        d.arc(box, arc[0], arc[1], fill=255, width=int(width))
    else:
        d.ellipse(box, outline=255, width=int(width))
    return mask


def composite_ring(base, center, radius, width, top, bottom, alpha=255, arc=None, shadow=True):
    if shadow:
        sh = ring_mask(base.size, center, radius, width + 10 * SS, arc)
        sh = sh.filter(ImageFilter.GaussianBlur(3 * SS))
        layer = Image.new("RGBA", base.size, (*NAVY_DEEP, 0))
        layer.putalpha(sh.point(lambda p: int(p * 0.85)))
        base.alpha_composite(layer)
    mask = ring_mask(base.size, center, radius, width, arc)
    overlay_gradient_mask(base, mask, top, bottom, alpha=alpha / 255)
    # inner highlight along the top-left of the band
    hi = ring_mask(base.size, (center[0] - 1.5 * SS, center[1] - 1.5 * SS), radius, max(2, width * 0.22), arc)
    overlay_gradient_mask(base, hi, GOLD_LIGHT, GOLD_LIGHT, alpha=0.32)


def draw_diamond(draw, cx, cy, size, outline, fill_top, fill_bottom):
    top = [(cx, cy - size), (cx + size * 0.72, cy - size * 0.15), (cx, cy + size * 0.55), (cx - size * 0.72, cy - size * 0.15)]
    draw.polygon(top, fill=(*fill_bottom, 255))
    upper = [(cx, cy - size), (cx + size * 0.72, cy - size * 0.15), (cx - size * 0.72, cy - size * 0.15)]
    draw.polygon(upper, fill=(*fill_top, 255))
    draw_stroke(draw, top + [top[0]], (*outline, 255), 2.2 * SS)
    draw_stroke(draw, [(cx - size * 0.72, cy - size * 0.15), (cx, cy - size * 0.15), (cx + size * 0.72, cy - size * 0.15)], (*outline, 190), 1.4 * SS)


def build_couples():
    w, h = 800 * SS, 533 * SS
    base = make_base(w, h, seed=44)

    cx, cy = w * 0.5, h * 0.50
    R = h * 0.27
    width = h * 0.028
    d = R * 0.92
    ax, ay = cx - d / 2, cy - h * 0.015
    bx, by = cx + d / 2, cy + h * 0.015

    soft_ellipse(base, cx, cy, R * 1.65, R * 1.35, GOLD, 0.15, blur=int(R * 0.6))
    soft_ellipse(base, cx - R * 0.35, cy + R * 0.65, R * 1.2, R * 0.75, ROSE, 0.15, blur=int(R * 0.55))

    # halo / rays behind the rings
    halo = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    hd = ImageDraw.Draw(halo)
    for rr, a, lw in [(R * 1.62, 80, 1.6), (R * 1.78, 48, 1.2), (R * 1.98, 30, 1.0)]:
        hd.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), outline=(*GOLD_LIGHT, a), width=int(lw * SS))
    for i in range(44):
        ang = math.radians(i * 8.18)
        inner = R * 1.66
        outer = R * (1.78 if i % 2 == 0 else 1.72)
        hd.line((cx + math.cos(ang) * inner, cy + math.sin(ang) * inner,
                 cx + math.cos(ang) * outer, cy + math.sin(ang) * outer),
                fill=(*GOLD, 65 if i % 2 == 0 else 45), width=max(2, int(1.3 * SS)))
    base.alpha_composite(halo)

    # interlocked rings - B drawn over A, then A's upper crossing redrawn on top
    composite_ring(base, (ax, ay), R, width, GOLD_LIGHT, GOLD_DARK, alpha=255)
    composite_ring(base, (bx, by), R, width, ROSE_LIGHT, GOLD_DARK, alpha=255)
    # top crossing: ring A over ring B (angles measured from A's centre)
    top_ang = math.degrees(math.atan2(-0.894, 0.46)) % 360  # ~297
    composite_ring(base, (ax, ay), R, width, GOLD_LIGHT, GOLD_DARK, alpha=255,
                   arc=(top_ang - 20, top_ang + 20))

    # fine engraved dots along the bands
    engrave = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ed = ImageDraw.Draw(engrave)
    for center, phase in [((ax, ay), 0), ((bx, by), 6)]:
        for i in range(72):
            ang = math.radians(i * 5 + phase)
            x = center[0] + math.cos(ang) * R
            y = center[1] + math.sin(ang) * R
            rad = 1.2 * SS
            ed.ellipse((x - rad, y - rad, x + rad, y + rad), fill=(*NAVY_DEEP, 70))
    base.alpha_composite(engrave)

    # solitaire on the left ring
    sx, sy = ax, ay - R
    draw_diamond(ImageDraw.Draw(base), sx, sy - h * 0.055, h * 0.045, GOLD_LIGHT, (255, 250, 242), ROSE_LIGHT)
    # band prongs
    prong = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    prd = ImageDraw.Draw(prong)
    draw_stroke(prd, [(sx - h * 0.035, sy - h * 0.02), (sx, sy + h * 0.01), (sx + h * 0.035, sy - h * 0.02)], (*GOLD_LIGHT, 220), 2.0 * SS)
    base.alpha_composite(prong)

    # wreath / botanical base
    flora = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    fd = ImageDraw.Draw(flora)
    draw_sprig(fd, (w * 0.18, h * 0.92), -58, w * 0.34, 2.1 * SS, color=(*GOLD_LIGHT, 165), leaves=8)
    draw_sprig(fd, (w * 0.82, h * 0.92), -122, w * 0.34, 2.1 * SS, color=(*GOLD_LIGHT, 165), leaves=8)
    draw_sprig(fd, (w * 0.06, h * 0.82), -28, w * 0.20, 1.7 * SS, color=(*GOLD, 130), leaves=5)
    draw_sprig(fd, (w * 0.94, h * 0.82), -152, w * 0.20, 1.7 * SS, color=(*GOLD, 130), leaves=5)
    draw_spiral_rose(fd, w * 0.16, h * 0.81, h * 0.08, None, 2.0 * SS, color=(*GOLD_LIGHT, 185))
    draw_spiral_rose(fd, w * 0.84, h * 0.81, h * 0.08, None, 2.0 * SS, color=(*ROSE_LIGHT, 180))
    draw_spiral_rose(fd, w * 0.07, h * 0.92, h * 0.045, None, 1.5 * SS, color=(*ROSE_LIGHT, 160))
    draw_spiral_rose(fd, w * 0.93, h * 0.92, h * 0.045, None, 1.5 * SS, color=(*GOLD_LIGHT, 160))

    # drifting petals
    rng = random.Random(55)
    for i in range(14):
        x = rng.uniform(w * 0.10, w * 0.90)
        y = rng.uniform(h * 0.16, h * 0.86)
        if abs(x - cx) < R * 1.2 and abs(y - cy) < R * 1.1:
            continue
        rw, rh = rng.uniform(4, 7) * SS, rng.uniform(2, 4) * SS
        ang = math.radians(rng.uniform(0, 360))
        poly = petal_points(x, y, ang, 0, rh * 2.2, rw * 2, 12)
        fd.polygon(poly, fill=(*ROSE_LIGHT, 130), outline=(*GOLD_LIGHT, 100))
    base.alpha_composite(flora)

    stars = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    sd = ImageDraw.Draw(stars)
    draw_stars(sd, cx, cy, 22, R * 1.55, R * 1.95, color=GOLD_LIGHT, width=1.4 * SS, seed=56)
    base.alpha_composite(stars)
    scattered_sparkles(base, [
        (w * 0.26, h * 0.22, 7 * SS, 180),
        (w * 0.72, h * 0.18, 5 * SS, 150),
        (w * 0.12, h * 0.44, 5 * SS, 140),
        (w * 0.88, h * 0.48, 6 * SS, 140),
        (w * 0.58, h * 0.88, 4 * SS, 130),
        (w * 0.38, h * 0.12, 4 * SS, 120),
    ], seed=57)

    art_deco_frame(base, int(min(w, h) * 0.034), GOLD, alpha=72)

    out = base.convert("RGB").resize((800, 533), Image.LANCZOS)
    out = add_grain(out, 1.5, seed=58)
    out.save(os.path.join(PUBLIC, "cat3.webp"), "WEBP", quality=86, method=6)
    print("wrote cat3.webp 800x533")


# ---------------------------------------------------------------------------
# Avatar fallback (512x512)
# ---------------------------------------------------------------------------

def build_avatar():
    size = 1024
    base = Image.new("RGB", (size, size), IVORY)
    arr = np.asarray(base).astype(np.float32)
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    u, v = xx / size, yy / size
    t = np.clip(0.6 * u + 0.4 * v, 0, 1)[..., None]
    arr = np.array((250, 247, 240), dtype=np.float32) * (1 - t) + np.array((235, 226, 208), dtype=np.float32) * t
    base = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB").convert("RGBA")

    # soft gold glow, upper right
    soft_ellipse(base, size * 0.72, size * 0.24, size * 0.38, size * 0.38, GOLD, 0.20, blur=int(size * 0.14))
    soft_ellipse(base, size * 0.24, size * 0.88, size * 0.34, size * 0.30, ROSE, 0.10, blur=int(size * 0.14))

    d = ImageDraw.Draw(base)
    cx = cy = size / 2
    outer = size * 0.455
    inner = size * 0.432
    d.ellipse((cx - outer, cy - outer, cx + outer, cy + outer), fill=(*NAVY, 255), outline=(*GOLD, 255), width=int(size * 0.008))
    d.ellipse((cx - inner, cy - inner, cx + inner, cy + inner), outline=(*GOLD_LIGHT, 90), width=int(size * 0.0025))

    # subtle concentric rings inside the medallion
    ring = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    rd = ImageDraw.Draw(ring)
    for r, a in [(size * 0.30, 40), (size * 0.34, 26)]:
        rd.ellipse((cx - r, cy - r, cx + r, cy + r), outline=(*GOLD_LIGHT, a), width=int(size * 0.002))
    base.alpha_composite(ring)

    # silhouette: head + shoulders, champagne gold on navy
    mask = Image.new("L", (size, size), 0)
    md = ImageDraw.Draw(mask)
    head_r = size * 0.115
    head_cy = cy - size * 0.075
    md.ellipse((cx - head_r, head_cy - head_r, cx + head_r, head_cy + head_r), fill=255)
    # shoulders: a soft rounded bust that tucks under the head, no keyhole neck
    sh = path(
        (cx - size * 0.30, cy + size * 0.46),
        [
            ("C", (cx - size * 0.27, cy + size * 0.22), (cx - size * 0.19, cy + size * 0.10), (cx - size * 0.09, cy + size * 0.075)),
            ("Q", (cx, cy + size * 0.06), (cx + size * 0.09, cy + size * 0.075)),
            ("C", (cx + size * 0.19, cy + size * 0.10), (cx + size * 0.27, cy + size * 0.22), (cx + size * 0.30, cy + size * 0.46)),
            ("L", (cx + size * 0.30, cy + size * 0.52)),
            ("L", (cx - size * 0.30, cy + size * 0.52)),
        ],
        n=40,
    )
    md.polygon(sh, fill=255)

    # clip to inner medallion
    clip = Image.new("L", (size, size), 0)
    cd = ImageDraw.Draw(clip)
    cd.ellipse((cx - inner, cy - inner, cx + inner, cy + inner), fill=255)
    mask = Image.fromarray(np.minimum(np.asarray(mask), np.asarray(clip)).astype(np.uint8), "L")
    overlay_gradient_mask(base, mask, (246, 231, 198), (183, 142, 78), alpha=0.98)

    # halo arc behind the head
    halo = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    hd = ImageDraw.Draw(halo)
    hr = size * 0.185
    hd.arc((cx - hr, head_cy - hr, cx + hr, head_cy + hr), 200, 340, fill=(*GOLD_LIGHT, 120), width=int(size * 0.004))
    base.alpha_composite(halo)

    # tiny star
    sx, sy, sr = cx + size * 0.16, cy - size * 0.16, size * 0.018
    star = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    sd = ImageDraw.Draw(star)
    sd.polygon([(sx, sy - sr), (sx + sr * 0.24, sy - sr * 0.24), (sx + sr, sy), (sx + sr * 0.24, sy + sr * 0.24),
                (sx, sy + sr), (sx - sr * 0.24, sy + sr * 0.24), (sx - sr, sy), (sx - sr * 0.24, sy - sr * 0.24)],
               fill=(*GOLD_LIGHT, 210))
    base.alpha_composite(star)

    out = base.convert("RGB").resize((512, 512), Image.LANCZOS)
    out = add_grain(out, 1.1, seed=61)
    out.save(os.path.join(PUBLIC, "usericon.png"), "PNG", optimize=True)
    print("wrote usericon.png 512x512")


if __name__ == "__main__":
    build_companions()
    build_wellness()
    build_couples()
    build_avatar()
