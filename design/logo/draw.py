"""Logo ideas 7 to 9, drawn with Pillow and numpy.

Run:  python design/logo/draw.py design/logo/out
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

S = 1024  # drawn large, saved at half size so edges are smooth


def gradient(top: str, bottom: str) -> Image.Image:
    """A top-to-bottom blend of two "#rrggbb" colours, the full canvas."""
    a, b = (np.array([int(c[i : i + 2], 16) for i in (1, 3, 5)], float) for c in (top, bottom))
    t = np.linspace(0, 1, S)[:, None, None]
    return Image.fromarray(np.broadcast_to(a + (b - a) * t, (S, S, 3)).astype(np.uint8))


def tile(picture: Image.Image, out: Path) -> None:
    """Cut the picture to the rounded app-icon shape, add a thin rim and save it."""
    mask = Image.new("L", (S, S), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, S - 1, S - 1), radius=224, fill=255)
    rgba = picture.convert("RGBA")
    rim = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(rim).rounded_rectangle((8, 8, S - 9, S - 9), radius=216, outline=(255, 255, 255, 40), width=16)
    rgba.alpha_composite(rim)
    rgba.putalpha(mask)
    rgba.resize((512, 512), Image.LANCZOS).save(out)


def melting_record(out: Path) -> None:
    """A record melting: shapes are blurred and then cut hard, which makes them flow into each other."""
    goo = Image.new("L", (S, S), 0)
    d = ImageDraw.Draw(goo)
    d.ellipse((182, 92, 842, 752), fill=255)
    for x, length, w in ((300, 800, 84), (420, 920, 96), (590, 850, 74), (712, 790, 66)):
        d.rounded_rectangle((x - w // 2, 500, x + w // 2, length), radius=w // 2, fill=255)
        d.ellipse((x - w * 0.66, length - w, x + w * 0.66, length + w * 0.32), fill=255)
    goo = goo.filter(ImageFilter.GaussianBlur(26)).point(lambda v: 255 if v > 122 else 0)
    goo = goo.filter(ImageFilter.GaussianBlur(2))

    canvas = gradient("#1a0d16", "#0a0509")
    canvas.paste(gradient("#ff6b81", "#8d0f3c"), (0, 0), goo)
    d = ImageDraw.Draw(canvas)
    cx, cy = 512, 422
    d.ellipse((cx - 264, cy - 264, cx + 264, cy + 264), fill="#0d0710")
    for r in (232, 198, 164):
        d.ellipse((cx - r, cy - r, cx + r, cy + r), outline="#2a1a2c", width=9)
    d.ellipse((cx - 118, cy - 118, cx + 118, cy + 118), fill="#ffd9df")
    d.polygon([(cx - 38, cy - 62), (cx + 68, cy), (cx - 38, cy + 62)], fill="#8d0f3c")
    d.arc((cx - 232, cy - 232, cx + 232, cy + 232), 196, 252, fill="#ffffff", width=14)
    tile(canvas, out)


def neon_sign(out: Path) -> None:
    """A play button and sound bars as neon tubes: each colour is added as light, with wide soft halos."""
    wall = np.asarray(gradient("#140f24", "#07050d"), float)

    def light(paths: list[list[tuple[int, int]]], colour: tuple[int, int, int]) -> None:
        nonlocal wall
        tube = Image.new("L", (S, S), 0)
        d = ImageDraw.Draw(tube)
        for points in paths:
            d.line(points, fill=255, width=36, joint="curve")
            for x, y in (points[0], points[-1]):
                d.ellipse((x - 18, y - 18, x + 18, y + 18), fill=255)
        for blur, strength in ((90, 1.7), (34, 0.9), (10, 0.8), (0, 1.0)):
            a = np.asarray(tube.filter(ImageFilter.GaussianBlur(blur)) if blur else tube, float) / 255
            wall = 255 - (255 - wall) * (1 - np.clip(a * strength, 0, 1)[..., None] * np.array(colour) / 255)
        core = np.asarray(tube.filter(ImageFilter.MinFilter(19)).filter(ImageFilter.GaussianBlur(4)), float) / 255
        wall = wall + (255 - wall) * core[..., None] * 0.85

    light([[(236, 252), (640, 512), (236, 772), (236, 252), (262, 269)]], (255, 45, 122))
    light([[(722, 372), (722, 652)], [(806, 282), (806, 742)], [(890, 432), (890, 592)]], (38, 200, 255))
    tile(Image.fromarray(wall.clip(0, 255).astype(np.uint8)), out)


def shattered_window(out: Path) -> None:
    """A round stained-glass window: random seed points repeated eight times, each owning its nearest glass."""
    rng = np.random.default_rng(7)  # fixed, so the picture is the same every run
    palette = np.array([[224, 36, 58], [167, 139, 250], [255, 107, 129], [123, 224, 178], [255, 201, 77], [96, 70, 190]])
    seeds, colours = [], []
    for ring, radius in enumerate((165, 265, 375)):
        for wedge in range(8):
            for extra in range(1 if ring == 0 else 2):
                angle = wedge * np.pi / 4 + extra * np.pi / 8 + ring * 0.2
                seeds.append((512 + radius * np.cos(angle), 512 + radius * np.sin(angle)))
                colours.append(palette[(ring * 2 + extra) % len(palette)])
    seeds, colours = np.array(seeds), np.array(colours, float)

    y, x = np.mgrid[0:S, 0:S].astype(float)
    dist = np.stack([np.hypot(x - sx, y - sy) for sx, sy in seeds])
    nearest = np.argsort(dist, axis=0)[:2]
    d1, d2 = np.take_along_axis(dist, nearest, axis=0)
    r = np.hypot(x - 512, y - 512)

    grain = rng.normal(0, 1, (64, 64))
    grain = np.asarray(Image.fromarray(((grain + 3) * 40).clip(0, 255).astype(np.uint8)).resize((S, S), Image.BICUBIC), float)
    shade = (1.12 - d1 / 430 + (grain - 120) / 900)[..., None]
    glass = colours[nearest[0]] * shade
    lead = np.array([13, 9, 20], float)
    picture = np.where(((d2 - d1) < 17)[..., None], lead, glass)
    picture = np.where((r > 448)[..., None], lead, picture)
    picture = np.where((np.abs(r - 456) < 13)[..., None], np.array([217, 212, 234], float), picture)
    picture = np.where((r < 128)[..., None], lead, picture)
    canvas = Image.fromarray(picture.clip(0, 255).astype(np.uint8))
    d = ImageDraw.Draw(canvas)
    d.ellipse((412, 412, 612, 612), fill="#ffd978", outline="#0d0914", width=14)
    d.polygon([(478, 456), (572, 512), (478, 568)], fill="#0d0914")
    tile(canvas, out)


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    melting_record(folder / "7.png")
    neon_sign(folder / "8.png")
    shattered_window(folder / "9.png")
    print("drew 7, 8, 9")
