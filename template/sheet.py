"""Contact sheet: python sheet.py stills/check stills/contact_sheet.jpg [cols]"""
import sys, os, glob
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 6
files = sorted(glob.glob(os.path.join(src, "*.jpg")))
if not files: sys.exit("no stills")
tw = 270; im0 = Image.open(files[0]); th = round(tw * im0.height / im0.width)
rows = (len(files) + cols - 1) // cols
sheet = Image.new("RGB", (cols * tw, rows * (th + 22)), "#111")
d = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    im = Image.open(f).convert("RGB").resize((tw, th), Image.LANCZOS)
    x, y = (i % cols) * tw, (i // cols) * (th + 22)
    sheet.paste(im, (x, y + 22))
    d.text((x + 6, y + 5), os.path.basename(f).split(".")[0].replace("f_", "f "), fill="#ddd")
sheet.save(out, quality=88)
print(out, sheet.size)
