#!/usr/bin/env python3
"""
Generate the public/ brand asset set from the two supplied source images.

The sources are the 1254x1254 design files placed in public/:

  - public/logo.jpeg     full "apsara of india" circular lockup
  - public/favicon.jpeg  circular profile mark

Both are square JPEGs on a white background. Left alone they are wrong for the
web: the white corners show as a square on the ivory/navy surfaces, and a
favicon must not be a 150 KB JPEG. So this removes the exterior white with a
flood fill (keeping any white that is enclosed inside the artwork), crops to
the artwork, then emits one file per real consumer.

Run from frontend-next/:  python3 scripts/build-brand-assets.py
"""
import math
import os
from collections import deque

import numpy as np
from PIL import Image, ImageDraw, ImageFont

PUBLIC = os.path.join(os.path.dirname(__file__), "..", "public")

SRC_LOGO = os.path.join(PUBLIC, "logo.jpeg")
SRC_MARK = os.path.join(PUBLIC, "favicon.jpeg")

# Anything this bright counts as background.
THRESHOLD = 242

# Brand palette used for opaque compositions (iOS icon, Open Graph card).
NAVY = (23, 36, 58)
NAVY_DEEP = (15, 26, 44)
GOLD = (199, 166, 106)
GOLD_LIGHT = (231, 207, 160)
ROSE = (183, 124, 135)
ROSE_LIGHT = (216, 166, 173)
IVORY = (247, 244, 237)

SITE_NAME_LOWER = "apsara of india"

SERIF_DISPLAY_BOLD_ITALIC = "/usr/share/fonts/truetype/noto/NotoSerifDisplay-BoldItalic.ttf"
SERIF_DISPLAY_BOLD = "/usr/share/fonts/truetype/noto/NotoSerifDisplay-Bold.ttf"
SERIF_DISPLAY = "/usr/share/fonts/truetype/noto/NotoSerifDisplay-Regular.ttf"


def load(path):
    return Image.open(path).convert("RGB")


def recolour_magenta_artwork(img):
    """
    Repaint the supplied purple/magenta lockup in the site palette.

    The source mark is saturated magenta; the site palette is deep navy with
    champagne-gold and muted-rose highlights. Only coloured magenta pixels are
    touched, so the white face, the gold ring and the white interior stay
    exactly as supplied.
    """
    rgb = np.asarray(img.convert("RGB")).astype(np.float32)
    hsv = np.asarray(img.convert("HSV")).astype(np.float32)
    hue = hsv[..., 0] * 360.0 / 255.0
    sat = hsv[..., 1] / 255.0
    mask = (sat > 0.07) & (hue > 255) & (hue < 345)
    luma = 0.299 * rgb[..., 0] + 0.587 * rgb[..., 1] + 0.114 * rgb[..., 2]
    t = np.clip((luma - 18.0) / (185.0 - 18.0), 0.0, 1.0)
    stops = [
        (0.00, (12, 22, 38)),
        (0.28, NAVY),
        (0.56, (42, 66, 98)),
        (0.74, (158, 99, 110)),
        (0.88, ROSE_LIGHT),
        (1.00, GOLD_LIGHT),
    ]
    out = rgb.copy()
    for i in range(len(stops) - 1):
        t0, c0 = stops[i]
        t1, c1 = stops[i + 1]
        sel = mask & (t >= t0) & (t <= t1)
        if not sel.any():
            continue
        f = ((t - t0) / (t1 - t0))[..., None]
        col = np.array(c0, dtype=np.float32) * (1 - f) + np.array(c1, dtype=np.float32) * f
        out[sel] = col[sel]
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGB")


def _bezier_points(p0, p1, p2, p3, n=80):
    pts = []
    for i in range(n + 1):
        u = i / n
        v = 1 - u
        x = v**3 * p0[0] + 3 * v**2 * u * p1[0] + 3 * v * u**2 * p2[0] + u**3 * p3[0]
        y = v**3 * p0[1] + 3 * v**2 * u * p1[1] + 3 * v * u**2 * p2[1] + u**3 * p3[1]
        pts.append((x, y))
    return pts


