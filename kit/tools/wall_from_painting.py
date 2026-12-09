# Seamless wall texture cut straight from his painting: cut on the painting's own joint lines.
import numpy as np, cv2
from PIL import Image
def seamless_wall(path, box, out_name, courses_want, tint=(1, 1, 1), size=(1024, 512), out='/home/claude/kit/tex'):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32) / 255
    x0, y0, x1, y1 = box; c = im[y0:y1, x0:x1]
    L = c.mean(2)
    # flatten the painting's light (keep each stone's own mottling)
    blur = cv2.GaussianBlur(L, (0, 0), 45)[..., None]
    c = np.clip(c / np.maximum(blur, 0.05) * L.mean(), 0, 1)
    # horizontal joint rows = darkest rows
    prof = cv2.GaussianBlur(c.mean(2).mean(1)[:, None], (0, 0), 1.2)[:, 0]
    mins = [i for i in range(2, len(prof) - 2) if prof[i] == prof[i - 2:i + 3].min() and prof[i] < np.percentile(prof, 35)]
    rows = [mins[0]]
    for m in mins[1:]:
        if m - rows[-1] > 18: rows.append(m)
    top, bot = rows[0], rows[min(courses_want, len(rows) - 1)]
    c = c[top:bot]
    n_courses = min(courses_want, len(rows) - 1)
    # left/right: cross-fade a band so the texture wraps without a hard seam
    W = c.shape[1]; band = W // 8
    a = c[:, :band]; b = c[:, W - band:]
    t = np.linspace(0, 1, band)[None, :, None]
    c2 = c[:, :W - band].copy(); c2[:, :band] = b * (1 - t) + a * t
    col = cv2.resize(c2 * np.array(tint), size, interpolation=cv2.INTER_AREA)
    # match the stone contrast of his exterior painting (L spread 14.8 vs 10.9 in the passage crop)
    lab = cv2.cvtColor(col.astype(np.float32), cv2.COLOR_RGB2Lab); Lm = lab[..., 0].mean()
    lab[..., 0] = Lm + (lab[..., 0] - Lm) * 1.36; lab[..., 2] = lab[..., 2] * 1.2 + 1.5
    col = np.clip(cv2.cvtColor(lab, cv2.COLOR_Lab2RGB), 0, 1)
    Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8)).save(f'/home/claude/kit/tex_master/{out_name}_color.png')
    Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8)).resize((size[0] // 2, size[1] // 2), Image.LANCZOS).save(f'{out}/{out_name}_color.jpg', quality=85)
    # surface detail from the painted light and dark (joints sink, stone faces bulge)
    h = cv2.GaussianBlur(col.mean(2), (0, 0), 1.5); h = h - cv2.GaussianBlur(h, (0, 0), 20)
    hp = np.pad(h, 1, mode='wrap'); s = 9.0
    dx = (hp[1:-1, 2:] - hp[1:-1, :-2]) * s; dy = (hp[2:, 1:-1] - hp[:-2, 1:-1]) * s
    nm = np.dstack([-dx, dy, np.ones_like(h)]); nm /= np.linalg.norm(nm, axis=2, keepdims=True)
    Image.fromarray(((nm * 0.5 + 0.5) * 255).astype(np.uint8)).save(f'/home/claude/kit/tex_master/{out_name}_normal.png')
    Image.fromarray(((nm * 0.5 + 0.5) * 255).astype(np.uint8)).resize((size[0] // 2, size[1] // 2), Image.LANCZOS).save(f'{out}/{out_name}_normal.jpg', quality=85)
    return n_courses, c2.shape
if __name__ == '__main__':
    R = '/home/claude/chriskizer91-ops/fantasy-item-modeling-resource-/collections/altar-pieces-and-places/art/refs/u4-the-castle-gatehouse/gate-passage-interior-four-walls.png'
    print('outside wall', seamless_wall(R, (840, 662, 1280, 870), 'stone_wall', 6))
    print('inside wall', seamless_wall(R, (840, 662, 1280, 870), 'stone_wall_inside', 6, tint=(0.92, 0.86, 0.84)))
    print('dressed', seamless_wall(R, (1520, 140, 1960, 330), 'x', 4) if False else '')
