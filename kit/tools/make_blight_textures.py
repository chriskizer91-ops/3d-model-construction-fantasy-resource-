# Textures for the CORRUPTED OLD GROWTH, in the colours of the corruption in his games (Eleven Altars and Altars of
# Thariea): near-black purple wood, purple and pink blossom, magenta glow (1.0, 0.12, 0.9).
#   blossom_cards — a 2 × 2 sheet of cut-out blossom:
#       left, top:     a round spray of five-petal blossom on dark twigs (pale pink edges, magenta hearts)
#       left, bottom:  the same, deeper violet
#       right column:  one long hanging cascade (weeping strands of blossom), full height
#   The blossom glows from its own colours (the material uses this sheet as its glow map too).
# Master 1024 px to textures_master/, game copy 512 px to tex/.
import numpy as np, cv2, math, os
from PIL import Image
import cairocffi as cairo

ROOT = '/home/claude/kit'; MASTER = ROOT + '/textures_master'; GAME = ROOT + '/tex'
S = 1024; C = S // 2
surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, S, S); cx = cairo.Context(surf)
TWIG = (0.10, 0.05, 0.12)

def stem(pts, w, col=TWIG):
    cx.move_to(*pts[0])
    for p in pts[1:]: cx.line_to(*p)
    cx.set_source_rgba(*col, 1); cx.set_line_width(w); cx.set_line_cap(cairo.LINE_CAP_ROUND); cx.stroke()

def flower(x, y, r, ang, edge, heart, rr):
    """five round petals, each shading from a pale edge to a magenta heart, with a bright centre"""
    for k in range(5):
        a = ang + k * 2 * math.pi / 5
        px, py = x + math.cos(a) * r * 0.55, y + math.sin(a) * r * 0.55
        g = cairo.RadialGradient(x, y, 0, x, y, r * 1.05)
        g.add_color_stop_rgba(0, *heart, 1); g.add_color_stop_rgba(1, *edge, 1)
        cx.save(); cx.translate(px, py); cx.rotate(a); cx.scale(1, 0.78)
        cx.arc(0, 0, r * 0.5, 0, 2 * math.pi); cx.restore()
        cx.set_source(g); cx.fill()
        # the little notch at each petal tip, as on a cherry blossom
        cx.arc(x + math.cos(a) * r * 1.02, y + math.sin(a) * r * 1.02, r * 0.09, 0, 2 * math.pi); cx.set_operator(cairo.OPERATOR_CLEAR); cx.fill(); cx.set_operator(cairo.OPERATOR_OVER)
    cx.arc(x, y, r * 0.2, 0, 2 * math.pi); cx.set_source_rgba(1.0, 0.85, 0.98, 1); cx.fill()
    for k in range(6):   # stamens
        a = rr.uniform(0, 6.28); cx.arc(x + math.cos(a) * r * 0.32, y + math.sin(a) * r * 0.32, r * 0.06, 0, 6.3); cx.set_source_rgba(1.0, 0.35, 0.9, 1); cx.fill()

PAL = {'pink': [((0.98, 0.80, 0.95), (0.86, 0.22, 0.72)), ((0.93, 0.70, 0.98), (0.70, 0.20, 0.80)), ((0.99, 0.88, 0.97), (0.95, 0.30, 0.70))],
       'violet': [((0.80, 0.66, 0.98), (0.55, 0.12, 0.78)), ((0.88, 0.62, 0.96), (0.78, 0.14, 0.70)), ((0.72, 0.56, 0.95), (0.45, 0.10, 0.70))]}

def spray(ox, oy, seed, pal):
    rr = np.random.default_rng(seed); twigs = []
    def grow(x, y, a, L, w, d):
        x2, y2 = x + math.cos(a) * L, y + math.sin(a) * L; twigs.append(((x, y), (x2, y2), w))
        if d < 3:
            for s in (-1, 1):
                if d < 2 or rr.random() < 0.85: grow(x2, y2, a + s * rr.uniform(0.35, 0.75), L * rr.uniform(0.6, 0.75), w * 0.65, d + 1)
    for a0 in (-0.5, 0, 0.5): grow(ox + C / 2, oy + C - 12, -math.pi / 2 + a0, C * (0.22 if a0 else 0.27), 7, 0)
    for (a, b, w) in twigs: stem([a, b], w)
    pts = []
    for (a, b, w) in twigs:
        for k in range(16):
            s = rr.uniform(0.2, 1.0); px, py = a[0] + (b[0] - a[0]) * s + rr.normal(0, 9), a[1] + (b[1] - a[1]) * s + rr.normal(0, 9)
            if math.hypot(px - (ox + C / 2), py - (oy + C * 0.46)) < C * 0.45: pts.append((px, py))
    rr.shuffle(pts)
    for (px, py) in pts[:420]:
        e, h = PAL[pal][rr.integers(3)]; k = rr.uniform(0.88, 1.08)
        flower(px, py, rr.uniform(11, 19), rr.uniform(0, 6.28), tuple(min(1, c * k) for c in e), h, rr)

def cascade(ox, oy, w, h, seed):
    """weeping strands: thin dark threads hanging from the top, blossom clustered along them, thinning at the ends"""
    rr = np.random.default_rng(seed)
    for s in range(11):
        x0 = ox + w * (0.08 + 0.84 * s / 10) + rr.uniform(-12, 12); L = h * rr.uniform(0.6, 0.97)
        pts = [(x0 + 10 * math.sin(t * 2.3 + s), oy + 6 + t * L) for t in np.linspace(0, 1, 30)]
        stem(pts, 2.2)
        for t in np.linspace(0.02, 1, 46):
            px, py = x0 + 10 * math.sin(t * 2.3 + s) + rr.normal(0, 11 * (1 - t * 0.5)), oy + 6 + t * L + rr.normal(0, 5)
            if rr.random() < 1 - t * 0.55:
                e, hh = PAL['pink' if s % 3 else 'violet'][rr.integers(3)]
                flower(px, py, rr.uniform(9, 15) * (1 - t * 0.35), rr.uniform(0, 6.28), e, hh, rr)

spray(0, 0, 1, 'pink'); spray(0, C, 2, 'violet'); cascade(C, 0, C, S, 3)

buf = np.frombuffer(surf.get_data(), np.uint8).reshape(S, S, 4).copy()
a = buf[..., 3:4].astype(np.float32) / 255
rgb = np.where(a > 0, buf[..., [2, 1, 0]].astype(np.float32) / np.maximum(a, 1e-3), 0)
alpha = buf[..., 3]; rgbI = np.clip(rgb, 0, 255).astype(np.uint8); mask = (alpha > 0).astype(np.uint8)
for _ in range(6):
    dil = cv2.dilate(rgbI, np.ones((3, 3), np.uint8)); m2 = cv2.dilate(mask, np.ones((3, 3), np.uint8))
    rgbI = np.where(mask[..., None] > 0, rgbI, dil); mask = m2
img = np.dstack([rgbI, alpha])
Image.fromarray(img, 'RGBA').save(f'{MASTER}/blossom_cards.png')
Image.fromarray(img, 'RGBA').resize((512, 512), Image.LANCZOS).save(f'{GAME}/blossom_cards.png', optimize=True)
print('blossom_cards', os.path.getsize(f'{GAME}/blossom_cards.png') // 1024, 'KB')