def _draw_tapered_ribbon(draw, pts, max_width, fill):
    n = len(pts)
    left, right = [], []
    for i, (x, y) in enumerate(pts):
        if i == 0:
            dx, dy = pts[1][0] - x, pts[1][1] - y
        elif i == n - 1:
            dx, dy = x - pts[i - 1][0], y - pts[i - 1][1]
        else:
            dx, dy = pts[i + 1][0] - pts[i - 1][0], pts[i + 1][1] - pts[i - 1][1]
        length = math.hypot(dx, dy) or 1.0
        nx, ny = -dy / length, dx / length
        t = i / (n - 1)
        half = 0.5 * max_width * (math.sin(math.pi * t) ** 0.55)
        left.append((x + nx * half, y + ny * half))
        right.append((x - nx * half, y - ny * half))
    draw.polygon(left + list(reversed(right)), fill=fill)


def _petal_polygon(base, tip, width):
    bx, by = base
    tx, ty = tip
    dx, dy = tx - bx, ty - by
    length = math.hypot(dx, dy) or 1.0
    nx, ny = -dy / length, dx / length
    mx, my = bx + dx * 0.42, by + dy * 0.42
    return [
        (bx, by),
        (mx + nx * width * 0.5, my + ny * width * 0.5),
        (tx, ty),
        (mx - nx * width * 0.5, my - ny * width * 0.5),
    ]


def _draw_lotus_ornament(draw, cx, base_y, scale):
    """Small five-petal lotus above a gold flourish; mirrors the source motif."""
    # outer petals
    for side in (-1, 1):
        poly = _petal_polygon(
            (cx + side * scale * 0.10, base_y - scale * 0.04),
            (cx + side * scale * 0.62, base_y - scale * 0.46),
            scale * 0.25,
        )
        draw.polygon(poly, fill=NAVY)
        draw.line(poly + [poly[0]], fill=GOLD, width=max(2, int(scale * 0.025)))
        poly = _petal_polygon(
            (cx + side * scale * 0.06, base_y - scale * 0.04),
            (cx + side * scale * 0.34, base_y - scale * 0.72),
            scale * 0.22,
        )
        draw.polygon(poly, fill=ROSE)
        draw.line(poly + [poly[0]], fill=GOLD_LIGHT, width=max(2, int(scale * 0.022)))
    # centre petal
    poly = _petal_polygon(
        (cx, base_y),
        (cx, base_y - scale * 1.0),
        scale * 0.28,
    )
    draw.polygon(poly, fill=NAVY)
    draw.line(poly + [poly[0]], fill=GOLD, width=max(2, int(scale * 0.028)))


