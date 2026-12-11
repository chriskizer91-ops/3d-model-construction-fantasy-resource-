# Textures for the GIANT TREES (old-growth forest), made from scratch, tileable.
#   bark   — deep vertical furrows between long corky ridges, broken across by cracks, with lichen.
#            One bark for every giant; each kind of tree tints it its own way (redwood red-brown,
#            oak grey-brown, dead wood bleached silver) through the model's own colours.
#   leaf_cards — a 2 × 2 sheet of cut-out sprays for the canopies: two broadleaf (oak-like) sprays
#            on the left, two flat needle fronds (redwood-like) on the right.
# Masters at 1024 px go to textures_master/ (with the bark height map); the 512 px game copies to tex/.
import numpy as np, cv2, os, math
from PIL import Image
import cairocffi as cairo

ROOT = '/home/claude/kit'; MASTER = ROOT + '/textures_master'; GAME = ROOT + '/tex'
N = 1024
rng = np.random.default_rng(23)

def fnoise(n, fx, fy, power=2.0, seed=0):
    """Tileable noise from random-phase Fourier waves. fx, fy stretch it: fy < fx makes it long in y."""
    r = np.random.default_rng(seed)
    kx = np.fft.fftfreq(n)[None, :] * n / fx; ky = np.fft.fftfreq(n)[:, None] * n / fy
    k = np.sqrt(kx ** 2 + ky ** 2); k[0, 0] = 1
    spec = (r.standard_normal((n, n)) + 1j * r.standard_normal((n, n))) / k ** power; spec[0, 0] = 0
    out = np.real(np.fft.ifft2(spec)); out -= out.mean(); return out / out.std()

