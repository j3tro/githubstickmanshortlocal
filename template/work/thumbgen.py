import os as _os
def _font(*names):
    for n in names:
        for d in ("C:/Windows/Fonts", _os.path.expanduser("~/.local/share/fonts"), "/usr/share/fonts/truetype/noto", "/usr/share/fonts/truetype/dejavu"):
            p = _os.path.join(d, n)
            if _os.path.exists(p): return p
    raise SystemExit("font not found: " + ", ".join(names))
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter
import numpy as np
F = lambda s: ImageFont.truetype(_font("impact.ttf", "Anton-Regular.ttf", "DejaVuSans-Bold.ttf"), s)
def grade(im, sat=1.4, con=1.15, bri=1.0):
    im = ImageEnhance.Color(im).enhance(sat); im = ImageEnhance.Contrast(im).enhance(con); return ImageEnhance.Brightness(im).enhance(bri)
def vign(im, k=0.5, cy=0.55):
    W, H = im.size; y, x = np.mgrid[0:H, 0:W]; r = np.hypot((x-W/2)/(W/2), (y-H*cy)/(H/2))
    return Image.fromarray((np.asarray(im.convert("RGB"))*np.clip(1-k*np.clip(r-0.5,0,1),0,1)[...,None]).astype(np.uint8))
def mask_of(a, b):
    d = np.abs(np.asarray(a,np.int16)-np.asarray(b,np.int16)).max(2) > 10
    m = Image.fromarray((d*255).astype(np.uint8))
    m = m.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))          # drop specks
    m = m.filter(ImageFilter.MaxFilter(21)).filter(ImageFilter.MinFilter(21))        # close gaps
    inv = Image.eval(m, lambda v: 255 - v); ImageDraw.floodfill(inv, (0, 0), 128)      # fill holes
    m = Image.eval(inv, lambda v: 0 if v == 128 else 255)
    return m.filter(ImageFilter.GaussianBlur(1.2))
def glow(base, subj, m, col=(255,214,58), w=16):
    out = base.convert("RGBA")
    g = m.filter(ImageFilter.MaxFilter(2*w+1)).filter(ImageFilter.GaussianBlur(w))
    out.paste(Image.new("RGBA", out.size, col+(255,)), (0,0), g)
    out.paste(Image.new("RGBA", out.size, (255,255,255,255)), (0,0), m.filter(ImageFilter.MaxFilter(17)))
    out.paste(subj.convert("RGBA"), (0,0), m)
    return out
def text(d, W, t, y, size, fill, stroke=14, x=None):
    f = F(size); w = d.textlength(t, font=f); x = (W-w)/2 if x is None else x
    d.text((x+9, y+11), t, font=f, fill=(0,0,0,170)); d.text((x, y), t, font=f, fill=fill, stroke_width=stroke, stroke_fill="#120a18")
def arrow(d, a, b, tip):
    d.line([a,b], fill="#120a18", width=50); d.line([a,b], fill="#ff2d2d", width=30)
    d.polygon(tip, fill="#ff2d2d", outline="#120a18", width=8)
def zoom(im, s, cx=0.5, cy=0.5):
    W, H = im.size; z = im.resize((int(W*s), int(H*s)), Image.LANCZOS); x0 = int((z.width-W)*cx); y0 = int((z.height-H)*cy); return z.crop((x0, y0, x0+W, y0+H))

A = Image.open("work/thumbs/A/f_0056.jpg").convert("RGB"); Am = Image.open("work/thumbs/Am/f_0056.jpg").convert("RGB")
m = zoom(mask_of(A, Am).convert("RGB"), 1.15, 0.2, 0.9).convert("L")
A, Am = zoom(A, 1.15, 0.2, 0.9), zoom(Am, 1.15, 0.2, 0.9); W, H = A.size

bg = grade(Am, 1.5, 1.2); im = glow(vign(bg), grade(A, 1.3, 1.1), m); d = ImageDraw.Draw(im)
text(d, W, "BEER", 60, 290, "#ffd23a"); text(d, W, "TSUNAMI!", 360, 230, "#ffffff")
arrow(d, (980, 760), (880, 930), [(840,990),(820,880),(940,930)])
im.convert("RGB").save("stills/thumb_test/1_shock_face.jpg", quality=95)

V = grade(Image.open("work/thumbs/v5/f_0056.jpg").convert("RGB"), 1.45, 1.15); im = vign(V).convert("RGBA"); d = ImageDraw.Draw(im)
d.rounded_rectangle([60, 70, W-60, 390], 40, fill=(217,52,43,235), outline="#120a18", width=12)
text(d, W, "1,000,000", 95, 250, "#ffffff", 12); text(d, W, "LITRES OF BEER", 420, 150, "#ffd23a"); text(d, W, "HIT LONDON", 1660, 150, "#ffffff")
arrow(d, (930, 640), (820, 830), [(790,890),(765,790),(880,840)])
im.convert("RGB").save("stills/thumb_test/2_big_number.jpg", quality=95)

bg = Image.fromarray((np.asarray(grade(Am, 0.6, 1.25, 0.6)).astype(np.float32)*np.array([1.15,0.75,0.7])).clip(0,255).astype(np.uint8))
im = glow(vign(bg, 0.8), grade(A, 1.2, 1.15), m, col=(255,45,45), w=20); d = ImageDraw.Draw(im)
text(d, W, "KILLED", 70, 260, "#ffffff"); text(d, W, "BY... BEER?", 340, 200, "#ff3b30")
d.rounded_rectangle([W-330, 1690, W-60, 1810], 28, fill="#120a18", outline="#ff3b30", width=8); text(d, W, "1814", 1696, 96, "#ffffff", 0, x=W-300)
im.convert("RGB").save("stills/thumb_test/3_dark_mystery.jpg", quality=95)

C = grade(Image.open("work/frames/f_01180.jpg").convert("RGB"), 1.5, 1.15, 1.08); C = zoom(C, 1.25, 0.45, 0.75); im = vign(C, 0.6).convert("RGBA"); d = ImageDraw.Draw(im)
text(d, W, "THEY DRANK", 70, 200, "#ffffff"); text(d, W, "THE FLOOD?!", 300, 200, "#ffd23a")
cx, cy, r = 485, 905, 115
d.ellipse([cx-r-6, cy-r-6, cx+r+6, cy+r+6], outline="#120a18", width=32); d.ellipse([cx-r, cy-r, cx+r, cy+r], outline="#ff2d2d", width=18)
im.convert("RGB").save("stills/thumb_test/4_twist.jpg", quality=95)