def replace_logo_wordmark(img):
    """
    Replace the source lockup's old wordmark with the lowercase site name.

    The supplied artwork says the old mixed-case brand spelling. Everything
    below the hair is cleared back to white inside the ring (the hair tail,
    which reaches into that band, is protected by a flood fill from above) and
    the current wordmark and a matching gold flourish / lotus are drawn on top.
    """
    rgb = np.asarray(img).astype(np.uint8)
    h, w = rgb.shape[:2]
    cx, cy = w / 2.0, h / 2.0

    # 1. Protect the hair tail: everything connected to the upper artwork.
    nonwhite = rgb.min(axis=2) < 238
    yy, xx = np.mgrid[0:h, 0:w]
    inside = ((xx - cx) ** 2 + (yy - cy) ** 2) <= 500**2
    region = nonwhite & inside & (yy >= 500) & (yy <= 900)
    hair = np.zeros_like(region)
    q = deque()
    for y in range(500, 760):
        xs = np.where(region[y])[0]
        for x in xs:
            if not hair[y, x]:
                hair[y, x] = True
                q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and region[ny, nx] and not hair[ny, nx]:
                hair[ny, nx] = True
                q.append((ny, nx))
    # Grow hair mask two pixels to keep anti-aliased fringe.
    hair_img = Image.fromarray((hair * 255).astype(np.uint8), "L")
    from PIL import ImageFilter
    hair_img = hair_img.filter(ImageFilter.MaxFilter(5))
    hair_keep = np.asarray(hair_img) > 0

    # 2. Clear the old wordmark + ornament inside the ring, leaving the hair.
    erase = inside & (yy >= 852) & (~hair_keep)
    rgb = rgb.copy()
    rgb[erase] = (255, 255, 255)
    canvas = Image.fromarray(rgb, "RGB").convert("RGBA")
    draw = ImageDraw.Draw(canvas)

    # 3. Fit the lowercase wordmark to the inner circle.
    text = SITE_NAME_LOWER
    max_width = 770
    chosen = None
    for size in range(150, 60, -1):
        f = font(SERIF_DISPLAY_BOLD_ITALIC, size)
        box = draw.textbbox((0, 0), text, font=f)
        if box[2] - box[0] <= max_width:
            chosen = (f, box, size)
            break
    f, box, size = chosen
    tw, th = box[2] - box[0], box[3] - box[1]
    tx = cx - tw / 2 - box[0]
    ty = 918 - th / 2 - box[1]
    draw.text((tx, ty), text, font=f, fill=(*NAVY_DEEP, 255))

    # 4. Gold flourish and lotus under the wordmark.
    wave_y = 1018
    left_pts = _bezier_points(
        (cx - 282, wave_y - 8),
        (cx - 205, wave_y + 32),
        (cx - 115, wave_y + 30),
        (cx - 62, wave_y - 8),
        n=80,
    )
    right_pts = _bezier_points(
        (cx + 62, wave_y - 8),
        (cx + 115, wave_y + 30),
        (cx + 205, wave_y + 32),
        (cx + 282, wave_y - 8),
        n=80,
    )
    _draw_tapered_ribbon(draw, left_pts, 9, (*GOLD, 255))
    _draw_tapered_ribbon(draw, right_pts, 9, (*GOLD, 255))
    _draw_lotus_ornament(draw, cx, wave_y - 12, 66)
    return canvas.convert("RGB")


def white_background_to_alpha(img, threshold=THRESHOLD):
    """
    Make the exterior background transparent, keeping interior white opaque.

    A blanket "white -> transparent" would punch holes in the white details
    inside the circular artwork. Only white reachable from the edge is cleared,
    found by flood fill at full resolution, before any downscale, so the
    anti-aliased edge lands on real transparency.
    """
    arr = np.asarray(img.convert("RGB")).astype(np.int16)
    near_white = arr.min(axis=2) >= threshold
    h, w = near_white.shape

    background = np.zeros((h, w), dtype=bool)
    queue = deque()

    def seed(y, x):
        if near_white[y, x] and not background[y, x]:
            background[y, x] = True
            queue.append((y, x))

    for x in range(w):
        seed(0, x)
        seed(h - 1, x)
    for y in range(h):
        seed(y, 0)
        seed(y, w - 1)

    while queue:
        y, x = queue.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and near_white[ny, nx] and not background[ny, nx]:
                background[ny, nx] = True
                queue.append((ny, nx))

    if not background.any():
        raise SystemExit("no background found - refusing to emit a fully transparent icon")

    # Back to 8-bit: `arr` is int16 for the mask maths, and handing an int16
    # array to Image.fromarray with mode "RGBA" does not raise - it silently
    # produces a wrong image.
    rgb = arr.astype(np.uint8).copy()
    # Fully transparent pixels keep a plausible colour so that downscaling does
    # not drag white into the edge and leave a pale halo.
    edge = arr[~background]
    if edge.size:
        rgb[background] = np.clip(edge.mean(axis=0), 0, 255).astype(np.uint8)

    alpha = np.where(background, 0, 255).astype(np.uint8)
    return Image.fromarray(np.dstack([rgb, alpha]), "RGBA")


