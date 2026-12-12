"""Logo ideas 13 (pixel art) and 18 (a real 3D render), drawn with Pillow and numpy.

Run:  python design/logo/draw2.py design/logo/out
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image

# The left half of a skull wearing headphones; the right half is its mirror image.
SKULL = """
................
................
...........hhhhh
........hhhhhhhh
......hhhkkkkkkk
.....hhkkwwwwwww
....hhkwwwwwwwww
....hkwwwwwwwwww
...hhkwwwwwwwwww
...hkwwwwwwwwwww
..kkkkwwwwwwwwww
.krrrRkwwwwwwwww
krrrrRkwwkkkkwww
krrrrRkwkkkkkkww
krrrrRkwkkeekkww
krrrrRkwkkeekkww
krrrrRkwwkkkkwwk
.krrrRkswwwwwwkk
..kkkkksswwwwwkk
.....kssswwwwwww
......kkkswwwwww
........kwwwwwww
........kwwkwwkw
........kwwkwwkw
........kswwwwww
.........kkkkkkk
"""

PIXELS = {
    ".": (0, 0, 0, 0),
    "k": (26, 14, 36, 255),
    "w": (240, 234, 255, 255),
    "s": (188, 174, 224, 255),
    "r": (224, 36, 90, 255),
    "R": (140, 18, 62, 255),
    "e": (255, 92, 130, 255),
    "h": (143, 108, 245, 255),
}


def pixel_skull(out: Path) -> None:
    """Every character above becomes one square block."""
    rows = SKULL.split()
    assert all(len(row) == 16 for row in rows), [len(row) for row in rows]
    art = np.array([[PIXELS[c] for c in row + row[::-1]] for row in rows], np.uint8)
    canvas = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    canvas.paste(Image.fromarray(art), (0, (32 - len(rows)) // 2))
    canvas.resize((512, 512), Image.NEAREST).save(out)


def candy_play(out: Path) -> None:
    """A thick rounded play button in oil-slick glass, rendered by marching a ray from each pixel to its surface."""
    size = 1024
    u, v = np.meshgrid(np.linspace(-1.08, 1.08, size), np.linspace(1.08, -1.08, size))
    origin = np.stack([u, v, np.full_like(u, 3.0)], -1)

    def turn(p: np.ndarray) -> np.ndarray:
        """Tilt the shape a little, so its thickness shows."""
        a, b = -0.42, 0.30
        x, y, z = p[..., 0], p[..., 1], p[..., 2]
        x, z = x * np.cos(a) - z * np.sin(a), x * np.sin(a) + z * np.cos(a)
        y, z = y * np.cos(b) - z * np.sin(b), y * np.sin(b) + z * np.cos(b)
        return np.stack([x, y, z], -1)

    def distance(p: np.ndarray) -> np.ndarray:
        """How far a point is from the surface: a triangle pointing right, extruded and rounded."""
        q = turn(p)
        x, y, z = q[..., 0] + 0.10, q[..., 1], q[..., 2]
        # Distance to a flat equilateral triangle pointing right (half side r), exact also outside its corners.
        r, k = 0.62, np.sqrt(3.0)
        a, b = np.abs(y) - r, x + r / k
        fold = a + k * b > 0
        a, b = np.where(fold, (a - k * b) / 2, a), np.where(fold, (-k * a - b) / 2, b)
        a = a - np.clip(a, -2 * r, 0)
        flat = -np.hypot(a, b) * np.sign(b)
        w = np.stack([flat, np.abs(z) - 0.03], -1)
        outside = np.linalg.norm(np.maximum(w, 0), axis=-1)
        return np.minimum(np.maximum(w[..., 0], w[..., 1]), 0) + outside - 0.27

    depth = np.zeros_like(u)
    ray = np.array([0.0, 0.0, -1.0])
    for _ in range(90):
        depth = np.minimum(depth + 0.8 * distance(origin + ray * depth[..., None]), 8)
    point = origin + ray * depth[..., None]
    hit = distance(point) < 0.004

    e = 0.002
    normal = np.stack([distance(point + d) - distance(point - d) for d in (np.array([e, 0, 0]), np.array([0, e, 0]), np.array([0, 0, e]))], -1)
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True) + 1e-9
    facing = np.clip(normal[..., 2], 0, 1)

    # Colour swings with the surface direction, like a soap bubble.
    phase = normal[..., 0] * 0.55 - normal[..., 1] * 0.75 + v * 0.20 - u * 0.12
    colour = np.stack([0.66 + 0.34 * np.cos(2 * np.pi * (phase * 0.75 + o)) for o in (0.00, 0.62, 0.36)], -1)

    def shine(direction: tuple[float, float, float], power: int) -> np.ndarray:
        light = np.array(direction) / np.linalg.norm(direction)
        reflected = 2 * (normal @ light)[..., None] * normal - light
        return np.clip(reflected[..., 2], 0, 1) ** power

    diffuse = np.clip(normal @ (np.array([-0.5, 0.7, 0.55]) / 1.0), 0, 1)
    shaded = colour * (0.45 + 0.6 * diffuse)[..., None]
    shaded += (shine((-0.5, 0.7, 0.6), 40) * 0.9 + shine((0.8, -0.1, 0.5), 18) * 0.35)[..., None]
    shaded += ((1 - facing) ** 3 * 0.55)[..., None] * np.array([0.75, 0.6, 1.0])

    rgba = np.dstack([np.clip(shaded, 0, 1) * 255, hit * 255]).astype(np.uint8)
    Image.fromarray(rgba, "RGBA").resize((512, 512), Image.LANCZOS).save(out)


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    pixel_skull(folder / "13.png")
    candy_play(folder / "18.png")
    print("drew 13, 18")
