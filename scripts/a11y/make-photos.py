# 単色の仮画像(400x300)を <出力先>/1.png〜11.png に書く。mock-hotpepper.cjs の写真に使う
# 使い方: python3 -I scripts/a11y/make-photos.py <出力先>
import os, struct, zlib, sys

out = sys.argv[1]
os.makedirs(out, exist_ok=True)
colors = [
    (196, 120, 80), (120, 160, 110), (90, 120, 170), (170, 140, 90), (150, 100, 140),
    (200, 90, 90), (110, 150, 160), (180, 160, 120), (130, 110, 90), (90, 140, 120), (160, 120, 170),
]

def png(w, h, rgb):
    row = b"\x00" + bytes(rgb) * w
    raw = row * h
    def chunk(t, d):
        c = struct.pack(">I", len(d)) + t + d
        return c + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))

for i, c in enumerate(colors, 1):
    with open(os.path.join(out, f"{i}.png"), "wb") as f:
        f.write(png(400, 300, c))
print("ok")