def normal_from_height(h, strength):
    hp = np.pad(h, 1, mode='wrap')
    dx = (hp[1:-1, 2:] - hp[1:-1, :-2]) * strength; dy = (hp[2:, 1:-1] - hp[:-2, 1:-1]) * strength
    n = np.dstack([-dx, dy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True); return n * 0.5 + 0.5

# ---------------------------------------------------------------- bark
# The tile covers 2.5 m around the trunk and 4 m up it (the models' texture coordinates say so).
y, x = np.mgrid[0:N, 0:N].astype(np.float32) / N            # 0..1 across and up the tile
warp = fnoise(N, 4, 1.0, 2.4, 1) * 0.022 + fnoise(N, 16, 3, 1.8, 2) * 0.010     # ridges wander gently, long in y
RIDGES = 16                                                  # ridges across 2.5 m: about 16 cm apart
v = (x + warp) * RIDGES; col = np.floor(v); fr = v - col
ridge = 1 - np.abs(fr - 0.5) * 2                              # 1 on a ridge's crown, 0 in a furrow
width = 0.62 + 0.18 * (fnoise(N, 10, 2, 2, 3) * 0.5)          # some ridges fat, some thin; neighbours merge and split
ridge = np.clip((ridge - (1 - width)) / np.maximum(0.05, width), 0, 1) ** 0.55
# cracks across each ridge: every ridge is broken into plates 25–60 cm long, each column at its own offset
colid = (col.astype(np.int64) % RIDGES)
offs = rng.uniform(0, 1, RIDGES)[colid]; rate = rng.uniform(5, 11, RIDGES)[colid]
cy = (y * rate + offs + fnoise(N, 8, 8, 2, 4) * 0.08) % 1.0
crack = np.clip(1 - np.abs(cy - 0.5) * 2 / (0.10 + 0.08 * np.abs(fnoise(N, 30, 30, 1.5, 11))), 0, 1) ** 1.5   # ragged crack band
plate = ridge * (1 - 0.45 * crack) * (0.75 + 0.25 * rng.uniform(0, 1, (RIDGES, 64))[colid, (np.floor(y * rate + offs).astype(np.int64) % 64)])   # each plate its own height
fibre = fnoise(N, 120, 14, 1.2, 5) * 0.06 + fnoise(N, 40, 6, 1.6, 6) * 0.05    # stringy fibres along the grain
H = plate * 0.85 + fibre + fnoise(N, 4, 4, 2.4, 7) * 0.05
H = (H - H.min()) / (H.max() - H.min())

deep = np.array([0.10, 0.075, 0.06]); mid = np.array([0.33, 0.27, 0.22]); top = np.array([0.52, 0.46, 0.40])
t = H[..., None]
alb = np.where(t < 0.45, deep + (mid - deep) * (t / 0.45), mid + (top - mid) * ((t - 0.45) / 0.55))
alb *= (0.92 + 0.07 * fnoise(N, 8, 4, 2, 8))[..., None]
# lichen and moss: pale grey-green patches sitting on the ridge crowns
lich = np.clip(fnoise(N, 18, 18, 2.0, 9) * 0.8 - 1.1, 0, 1) * (H > 0.6)
alb = alb * (1 - lich[..., None] * 0.7) + np.array([0.52, 0.56, 0.44]) * lich[..., None] * 0.7
alb = np.clip(alb, 0, 1)
Image.fromarray((alb * 255).astype(np.uint8)).save(f'{MASTER}/bark_color.png')
Image.fromarray((normal_from_height(H, 9.0) * 255).astype(np.uint8)).save(f'{MASTER}/bark_normal.png')
np.save(f'{MASTER}/bark_height.npy', H.astype(np.float16))
Image.fromarray((alb * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS).save(f'{GAME}/bark_color.jpg', quality=86)
Hs = cv2.resize(H, (512, 512), interpolation=cv2.INTER_AREA)
Image.fromarray((normal_from_height(Hs, 4.5) * 255).astype(np.uint8)).save(f'{GAME}/bark_normal.jpg', quality=86)

# ---------------------------------------------------------------- leaf cards
S = 1024; C = S // 2
surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, S, S); cx = cairo.Context(surf)
r = np.random.default_rng(31)

def leaf(cx, x, y, ang, L, W, col, lobes):
    """One leaf: a stalked blade, lobed like an oak leaf when lobes > 0."""
    cx.save(); cx.translate(x, y); cx.rotate(ang)
    cx.move_to(0, 0)
    n = 18; pts = []
    for i in range(n + 1):
        s = i / n; w = W * math.sin(math.pi * s) ** 0.8
        if lobes: w *= 0.72 + 0.28 * abs(math.sin(s * math.pi * lobes))
        pts.append((s * L, w))
    for p in pts: cx.line_to(*p)
    for p in reversed(pts): cx.line_to(p[0], -p[1])
    cx.close_path(); cx.set_source_rgba(*col, 1); cx.fill()
    cx.move_to(0, 0); cx.line_to(L * 0.9, 0); cx.set_source_rgba(col[0] * 0.7, col[1] * 0.75, col[2] * 0.6, 1); cx.set_line_width(max(1, W * 0.12)); cx.stroke()
    cx.restore()

def stem(cx, pts, w, col):
    cx.move_to(*pts[0])
    for p in pts[1:]: cx.line_to(*p)
    cx.set_source_rgba(*col, 1); cx.set_line_width(w); cx.set_line_cap(cairo.LINE_CAP_ROUND); cx.stroke()

GREENS = [(0.24, 0.36, 0.12), (0.30, 0.42, 0.14), (0.20, 0.30, 0.10), (0.36, 0.46, 0.18), (0.27, 0.34, 0.12)]
def broad_spray(ox, oy, seed):
    """A broadleaf spray filling one cell: branching twigs, leaves along them, rounded outline (stalk at the bottom)."""
    rr = np.random.default_rng(seed)
    twigs = []
    def grow(x, y, a, L, w, d):
        x2, y2 = x + math.cos(a) * L, y + math.sin(a) * L
        twigs.append(((x, y), (x2, y2), w))
        if d < 3:
            for s in (-1, 1):
                if d < 2 or rr.random() < 0.8: grow(x2, y2, a + s * rr.uniform(0.35, 0.7), L * rr.uniform(0.6, 0.75), w * 0.65, d + 1)
    for a0 in (-0.45, 0, 0.45): grow(ox + C / 2, oy + C - 14, -math.pi / 2 + a0 + rr.uniform(-0.1, 0.1), C * (0.24 if a0 else 0.28), 7, 0)
    for (a, b, w) in twigs: stem(cx, [a, b], w, (0.24, 0.17, 0.11))
    for (a, b, w) in twigs:
        for k in range(14):
            s = rr.uniform(0.15, 1.0); px, py = a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s
            base = math.atan2(b[1] - a[1], b[0] - a[0]); ang = base + rr.choice([-1, 1]) * rr.uniform(0.5, 1.3)
            L = rr.uniform(30, 52)
            # keep the spray's outline round: shorten leaves near the cell edge
            ex, ey = px + math.cos(ang) * L, py + math.sin(ang) * L
            d = math.hypot(ex - (ox + C / 2), ey - (oy + C * 0.47))
            if d > C * 0.48: continue
            g = GREENS[rr.integers(len(GREENS))]; k2 = rr.uniform(0.85, 1.2)
            leaf(cx, px, py, ang, L, L * 0.33, tuple(min(1, c * k2) for c in g), 3.5)

def needle_frond(ox, oy, seed):
    """A flat redwood-like frond: a main stem up the cell, side shoots, short flat needles in two rows."""
    rr = np.random.default_rng(seed)
    shoots = []
    for (bx, tx, ty, sc) in ((C / 2, C / 2 + rr.uniform(-20, 20), 16, 1.0), (C / 2, C * 0.12, C * 0.3, 0.72), (C / 2, C * 0.88, C * 0.3, 0.72)):
      base = (ox + bx, oy + C - 10); top = (ox + tx, oy + ty)
      shoots.append((base, top, 5))
      for i in range(9):
        s = 0.12 + i * 0.095; px, py = base[0] + (top[0] - base[0]) * s, base[1] + (top[1] - base[1]) * s
        da = math.atan2(top[1] - base[1], top[0] - base[0])
        for side in (-1, 1):
            L = C * 0.30 * sc * (1 - s) ** 0.6 * rr.uniform(0.8, 1.05); a = da + side * rr.uniform(0.75, 1.05)
            shoots.append(((px, py), (px + math.cos(a) * L, py + math.sin(a) * L), 3))
    for (a, b, w) in shoots: stem(cx, [a, b], w, (0.30, 0.22, 0.12))
    for (a, b, w) in shoots:
        L = math.hypot(b[0] - a[0], b[1] - a[1]); ang = math.atan2(b[1] - a[1], b[0] - a[0]); n = int(L / 5)
        for k in range(n):
            s = (k + 0.5) / n; px, py = a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s
            nl = (17 if w > 4 else 13) * (1 - 0.55 * s) + rr.uniform(-2, 2)
            for side in (-1, 1):
                g = rr.uniform(0.85, 1.15); col = (0.14 * g, 0.27 * g, 0.12 * g) if rr.random() < 0.7 else (0.22 * g, 0.34 * g, 0.14 * g)
                leaf(cx, px, py, ang + side * 1.15, nl, 2.6, col, 0)

broad_spray(0, 0, 1); broad_spray(0, C, 2); needle_frond(C, 0, 3); needle_frond(C, C, 4)
buf = np.frombuffer(surf.get_data(), np.uint8).reshape(S, S, 4).copy()      # BGRA, premultiplied
a = buf[..., 3:4].astype(np.float32) / 255
rgb = np.where(a > 0, buf[..., [2, 1, 0]].astype(np.float32) / np.maximum(a, 1e-3), 0)
img = np.dstack([np.clip(rgb, 0, 255), buf[..., 3]]).astype(np.uint8)
# bleed colour into the transparent border so mip levels don't fringe dark
alpha = img[..., 3]; rgbI = img[..., :3].copy(); mask = (alpha > 0).astype(np.uint8)
for _ in range(6):
    dil = cv2.dilate(rgbI, np.ones((3, 3), np.uint8)); m2 = cv2.dilate(mask, np.ones((3, 3), np.uint8))
    rgbI = np.where(mask[..., None] > 0, rgbI, dil); mask = m2
img = np.dstack([rgbI, alpha])
Image.fromarray(img, 'RGBA').save(f'{MASTER}/leaf_cards.png')
Image.fromarray(img, 'RGBA').resize((512, 512), Image.LANCZOS).save(f'{GAME}/leaf_cards.png', optimize=True)
for f in ('bark_color.jpg', 'bark_normal.jpg', 'leaf_cards.png'): print(f, os.path.getsize(f'{GAME}/{f}') // 1024, 'KB')
