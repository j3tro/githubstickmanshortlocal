import json, re, sys, os
import os as _os
def _font(*names):
    for n in names:
        for d in ("C:/Windows/Fonts", _os.path.expanduser("~/.local/share/fonts"), "/usr/share/fonts/truetype/noto", "/usr/share/fonts/truetype/dejavu"):
            p = _os.path.join(d, n)
            if _os.path.exists(p): return p
    raise SystemExit("font not found: " + ", ".join(names))
sys.path.insert(0, ".")
from timing import norm_tokens
from PIL import Image, ImageDraw, ImageFont
src, dst, a, b, pat = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
W = json.load(open("work/words.json")); raw = re.findall(r"[A-Za-z0-9'\-]+", open("script.txt", encoding="utf-8").read())
toks, i = [], 0
for r in raw:
    n = len(norm_tokens(r))
    if n == 0: continue
    toks.append([r, W[i]["f0"], W[i + n - 1]["f1"]]); i += n
# spoken numbers -> digits
NUMS = [(("eighteen", "oh", "seven"), "1807")]
out = []; k = 0
while k < len(toks):
    for seq, rep in NUMS:
        n = len(seq)
        if tuple(t[0].lower().strip(",.") for t in toks[k:k + n]) == seq:
            out.append([rep, toks[k][1], toks[k + n - 1][2]]); k += n; break
    else: out.append(toks[k]); k += 1
toks = out
# merge very short words with the next one
caps = []
for t in toks:
    if caps and len(caps[-1][0]) <= 3 and len(caps[-1][0].split()) == 1 and t[1] - caps[-1][2] < 6: caps[-1] = [caps[-1][0] + " " + t[0], caps[-1][1], t[2]]
    else: caps.append(list(t))
for k in range(len(caps)):
    nxt = caps[k + 1][1] if k + 1 < len(caps) else caps[k][2] + 12
    caps[k][2] = min(nxt, caps[k][2] + 10)
font = ImageFont.truetype(_font("segoeuib.ttf", "NotoSans-Bold.ttf", "DejaVuSans-Bold.ttf"), 96)
os.makedirs(dst, exist_ok=True)
for f in range(a, b + 1):
    if src == "auto":   # blended frame (work/mix) > camera-move frame (work/mvfull) > plain render (work/frames)
        cand = [f"work/mix/f_{f:05d}.jpg", f"work/mvfull/f_{f:04d}.jpg", f"work/frames/f_{f:05d}.jpg"]
        path = next(c for c in cand if os.path.exists(c))
    else: path = pat.format(src=src, f=f)
    im = Image.open(path).convert("RGB")
    c = next((c for c in caps if c[1] <= f < c[2]), None)
    if c:
        age = f - c[1]; s = 1.18 - 0.18 * min(1, age / 3)
        fnt = ImageFont.truetype(_font("segoeuib.ttf", "NotoSans-Bold.ttf", "DejaVuSans-Bold.ttf"), int(96 * s))
        d = ImageDraw.Draw(im); txt = c[0].lower()
        w = d.textlength(txt, font=fnt)
        d.text(((im.width - w) / 2, im.height * 0.66), txt, font=fnt, fill="white", stroke_width=9, stroke_fill="#1a1020")
    im.save(f"{dst}/f_{f:05d}.jpg", quality=94)
print(len(caps), "captions")
