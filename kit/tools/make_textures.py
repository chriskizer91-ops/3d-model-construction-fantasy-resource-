# THE TEXTURE PACK — seamless 512 px tiles for every kit piece.
# The stone LAYOUT is made seamless here (courses line up when the texture repeats);
# every stone's FACE (colour, mottling, speckle, gold lichen) is cut from his paintings.
import numpy as np, cv2, os, json
from PIL import Image
rng = np.random.default_rng(7)
R = '/home/claude/chriskizer91-ops/fantasy-item-modeling-resource-/collections/altar-pieces-and-places/art/refs/'
OUT = '/home/claude/kit/tex'; os.makedirs(OUT, exist_ok=True)
N = 1024          # work size; saved at 512
META = {}

def load(p, box=None):
    im = np.asarray(Image.open(p).convert('RGB')).astype(np.float32) / 255
    if box: x0, y0, x1, y1 = box; im = im[y0:y1, x0:x1]
    return im

# ---------------------------------------------------------------- stone face bank
def stone_bank(img, scale=4, min_area=0.004):
    big = cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
    L = big.mean(2)
    local = cv2.GaussianBlur(L, (0, 0), 18)
    joint = (L < local - 0.035).astype(np.uint8)
    joint = cv2.morphologyEx(joint, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    face = (1 - joint).astype(np.uint8)
    face = cv2.morphologyEx(face, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
    n, lab, stats, _ = cv2.connectedComponentsWithStats(face, 4)
    H, W = L.shape; out = []
    for i in range(1, n):
        x, y, w, h, a = stats[i]
        if a < min_area * H * W or a > 0.25 * H * W or w < 40 or h < 25: continue
        if a / (w * h) < 0.55: continue
        sx, sy = int(w * 0.14), int(h * 0.16)
        p = big[y + sy:y + h - sy, x + sx:x + w - sx]
        if p.shape[0] < 16 or p.shape[1] < 16: continue
        out.append(p)
    return out

def flatten(p):
    # remove the painting's light gradient across one stone, keep its own mottling
    L = p.mean(2, keepdims=True); blur = cv2.GaussianBlur(L[..., 0], (0, 0), max(p.shape[:2]) / 3)[..., None]
    return np.clip(p / np.maximum(blur, 0.05) * L.mean(), 0, 1)

wall = load(R + 'u4-the-castle-gatehouse/gate-passage-interior-four-walls.png', (1020, 150, 1462, 400))
hall = load(R + 'u4-the-castle-gatehouse/great-hall-interior-four-walls.png', (1290, 840, 1462, 918))
tower = load(R + 'u4-the-castle-gatehouse/exterior-four-views.png', (440, 1140, 620, 1260))
RAW = [flatten(p) for p in stone_bank(wall)]
# keep only true stone faces: colour close to the typical mauve stone, no wood, glass, gold or flowers
means = np.array([p.reshape(-1, 3).mean(0) for p in RAW]); med = np.median(means, 0)
def ok(p, m):
    hsv = cv2.cvtColor((p * 255).astype(np.uint8), cv2.COLOR_RGB2HSV).reshape(-1, 3)
    sat = hsv[:, 1].mean() / 255
    return np.linalg.norm(m - med) < 0.14 and sat < 0.55 and p.shape[0] >= 24 and p.shape[1] >= 36
BANK = [p for p, m in zip(RAW, means) if ok(p, m)]
print('stone faces cut from his paintings:', len(RAW), 'kept after the stone-colour check:', len(BANK))
MORTAR = np.percentile(wall.reshape(-1, 3), 6, axis=0)

def noise(n, s, octaves=4, seed=0):
    r = np.random.default_rng(seed); acc = np.zeros((n, n), np.float32); amp = 1
    for o in range(octaves):
        k = max(2, int(n / s * 2 ** o)); g = r.standard_normal((k, k)).astype(np.float32)
        acc += amp * cv2.resize(np.tile(g, (3, 3)), (n * 3, n * 3), interpolation=cv2.INTER_CUBIC)[n:2 * n, n:2 * n]
        amp *= 0.5
    return acc / 1.9

def normal_from_height(h, strength):
    # tileable Sobel (wrap), OpenGL convention: green = up
    hp = np.pad(h, 1, mode='wrap')
    dx = (hp[1:-1, 2:] - hp[1:-1, :-2]) * strength
    dy = (hp[2:, 1:-1] - hp[:-2, 1:-1]) * strength
    n = np.dstack([-dx, dy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    return n * 0.5 + 0.5

MASTER = '/home/claude/kit/tex_master'; os.makedirs(MASTER, exist_ok=True)
def save(name, albedo, height=None, strength=6.0, size_m=None, note=''):
    full = Image.fromarray((np.clip(albedo, 0, 1) * 255).astype(np.uint8)); full.save(f'{MASTER}/{name}_color.png')
    if height is not None:
        Image.fromarray((normal_from_height(height, strength) * 255).astype(np.uint8)).save(f'{MASTER}/{name}_normal.png')
        np.save(f'{MASTER}/{name}_height.npy', height.astype(np.float16))
    a = full.resize((512, 512), Image.LANCZOS)
    a.save(f'{OUT}/{name}_color.jpg', quality=85)
    if height is not None:
        nm = normal_from_height(cv2.resize(height, (512, 512), interpolation=cv2.INTER_AREA), strength * 512 / N)
        Image.fromarray((nm * 255).astype(np.uint8)).save(f'{OUT}/{name}_normal.jpg', quality=85)
    META[name] = {'metres': size_m, 'note': note}

def paste_wrap(canvas, img, x, y, mask=None):
    H, W = canvas.shape[:2]; h, w = img.shape[:2]
    for dy in (0, -H, H):
        for dx in (0, -W, W):
            x0, y0 = x + dx, y + dy
            xa, ya, xb, yb = max(0, x0), max(0, y0), min(W, x0 + w), min(H, y0 + h)
            if xa >= xb or ya >= yb: continue
            sub = img[ya - y0:yb - y0, xa - x0:xb - x0]
            if mask is None: canvas[ya:yb, xa:xb] = sub
            else:
                m = mask[ya - y0:yb - y0, xa - x0:xb - x0]
                canvas[ya:yb, xa:xb] = canvas[ya:yb, xa:xb] * (1 - m) + sub * m

def rounded_mask(w, h, bevel):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.minimum.reduce([xx + 0.5, w - 0.5 - xx, yy + 0.5, h - 0.5 - yy])
    return np.clip(d / bevel, 0, 1)

def stone_tile(name, size_m, courses, len_range, joint_m, bevel_m, tint=(1, 1, 1), seed=1, darker=1.0, grass=0.0):
    r = np.random.default_rng(seed)
    px = N / size_m
    col = np.ones((N, N, 3), np.float32) * MORTAR * 0.85
    hgt = np.zeros((N, N), np.float32)
    ch = N / courses
    for k in range(courses):
        # stone lengths that sum exactly to the tile width (so the pattern repeats)
        lens = []; tot = 0
        while tot < size_m - len_range[0]: l = r.uniform(*len_range); lens.append(l); tot += l
        lens = np.array(lens) * size_m / sum(lens)
        x = r.uniform(0, N); y0 = int(round(k * ch)); y1 = int(round((k + 1) * ch))
        for L in lens:
            w = int(round(L * px)); jp = int(joint_m * px)
            sw, sh = w - 2 * jp, (y1 - y0) - 2 * jp
            face = BANK[r.integers(len(BANK))]
            if r.random() < 0.5: face = face[:, ::-1]
            f = cv2.resize(face, (sw, sh), interpolation=cv2.INTER_CUBIC) * np.array(tint) * darker * r.uniform(0.88, 1.12)
            m = rounded_mask(sw, sh, bevel_m * px)
            shade = (0.62 + 0.38 * np.sqrt(m))[..., None]
            paste_wrap(col, f * shade, int(x) + jp, y0 + jp)
            pill = (np.sqrt(m) * (0.6 + 0.4 * np.sin(np.pi * np.linspace(0, 1, sw))[None, :] * np.sin(np.pi * np.linspace(0, 1, sh))[:, None]))
            hc = hgt.copy(); paste_wrap(hc, pill.astype(np.float32), int(x) + jp, y0 + jp); hgt = np.maximum(hgt, hc)
            x += w
    hgt += noise(N, 64, 3, seed) * 0.06
    if grass > 0:   # moss and grass in the joints
        g = (hgt < 0.15).astype(np.float32) * np.clip(noise(N, 90, 3, seed + 5) + grass, 0, 1)
        mossc = np.array([0.30, 0.36, 0.14])
        col = col * (1 - g[..., None] * 0.85) + mossc * g[..., None] * 0.85 * (0.7 + 0.6 * noise(N, 12, 2, seed + 9)[..., None])
    save(name, col, hgt, 7.0, size_m, f'{courses} courses, stones {len_range[0]}-{len_range[1]} m')

def flag_tile(name, size_m, seed=3):
    r = np.random.default_rng(seed); px = N / size_m
    col = np.ones((N, N, 3), np.float32) * MORTAR * 0.7; hgt = np.zeros((N, N), np.float32)
    rows = []; y = 0
    while y < size_m - 0.3: h = r.uniform(0.45, 0.8); rows.append(h); y += h
    rows = np.array(rows) * size_m / sum(rows); y = 0
    for hrow in rows:
        lens = []; tot = 0
        while tot < size_m - 0.4: l = r.uniform(0.5, 1.0); lens.append(l); tot += l
        lens = np.array(lens) * size_m / sum(lens); x = r.uniform(0, N)
        for L in lens:
            w, h = int(L * px), int(hrow * px); jp = int(0.02 * px)
            face = BANK[r.integers(len(BANK))]
            f = cv2.resize(face, (w - 2 * jp, h - 2 * jp)) * 0.82 * r.uniform(0.85, 1.1) * np.array([0.95, 0.95, 1.0])
            m = rounded_mask(w - 2 * jp, h - 2 * jp, 0.04 * px)
            paste_wrap(col, f * (0.7 + 0.3 * np.sqrt(m))[..., None], int(x) + jp, int(y * px) + jp)
            hc = hgt.copy(); paste_wrap(hc, np.sqrt(m).astype(np.float32), int(x) + jp, int(y * px) + jp); hgt = np.maximum(hgt, hc)
            x += w
        y += hrow
    g = (hgt < 0.2).astype(np.float32) * np.clip(noise(N, 80, 3, 11) + 0.35, 0, 1)
    col = col * (1 - g[..., None] * 0.9) + np.array([0.28, 0.34, 0.13]) * g[..., None] * 0.9 * (0.7 + 0.6 * noise(N, 10, 2, 4)[..., None])
    hgt += noise(N, 40, 3, 6) * 0.08
    save(name, col, hgt, 6.0, size_m, 'flagstones with moss in the joints')

def rubble_tile(name, size_m, seed=5):
    # rough random stones (cores of broken walls, rubble piles)
    r = np.random.default_rng(seed); px = N / size_m
    pts = r.uniform(0, N, (int(size_m * size_m * 11), 2))
    yy, xx = np.mgrid[0:N, 0:N]
    best = np.full((N, N), 1e9, np.float32); second = np.full((N, N), 1e9, np.float32); idx = np.zeros((N, N), np.int32)
    for i, (px_, py_) in enumerate(pts):
        dx = np.abs(xx - px_); dx = np.minimum(dx, N - dx); dy = np.abs(yy - py_); dy = np.minimum(dy, N - dy)
        d = np.sqrt(dx * dx + dy * dy).astype(np.float32)
        sm = d < best; second = np.where(sm, best, np.minimum(second, d)); best = np.where(sm, d, best); idx = np.where(sm, i, idx)
    gap = (second - best) / 2                                   # distance to the cell edge, in pixels
    dome = np.clip(gap / (0.09 * px), 0, 1) ** 0.6               # each stone a rough lump
    hgt = dome + noise(N, 60, 3, 8) * 0.12 * dome
    gx = np.roll(hgt, -1, 1) - np.roll(hgt, 1, 1); gy = np.roll(hgt, -1, 0) - np.roll(hgt, 1, 0)
    shade = np.clip(0.9 + (-gx * 0.7 - gy * 1.0) * 18, 0.55, 1.25)  # light from the upper left
    wallimg = np.asarray(Image.open('/home/claude/kit/tex/stone_wall_color.jpg').convert('RGB')).astype(np.float32) / 255
    wt = np.tile(wallimg, (3, 3, 1)); wh, ww = wallimg.shape[:2]
    col = np.zeros((N, N, 3), np.float32)
    for i in range(len(pts)):
        m = idx == i; ys, xs = np.where(m)
        oy, ox = int(r.integers(wh)), int(r.integers(ww)); k = r.uniform(0.8, 1.08)
        col[ys, xs] = wt[(ys * wh // N // 2 + oy) % (wh * 3), (xs * ww // N // 2 + ox) % (ww * 3)] * k
    edge = np.clip(gap / (0.025 * px), 0, 1)[..., None]
    dirt = np.array([0.16, 0.13, 0.13]) * (0.8 + 0.4 * noise(N, 20, 2, 9)[..., None])
    moss = np.array([0.24, 0.29, 0.12]) * (noise(N, 25, 3, 12)[..., None] > 0.35)
    gapc = dirt + moss * 0.6
    col = col * shade[..., None] * edge + gapc * (1 - edge)
    save(name, col, hgt, 9.0, size_m, 'rubble: stones cut from his painted wall, shaded as rough lumps')

def wood_tile(name, src_box, size_m, plank_m, darker=1.0, seed=9):
    # colours taken from the planks of his painted door; the grain is drawn, so no iron straps come along
    src = load(R + 'u1-the-broken-watchtower/interior-four-walls.png', src_box).reshape(-1, 3)
    L = src.mean(1); src = src[(L > np.percentile(L, 25)) & (src[:, 0] > src[:, 2] * 1.25)]
    lo, hi = np.percentile(src, 15, 0), np.percentile(src, 85, 0)
    r = np.random.default_rng(seed); px = N / size_m; col = np.zeros((N, N, 3), np.float32); hgt = np.zeros((N, N), np.float32)
    x = 0
    while x < N:
        w_ = int(plank_m * px * r.uniform(0.85, 1.15)); e = min(w_, N - x)
        g = noise(N, 12, 3, int(r.integers(1000)))
        grain = cv2.resize(g, (max(4, e // 6), N))
        grain = cv2.resize(grain, (e, N), interpolation=cv2.INTER_CUBIC)
        streak = np.sin(np.linspace(0, r.uniform(8, 18), e)[None, :] + grain * 3.0) * 0.5 + 0.5
        t = np.clip(0.35 + 0.35 * streak + 0.25 * grain, 0, 1)[..., None]
        plank = (lo + (hi - lo) * t) * r.uniform(0.85, 1.12) * darker
        col[:, x:x + e] = plank; gg = np.ones(e, np.float32); gg[:3] = 0.2; gg[-3:] = 0.3
        hgt[:, x:x + e] = gg[None, :] + grain * 0.08; col[:, x:x + 3] *= 0.45
        x += w_
    grey = col.mean(2, keepdims=True); col = (col * 0.5 + grey * 0.5) * np.array([1.0, 0.95, 0.9]) * 0.8
    save(name, col, hgt, 5.0, size_m, 'weathered planks, colours from his painted door, greyed with age')

def ground_tile(name, size_m):
    src = load('/home/claude/chriskizer91-ops/fantasy-item-modeling-resource-/collections/altar-pieces-and-places/art/u4-out-the-castle-gatehouse.png', (80, 960, 560, 1000))
    pal = src.reshape(-1, 3); pal = pal[(pal.sum(1) > 0.3) & (pal[:, 1] >= pal[:, 2] * 0.95)]     # mossy greens and earth, not the lupines
    k = 6; _, lab, cent = cv2.kmeans(pal.astype(np.float32), k, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0), 3, cv2.KMEANS_PP_CENTERS)
    green = cent[np.argmax(cent[:, 1] - cent[:, 2])]; earth = cent[np.argmax(cent[:, 0] - cent[:, 1])]
    green = green * 0.45 + np.array([0.19, 0.27, 0.11]) * 0.55; earth = earth * 0.6 + np.array([0.24, 0.19, 0.14]) * 0.4
    n1, n2, n3 = noise(N, 18, 3, 1), noise(N, 40, 3, 2), noise(N, 6, 2, 3)
    earthy = np.clip((n1 - 0.35) * 2.5, 0, 1)[..., None] * 0.55
    col = green * (1 - earthy) + earth * 0.8 * earthy
    col = col * (0.82 + 0.25 * n2[..., None])
    # grass blades: short strokes, lighter and darker
    from PIL import ImageDraw
    blades = Image.new('RGBA', (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(blades); rr = np.random.default_rng(31)
    for i in range(26000):
        x, y = rr.uniform(0, N), rr.uniform(0, N); l = rr.uniform(5, 13); a = rr.uniform(-0.5, 0.5) - 1.57
        g = green * rr.uniform(0.6, 1.5); c = tuple(int(min(255, v * 255)) for v in g) + (int(rr.uniform(120, 220)),)
        for ox in (0, -N, N):
            for oy in (0, -N, N): d.line([(x + ox, y + oy), (x + ox + np.cos(a) * l * 0.3, y + oy + np.sin(a) * l)], fill=c, width=2)
    b = np.asarray(blades).astype(np.float32) / 255
    col = col * (1 - b[..., 3:] * 0.7) + b[..., :3] * b[..., 3:] * 0.7
    col = col * 0.85
    save(name, col, n3 * 0.5 + b[..., 3] * 0.5, 3.0, size_m, 'moss, grass and earth, colours from his ground')

def thatch_tile(name, size_m, seed=17):
    # straw laid in courses of bundles (0.33 m), each course's lower edge casting a soft shadow; weathered grey-gold
    from PIL import ImageDraw
    r = np.random.default_rng(seed); px = N / size_m; course = int(0.333 * px)
    base = np.array([0.50, 0.42, 0.28]); aged = np.array([0.40, 0.37, 0.31])
    w = np.clip(noise(N, 30, 3, 41) * 0.9 + 0.5, 0, 1)[..., None]
    col = base * (1 - w) + aged * w
    img = Image.new('RGBA', (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    for i in range(70000):
        x, y = r.uniform(0, N), r.uniform(0, N); l = r.uniform(24, 70); a = 1.5708 + r.uniform(-0.12, 0.12)
        c = (base if r.random() < 0.55 else aged) * r.uniform(0.55, 1.35)
        cc = tuple(int(min(255, v * 255)) for v in c) + (int(r.uniform(140, 235)),)
        for ox in (0, -N, N):
            for oy in (0, -N, N): d.line([(x + ox, y + oy), (x + ox + np.cos(a) * l, y + oy + np.sin(a) * l)], fill=cc, width=int(r.integers(1, 3)))
    b = np.asarray(img).astype(np.float32) / 255
    col = col * (1 - b[..., 3:]) + b[..., :3] * b[..., 3:]
    wob = np.sin(np.arange(N)[None, :] / N * 6.283 * 3 + np.arange(N)[:, None] // course * 1.7) * course * 0.08 + noise(N, 10, 2, 44) * course * 0.12
    yy = ((np.arange(N)[:, None] + wob) % course) / course       # 0 at the top of a course, 1 at its lower edge
    lip = np.clip((yy - 0.72) / 0.28, 0, 1); shade = 1 - 0.45 * lip ** 2
    col = col * shade[..., None]
    moss = np.clip((noise(N, 70, 3, 43) - 0.62) * 2.5, 0, 1)[..., None] * 0.7 * (0.6 + 0.4 * noise(N, 8, 2, 45)[..., None])
    col = col * (1 - moss) + np.array([0.22, 0.26, 0.11]) * moss
    hgt = (1 - lip ** 2) * 0.7 + b[..., 3] * 0.3
    save(name, col, hgt.astype(np.float32), 7.0, size_m, 'thatch: straw in 0.33 m courses, weathered, mossy patches')

def iron_tile(name):
    n = noise(N, 60, 4, 21); s = noise(N, 6, 2, 22)
    col = np.dstack([0.16 + 0.05 * n, 0.14 + 0.04 * n, 0.14 + 0.03 * n]) + np.clip(s - 0.5, 0, 1)[..., None] * np.array([0.35, 0.18, 0.08])
    save(name, col, n * 0.3 + s * 0.2, 3.0, 1.0, 'dark iron with rust')

def cutout(name, path, w, h):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32) / 255
    a = np.clip((im.max(2) - 0.05) / 0.08, 0, 1)
    ys, xs = np.where(a > 0.5); im = im[ys.min():ys.max(), xs.min():xs.max()]; a = a[ys.min():ys.max(), xs.min():xs.max()]
    rgba = np.dstack([im, a]); Image.fromarray((rgba * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS).save(f'{OUT}/{name}.png')
    META[name] = {'note': 'cut out of his picture, transparent background'}

def ivy_cards(name):
    # leaves drawn as small three-lobed shapes in his ivy colours, transparent background
    from PIL import ImageDraw
    S = 512; img = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    cols = [(52, 66, 26), (74, 86, 30), (42, 54, 20), (90, 94, 34), (62, 58, 22), (106, 110, 44)]
    r = np.random.default_rng(4)
    for i in range(1500):
        x, y = r.uniform(0, S), r.uniform(0, S)
        half = 0 if x < S / 2 else 1; cx = S / 4 + half * S / 2
        wob = 18 * np.sin(y / 37 + half * 2) + 10 * np.sin(y / 13 + half)
        reach = S / 4 * (0.92 - 0.75 * (y / S) ** 0.8) * (0.8 + 0.2 * np.sin(y / 23 + half * 5))
        if abs(x - cx - wob) > reach - 10: continue
        sz = r.uniform(7, 15); a = r.uniform(0, 6.28)
        pts = []
        for k in range(15):
            t = k / 15 * 6.283; lobe = 0.62 + 0.38 * abs(np.cos(1.5 * (t - 1.57))) ** 0.7
            pts.append((x + np.cos(t + a) * sz * lobe, y + np.sin(t + a) * sz * lobe))
        c = cols[r.integers(len(cols))]; k = r.uniform(0.8, 1.2)
        d.polygon(pts, fill=(int(min(255, c[0] * k)), int(min(255, c[1] * k)), int(min(255, c[2] * k)), 255))
    for i in range(14):   # wisteria clusters
        y = r.uniform(20, S * 0.55); half = i % 2; x = S / 4 + half * S / 2 + r.uniform(-1, 1) * S / 4 * (0.8 - 0.75 * y / S) * 0.8
        for k in range(30):
            t = k / 30; rr = 9 * (1 - t * 0.7)
            cx, cy = x + np.cos(k * 2.4) * rr, y + t * 90
            c = (int(128 + 40 * t), int(100 + 40 * t), int(168 + 25 * t), 255)
            d.ellipse([cx - 4, cy - 3, cx + 4, cy + 3], fill=c)
    img.save(f'{OUT}/{name}.png')
    META[name] = {'note': 'ivy and wisteria for hanging cards, transparent background'}

import sys; sys.path.insert(0, '/home/claude/kit/tools')
from wall_from_painting import seamless_wall
WALLSRC = R + 'u4-the-castle-gatehouse/gate-passage-interior-four-walls.png'
print('wall', seamless_wall(WALLSRC, (1020, 150, 1462, 400), 'stone_wall', 6))
print('inside wall', seamless_wall(WALLSRC, (1020, 150, 1462, 400), 'stone_wall_inside', 6, tint=(0.9, 0.84, 0.84)))
META['stone_wall'] = {'metres': [5.0, 2.5], 'note': 'cut straight from his gate-passage painting on its own joint lines; 6 courses'}
META['stone_wall_inside'] = {'metres': [5.0, 2.5], 'note': 'same, a shade darker and warmer for insides'}
flag_tile('flagstones', 3.0)
rubble_tile('rubble', 2.0)
wood_tile('wood_planks', (345, 300, 372, 420), 2.0, 0.19)
wood_tile('wood_beam', (345, 300, 372, 420), 2.0, 0.3, darker=0.6, seed=10)
ground_tile('ground_moss', 4.0)
iron_tile('iron')
thatch_tile('thatch', 2.0)
cutout('banner', R + 'u4-the-castle-gatehouse/objects/torn-castle-banner.png', 512, 1024)
import shutil; shutil.copy(R + 'u4-the-castle-gatehouse/objects/torn-castle-banner.png', MASTER + '/banner_source_full.png')
ivy_cards('ivy_cards')
import shutil
for f in ['banner.png', 'ivy_cards.png']: shutil.copy(f'{OUT}/{f}', f'{MASTER}/{f}')
json.dump(META, open(f'{OUT}/pack.json', 'w'), indent=1)
tot = sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT)); print('pack', round(tot / 1e6, 2), 'MB', sorted(os.listdir(OUT)))
