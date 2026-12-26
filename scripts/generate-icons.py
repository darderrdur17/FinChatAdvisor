#!/usr/bin/env python3
"""
Generate FinChatAdvisor brand icons for the web PWA and the Expo app.

Usage: python3 scripts/generate-icons.py
Requires: Pillow
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
CLIENT_PUBLIC = ROOT / "client" / "public"
MOBILE_ASSETS = ROOT / "mobile" / "assets"

BLUE = (37, 99, 235)
VIOLET = (124, 58, 237)
SS = 2  # supersampling factor for smooth edges


def mix(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def gradient(size, start=BLUE, end=VIOLET):
    small = 96
    img = Image.new("RGB", (small, small))
    pixels = img.load()
    for y in range(small):
        for x in range(small):
            t = (x + y) / (2 * (small - 1))
            pixels[x, y] = mix(start, end, t)
    return img.resize((size, size), Image.BICUBIC)


def glyph_points():
    """Glyph geometry defined in a 1024x1024 coordinate space."""
    bars = [
        (296, 596, 392, 760),  # left, top, right, bottom
        (464, 486, 560, 760),
        (632, 376, 728, 760),
    ]
    line = [(286, 540), (430, 404), (548, 470), (760, 248)]
    arrow = [(760, 248), (664, 250), (758, 344)]
    return bars, line, arrow


def draw_glyph(draw, size, scale=1.0, color=(255, 255, 255, 255)):
    bars, line, arrow = glyph_points()

    def tx(point):
        x, y = point
        return (size / 2 + (x - 512) * scale, size / 2 + (y - 512) * scale)

    def box(b):
        x0, y0 = tx((b[0], b[1]))
        x1, y1 = tx((b[2], b[3]))
        return [x0, y0, x1, y1]

    radius = max(4, round(26 * scale))
    for bar in bars:
        draw.rounded_rectangle(box(bar), radius=radius, fill=color)

    width = max(4, round(54 * scale))
    points = [tx(p) for p in line]
    draw.line(points, fill=color, width=width, joint="curve")
    cap = width / 2
    for x, y in points:
        draw.ellipse([x - cap, y - cap, x + cap, y + cap], fill=color)
    draw.polygon([tx(p) for p in arrow], fill=color)


def render_icon(size, *, rounded=True, scale=1.0, background=True):
    work = size * SS
    if background:
        img = gradient(work).convert("RGBA")
        overlay = Image.new("RGBA", (work, work), (0, 0, 0, 0))
        od = ImageDraw.Draw(overlay)
        # Soft highlight circle for depth.
        r = work * 0.46
        od.ellipse([work * 0.58, -r * 0.55, work * 0.58 + r * 1.4, r * 0.85], fill=(255, 255, 255, 26))
        img = Image.alpha_composite(img, overlay)
    else:
        img = Image.new("RGBA", (work, work), (0, 0, 0, 0))

    draw = ImageDraw.Draw(img)
    draw_glyph(draw, work, scale=scale)

    if background and rounded:
        mask = Image.new("L", (work, work), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, work - 1, work - 1], radius=round(work * 0.22), fill=255)
        img.putalpha(mask)

    return img.resize((size, size), Image.LANCZOS)


def save(img, path, mode="RGBA"):
    path.parent.mkdir(parents=True, exist_ok=True)
    img.convert(mode).save(path)
    print(f"wrote {path.relative_to(ROOT)} ({img.size[0]}x{img.size[1]})")


def main():
    # --- Web / PWA ---
    save(render_icon(192), CLIENT_PUBLIC / "icons" / "icon-192.png")
    save(render_icon(512), CLIENT_PUBLIC / "icons" / "icon-512.png")
    save(render_icon(512, rounded=False, scale=0.82), CLIENT_PUBLIC / "icons" / "maskable-512.png")
    save(render_icon(180, rounded=False), CLIENT_PUBLIC / "icons" / "apple-touch-icon.png")
    save(render_icon(32), CLIENT_PUBLIC / "favicon-32.png")
    ico = render_icon(256)
    ico.save(CLIENT_PUBLIC / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    print("wrote client/public/favicon.ico")

    # --- Expo / React Native ---
    save(render_icon(1024), MOBILE_ASSETS / "icon.png")
    save(render_icon(1024, rounded=False), MOBILE_ASSETS / "splash-icon.png")
    save(render_icon(1024, background=False, scale=0.86), MOBILE_ASSETS / "adaptive-icon.png")
    save(render_icon(48), MOBILE_ASSETS / "favicon.png")


if __name__ == "__main__":
    main()
