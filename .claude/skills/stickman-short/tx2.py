import json, os, shutil, sys, numpy as np
from PIL import Image
TOTAL = 3100; out = "work/mix"; os.makedirs(out, exist_ok=True)
tx = json.load(open("work/tx3.json"))
lo, hi = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (0, TOTAL - 1)
ease = lambda t: t * t * (3 - 2 * t)
L = lambda p: np.asarray(Image.open(p).convert("RGB"), np.float32)
def shift(a, dx, dy):
    H, W, _ = a.shape; o = np.zeros_like(a)
    xs, xd = (slice(0, W - dx), slice(dx, W)) if dx >= 0 else (slice(-dx, W), slice(0, W + dx))
    ys, yd = (slice(0, H - dy), slice(dy, H)) if dy >= 0 else (slice(-dy, H), slice(0, H + dy))
    o[yd, xd] = a[ys, xs]; return o
def mblur(a, dx, dy, n=8):
    if abs(dx) + abs(dy) < 2: return a
    return sum(shift(a, int(dx * k / n), int(dy * k / n)) for k in range(n)) / n
def zoom(a, s):
    H, W, _ = a.shape; im = Image.fromarray(a.astype(np.uint8)).resize((int(W * s), int(H * s)), Image.BILINEAR)
    x0, y0 = (im.width - W) // 2, (im.height - H) // 2; return np.asarray(im.crop((x0, y0, x0 + W, y0 + H)), np.float32)
def blend(A, B, kind, t):
    p = ease(t); H, W, _ = A.shape
    if kind == "fade": return A * (1 - p) + B * p
    if kind == "black": return A * max(0, 1 - 2 * t) if t < 0.5 else B * min(1, 2 * t - 1)
    if kind == "slideup":
        y = int(H * p); v = H / 6 * np.sin(np.pi * t)
        o = np.concatenate([A[y:], B[:y]], 0) if y else A
        return mblur(o, 0, int(v))
    if kind == "whip":
        x = int(W * p); v = W / 3 * np.sin(np.pi * t)
        o = np.concatenate([A[:, x:], B[:, :x]], 1) if x else A
        return mblur(o, int(v), 0, 10)
    if kind == "zoom":
        a = zoom(A, 1 + 0.35 * p); b = zoom(B, 1.2 - 0.2 * p); o = a * (1 - p) + b * p
        return o
    if kind == "circle":
        yy, xx = np.mgrid[0:H, 0:W]; r = np.hypot(xx - W / 2, yy - H / 2); R = p * np.hypot(W, H) / 2
        m = np.clip((R - r) / 30 + 0.5, 0, 1)[..., None]
        ring = (np.abs(r - R) < 7)[..., None] * (0 < p < 1)
        o = A * (1 - m) + B * m; return o * (1 - ring) + np.array([29, 20, 36]) * ring
win = {}
for t, k, d in tx:
    for i in range(d): win[t + i] = (k, (i + 0.5) / d)
# base frame = camera-move render if there is one, else the plain render (no work/base copy any more)
base = lambda f: f"work/mvfull/f_{f:04d}.jpg" if os.path.exists(f"work/mvfull/f_{f:04d}.jpg") else f"work/frames/f_{f:05d}.jpg"
for f in range(lo, hi + 1):
    if f in win:   # only blended frames are written; captions.py reads the rest straight from mvfull/frames
        k, t = win[f]
        o = blend(L(f"work/ext/f_{f:04d}.jpg"), L(base(f)), k, t)
        Image.fromarray(np.clip(o, 0, 255).astype(np.uint8)).save(f"{out}/f_{f:05d}.jpg", quality=95)
    elif os.path.exists(f"{out}/f_{f:05d}.jpg"): os.remove(f"{out}/f_{f:05d}.jpg")
print("done", lo, hi, sum(1 for f in win if lo <= f <= hi), "blended")
