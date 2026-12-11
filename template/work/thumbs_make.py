import sys, os; sys.path.insert(0, "work")
exec(open("work/thumbgen.py", encoding="utf-8").read().split("A = Image.open")[0])
from PIL import Image, ImageDraw
import numpy as np
os.makedirs("stills/thumb_test", exist_ok=True)
L = lambda p: Image.open(p).convert("RGB")
A, Am = L("work/thumbs/A/f_0960.jpg"), L("work/thumbs/Am/f_0960.jpg"); m = mask_of(A, Am); W, H = A.size
im = glow(vign(grade(Am, 1.3, 1.15, 1.1)), grade(A, 1.35, 1.2, 1.08), m); d = ImageDraw.Draw(im)
text(d, W, "KILLER", 70, 250, "#ffffff"); text(d, W, "BUNNIES!", 320, 250, "#ffd23a")
im.convert("RGB").save("stills/thumb_test/1_shock_face.jpg", quality=95)
B = zoom(grade(L("work/frames/f_01167.jpg"), 1.45, 1.2, 1.15), 1.0, 0.5, 0.6); W, H = B.size
im = vign(B).convert("RGBA"); d = ImageDraw.Draw(im)
d.rounded_rectangle([40, 70, W - 40, 430], 40, fill=(217, 52, 43, 235), outline="#120a18", width=12)
text(d, W, "HUNDREDS", 95, 200, "#ffffff", 12); text(d, W, "OF RABBITS VS NAPOLEON", 300, 80, "#ffd23a", 10)
im.convert("RGB").save("stills/thumb_test/2_big_number.jpg", quality=95)
C, Cm = L("work/thumbs/C/f_1660.jpg"), L("work/thumbs/Cm/f_1660.jpg"); m = mask_of(C, Cm); W, H = C.size
bg = Image.fromarray((np.asarray(grade(Cm, 0.6, 1.25, 0.6)).astype(np.float32) * np.array([1.15, 0.75, 0.7])).clip(0, 255).astype(np.uint8))
im = glow(vign(bg, 0.8), grade(C, 1.25, 1.15), m, col=(255, 45, 45), w=20); im.paste(vign(bg, 0.8).convert(im.mode).crop((0, 0, W, 330)), (0, 0)); d = ImageDraw.Draw(im)
text(d, W, "BEATEN BY", 70, 220, "#ffffff"); text(d, W, "RABBITS?", 300, 250, "#ff3b30")
d.rounded_rectangle([W - 370, 1690, W - 60, 1810], 28, fill="#120a18", outline="#ff3b30", width=8); text(d, W, "1807", 1696, 96, "#ffffff", 0, x=W - 330)
im.convert("RGB").save("stills/thumb_test/3_dark_mystery.jpg", quality=95)
D = grade(L("work/frames/f_01690.jpg"), 1.4, 1.2, 1.1); W, H = D.size
im = vign(D, 0.6).convert("RGBA"); d = ImageDraw.Draw(im)
text(d, W, "TAME", 70, 260, "#ffffff"); text(d, W, "RABBITS?!", 330, 250, "#ffd23a")
cx, cy, r = 300, 1560, 250
d.ellipse([cx - r - 6, cy - r - 6, cx + r + 6, cy + r + 6], outline="#120a18", width=32); d.ellipse([cx - r, cy - r, cx + r, cy + r], outline="#ff2d2d", width=18)
im.convert("RGB").save("stills/thumb_test/4_twist.jpg", quality=95)
ims = [L(f"stills/thumb_test/{n}.jpg").resize((540, 960)) for n in ("1_shock_face", "2_big_number", "3_dark_mystery", "4_twist")]
sheet = Image.new("RGB", (540 * 4 + 50, 1000), "#120a18")
for i, t in enumerate(ims): sheet.paste(t, (10 + i * 550, 20))
sheet.save("stills/thumb_test/sheet.jpg", quality=92); print("ok")
