# アプリのアイコンとスプラッシュの画像を作る。虫眼鏡の中にマイナス(「外して探す」)。
# 図形を距離関数で描き、輪郭は距離からなめらかにする。外部のライブラリは使わない。
# 使い方: python3 -I scripts/make-icons.py
import math
import os
import struct
import zlib

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
IMAGES = os.path.join(ROOT, "assets", "images")
ICON_BUNDLE = os.path.join(ROOT, "assets", "expo.icon")

# アプリの tint(src/theme/colors.ts のライトの tint)。白い記号とのコントラストは 5.8:1
BLUE = (0x00, 0x62, 0xCC)
WHITE = (0xFF, 0xFF, 0xFF)

# 記号の形(単位は記号の枠の幅。原点は枠の左上)
LENS_C = (0.44, 0.44)
LENS_R = 0.22
RING_W = 0.075
HANDLE_END = (0.76, 0.76)
HANDLE_R = 0.055
MINUS_HALF = 0.105
MINUS_R = 0.04
# 記号の外接の箱。ここを画像の中央に置く
BOX_MIN = LENS_C[0] - LENS_R - RING_W / 2
BOX_MAX = HANDLE_END[0] + HANDLE_R
BOX_C = (BOX_MIN + BOX_MAX) / 2
BOX_W = BOX_MAX - BOX_MIN


def capsule(px, py, ax, ay, bx, by, r):
    dx, dy = bx - ax, by - ay
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return math.hypot(px - ax - t * dx, py - ay - t * dy) - r


def glyph_distance(x, y):
    """記号までの距離(内側は負)"""
    ring = abs(math.hypot(x - LENS_C[0], y - LENS_C[1]) - LENS_R) - RING_W / 2
    k = (LENS_R + RING_W / 2) / math.sqrt(2)
    handle = capsule(x, y, LENS_C[0] + k, LENS_C[1] + k, *HANDLE_END, HANDLE_R)
    minus = capsule(x, y, LENS_C[0] - MINUS_HALF, LENS_C[1], LENS_C[0] + MINUS_HALF, LENS_C[1], MINUS_R)
    return min(ring, handle, minus)


def render(size, glyph_width, background, glyph_color=WHITE):
    """glyph_width: 画像の幅に対する記号の幅の割合。background が None なら透明"""
    scale = BOX_W / (glyph_width * size)  # 画素 → 記号の単位
    rows = []
    for py in range(size):
        row = bytearray([0])
        for px in range(size):
            x = BOX_C + (px + 0.5 - size / 2) * scale
            y = BOX_C + (py + 0.5 - size / 2) * scale
            d = glyph_distance(x, y) / scale  # 画素の単位の距離
            a = max(0.0, min(1.0, 0.5 - d))
            if background is None:
                row += bytes(glyph_color) + bytes([round(a * 255)])
            else:
                row += bytes(round(g * a + b * (1 - a)) for g, b in zip(glyph_color, background)) + b"\xff"
        rows.append(bytes(row))
    return png(size, size, b"".join(rows))


def solid(size, color):
    row = b"\x00" + (bytes(color) + b"\xff") * size
    return png(size, size, row * size)


def png(w, h, raw):
    def chunk(t, d):
        c = struct.pack(">I", len(d)) + t + d
        return c + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)

    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0))
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )


def glyph_svg(size=1024, glyph_width=0.62):
    """Icon Composer(assets/expo.icon)の層に使う、白い記号の SVG"""
    s = glyph_width * size / BOX_W

    def m(v):  # 記号の単位 → SVG の座標
        return round(size / 2 + (v - BOX_C) * s, 2)

    k = (LENS_R + RING_W / 2) / math.sqrt(2)
    return f"""<svg width="{size}" height="{size}" viewBox="0 0 {size} {size}" fill="none" xmlns="http://www.w3.org/2000/svg">
<circle cx="{m(LENS_C[0])}" cy="{m(LENS_C[1])}" r="{round(LENS_R * s, 2)}" stroke="white" stroke-width="{round(RING_W * s, 2)}"/>
<line x1="{m(LENS_C[0] + k)}" y1="{m(LENS_C[1] + k)}" x2="{m(HANDLE_END[0])}" y2="{m(HANDLE_END[1])}" stroke="white" stroke-width="{round(HANDLE_R * 2 * s, 2)}" stroke-linecap="round"/>
<line x1="{m(LENS_C[0] - MINUS_HALF)}" y1="{m(LENS_C[1])}" x2="{m(LENS_C[0] + MINUS_HALF)}" y2="{m(LENS_C[1])}" stroke="white" stroke-width="{round(MINUS_R * 2 * s, 2)}" stroke-linecap="round"/>
</svg>
"""


def write(path, data):
    with open(path, "wb") as f:
        f.write(data)
    print("wrote", os.path.relpath(path, ROOT))


# iOS 26 より前と、ストアの一覧に使う 1024 の正方形
write(os.path.join(IMAGES, "icon.png"), render(1024, 0.62, BLUE))
# Android のアダプティブアイコン。前景は中央 66% の安全領域に収める
write(os.path.join(IMAGES, "android-icon-foreground.png"), render(512, 0.42, None))
write(os.path.join(IMAGES, "android-icon-background.png"), solid(512, BLUE))
write(os.path.join(IMAGES, "android-icon-monochrome.png"), render(432, 0.42, None))
# スプラッシュ(背景色は app.json の expo-splash-screen で同じ青にする)
write(os.path.join(IMAGES, "splash-icon.png"), render(288, 0.9, None))
write(os.path.join(IMAGES, "favicon.png"), render(48, 0.7, BLUE))
# iOS 26 以降の Icon Composer の層
write(os.path.join(ICON_BUNDLE, "Assets", "glyph.svg"), glyph_svg().encode())
