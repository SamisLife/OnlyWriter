"""Draws the lamp icon at each size Chrome needs. Run: python3 tools/make_icons.py"""
import math
import struct
import zlib
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "icons"
AA = 4


def inside(px, py, poly):
    hit = False
    for (x1, y1), (x2, y2) in zip(poly, poly[1:] + poly[:1]):
        if (y1 > py) != (y2 > py) and px < (x2 - x1) * (py - y1) / (y2 - y1) + x1:
            hit = not hit
    return hit


def near(px, py, ax, ay, bx, by):
    t = max(0, min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
    return math.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay))


SHADE = [(0.40, 0.17), (0.54, 0.25), (0.60, 0.52), (0.17, 0.31)]
BEAM = [(0.17, 0.31), (0.60, 0.52), (0.50, 0.85), (0.09, 0.85)]


def color(x, y, bold):
    """Color at a point, with x and y from 0 to 1. None is see-through."""
    r = 0.22
    dx, dy = max(r - x, x - 1 + r, 0), max(r - y, y - 1 + r, 0)
    if math.hypot(dx, dy) > r:
        return None
    if near(x, y, 0.385, 0.415, 0.385, 0.42) < 0.075 and not inside(x, y, SHADE):
        return (255, 232, 190)
    if inside(x, y, SHADE):
        return (243, 239, 233)
    if near(x, y, 0.55, 0.27, 0.82, 0.48) < bold or near(x, y, 0.82, 0.48, 0.70, 0.83) < bold:
        return (150, 150, 153)
    if near(x, y, 0.60, 0.85, 0.80, 0.85) < bold * 1.2:
        return (150, 150, 153)
    if inside(x, y, BEAM):
        k = 1 - (y - 0.31) / 0.75
        return tuple(round(a + (b - a) * k) for a, b in zip((70, 38, 14), (255, 176, 88)))
    return (17, 17, 19)


def png(size):
    bold = 0.045 if size <= 32 else 0.03
    rows = b""
    for j in range(size):
        rows += b"\0"
        for i in range(size):
            total = [0, 0, 0, 0]
            for v in range(AA):
                for u in range(AA):
                    c = color((i + (u + 0.5) / AA) / size, (j + (v + 0.5) / AA) / size, bold)
                    if c:
                        total = [total[0] + c[0], total[1] + c[1], total[2] + c[2], total[3] + 1]
            n = total[3]
            rows += bytes([*(round(t / n) if n else 0 for t in total[:3]), round(255 * n / AA**2)])

    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))

    head = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", head) + chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b"")


for size in (16, 32, 48, 128):
    (OUT / f"{size}.png").write_bytes(png(size))