def trim_rgba(img, pad_ratio=0.0):
    """Crop an RGBA image to its visible alpha bounding box, with optional padding."""
    alpha = np.asarray(img.getchannel("A"))
    ys, xs = np.where(alpha > 8)
    if not len(xs):
        raise SystemExit(f"no artwork found in {img}")
    left, top, right, bottom = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    if pad_ratio:
        px = int((right - left) * pad_ratio)
        py = int((bottom - top) * pad_ratio)
        left = max(0, left - px)
        top = max(0, top - py)
        right = min(img.width, right + px)
        bottom = min(img.height, bottom + py)
    return img.crop((left, top, right, bottom))


def fit_box_transparent(img, width, height, pad=0.08):
    """
    Scale to fit inside a box and centre it on TRANSPARENCY.

    `pad` is a fraction of each side left empty so the circular mark does not
    bleed to the canvas edge at small favicon sizes. Composited rather than
    pasted so the anti-aliased edge keeps its alpha.
    """
    inner_w = width * (1 - pad * 2)
    inner_h = height * (1 - pad * 2)
    scale = min(inner_w / img.width, inner_h / img.height)
    w, h = max(1, round(img.width * scale)), max(1, round(img.height * scale))

    canvas = Image.new("RGBA", (width, height), (255, 255, 255, 0))
    canvas.alpha_composite(img.resize((w, h), Image.LANCZOS), ((width - w) // 2, (height - h) // 2))
    return canvas


def fit_box_on_color(img_rgba, width, height, bg=NAVY, pad=0.10, ring=False):
    """Composite a transparent mark centred on an opaque colour field."""
    inner_w = width * (1 - pad * 2)
    inner_h = height * (1 - pad * 2)
    scale = min(inner_w / img_rgba.width, inner_h / img_rgba.height)
    w, h = max(1, round(img_rgba.width * scale)), max(1, round(img_rgba.height * scale))

    canvas = Image.new("RGBA", (width, height), (*bg, 255))
    if ring:
        draw = ImageDraw.Draw(canvas)
        inset = max(4, int(width * 0.055))
        draw.ellipse(
            (inset, inset, width - inset - 1, height - inset - 1),
            outline=(*GOLD, 255),
            width=max(1, width // 120),
        )
    canvas.alpha_composite(img_rgba.resize((w, h), Image.LANCZOS), ((width - w) // 2, (height - h) // 2))
    return canvas.convert("RGB")


def save(img, name):
    path = os.path.join(PUBLIC, name)
    img.save(path, "PNG", optimize=True)
    kb = os.path.getsize(path) / 1024
    print(f"  {name:24} {img.width}x{img.height}  {kb:6.1f} KB")


def save_ico(img, name, sizes=(16, 32, 48)):
    """Write a multi-resolution .ico at the document root."""
    path = os.path.join(PUBLIC, name)
    img.save(path, format="ICO", sizes=[(s, s) for s in sizes])
    kb = os.path.getsize(path) / 1024
    print(f"  {name:24} {img.width}x{img.height}  {kb:6.1f} KB")


# Tab sizes. 32 is what a desktop browser actually paints; 16 covers small
# bookmarks and the Windows taskbar; 48/96/144 are the multiples of 48 that
# Google asks for when choosing the icon shown next to a search result.
FAVICON_SIZES = (16, 32, 48, 96, 144)


def font(path, size):
    try:
        return ImageFont.truetype(path, size)
    except OSError:
        return ImageFont.load_default()


def build_og_card(logo_rgba):
    """1200x630 Open Graph card: navy field, gold rule, lockup and wordmark."""
    width, height = 1200, 630
    card = Image.new("RGB", (width, height), NAVY_DEEP)
    pixels = card.load()
    # Subtle diagonal navy gradient, top-left deep to bottom-right lighter.
    for y in range(height):
        for x in range(0, width, 4):
            t = (x / width + y / height) / 2
            r = int(15 + (32 - 15) * t)
            g = int(26 + (46 - 26) * t)
            b = int(44 + (71 - 44) * t)
            for dx in range(4):
                if x + dx < width:
                    pixels[x + dx, y] = (r, g, b)

    draw = ImageDraw.Draw(card)
    # Fine champagne inset frame.
    draw.rounded_rectangle((28, 28, width - 29, height - 29), radius=18, outline=GOLD, width=2)
    draw.rounded_rectangle((38, 38, width - 39, height - 39), radius=12, outline=(199, 166, 106), width=1)

    # Lockup on the right in a gold ring.
    mark_size = 360
    mark = fit_box_transparent(logo_rgba, mark_size, mark_size, pad=0.02)
    mx = width - 90 - mark_size
    my = (height - mark_size) // 2
    card.paste(mark, (mx, my), mark)
    draw.ellipse(
        (mx - 14, my - 14, mx + mark_size + 14, my + mark_size + 14),
        outline=GOLD,
        width=2,
    )

    serif_bold = font(SERIF_DISPLAY_BOLD_ITALIC, 74)
    serif = font(SERIF_DISPLAY, 27)
    sans = font("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 23)
    sans_small = font("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 18)

    x = 74
    draw.text((x, 206), SITE_NAME_LOWER, font=serif_bold, fill=IVORY)
    draw.text((x + 2, 306), "PREMIUM DATING & SOCIAL CLASSIFIEDS", font=serif, fill=GOLD)
    draw.line((x + 2, 360, x + 330, 360), fill=GOLD, width=2)
    draw.text((x + 2, 386), "India's premium dating & social classifieds", font=sans, fill=(225, 229, 236))
    draw.text((x + 2, 456), "Meet  •  Connect  •  Your Way", font=sans_small, fill=ROSE_LIGHT)
    return card

def main():
    logo_src = replace_logo_wordmark(recolour_magenta_artwork(load(SRC_LOGO)))
    mark_src = recolour_magenta_artwork(load(SRC_MARK))
    logo_rgba = trim_rgba(white_background_to_alpha(logo_src))
    mark_rgba = trim_rgba(white_background_to_alpha(mark_src))

    print(f"logo artwork {logo_rgba.width}x{logo_rgba.height} (aspect {logo_rgba.width / logo_rgba.height:.3f})")
    print(f"mark artwork {mark_rgba.width}x{mark_rgba.height} (aspect {mark_rgba.width / mark_rgba.height:.3f})")

    print("\nwrote:")
    # The full circular lockup. Header, footer, login and the loading screen.
    save(fit_box_transparent(logo_rgba, 512, 512, pad=0.015), "logo.png")

    # Tab icons: transparent, square, with real padding at every size.
    for size in FAVICON_SIZES:
        save(fit_box_transparent(mark_rgba, size, size, pad=0.08), f"favicon-{size}.png")

    # Root fallback. Crawlers and clients that ignore <link rel="icon"> ask for
    # this exact path, so it has to exist even though every modern browser uses
    # the declared PNGs above.
    save_ico(fit_box_transparent(mark_rgba, 48, 48, pad=0.08), "favicon.ico")

    # iOS home screen. Opaque and square: iOS composites transparency onto
    # black and applies its own rounded-rect mask.
    save(fit_box_on_color(mark_rgba, 180, 180, bg=NAVY, pad=0.10, ring=True), "apple-touch-icon.png")

    # Social card. 1200x630, the size Open Graph documents.
    save(build_og_card(logo_rgba), "og-image.png")

    # The old single 37x32 favicon, which is now superseded and must not linger:
    # leaving it in public/ invites a stale reference being pointed at it again.
    stale = os.path.join(PUBLIC, "favicon.png")
    if os.path.exists(stale):
        os.remove(stale)
        print("\n  removed superseded public/favicon.png")

    print("\nBRAND.logoWidth / BRAND.logoHeight must match the written file:")
    written = Image.open(os.path.join(PUBLIC, "logo.png"))
    print(f"  logo.png is {written.width}x{written.height}  (aspect {written.width / written.height:.3f})")


if __name__ == "__main__":
    main()
