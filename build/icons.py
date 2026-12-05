from PIL import Image, ImageDraw, ImageFont
import sys
OLIVE = (63, 74, 43); SAND = (209, 181, 116); WHITE = (245, 243, 234)
FONT = "/usr/share/fonts/truetype/google-fonts/ofl/roboto/Roboto[wdth,wght].ttf"


def make(size, safe=1.0):
    S = 1024
    im = Image.new("RGB", (S, S), OLIVE)
    d = ImageDraw.Draw(im)
    cx = cy = S / 2
    r = 360 * safe
    w = int(34 * safe)
    # ring with four gaps (sight ring)
    for a0 in (20, 110, 200, 290):
        d.arc([cx - r, cy - r, cx + r, cy + r], a0, a0 + 50, fill=SAND, width=w)
    # tick marks at the gaps
    for (dx, dy) in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        x1, y1 = cx + dx * (r - 40 * safe), cy + dy * (r - 40 * safe)
        x2, y2 = cx + dx * (r + 40 * safe), cy + dy * (r + 40 * safe)
        d.line([x1, y1, x2, y2], fill=SAND, width=w)
    f = ImageFont.truetype(FONT, int(330 * safe))
    try:
        f.set_variation_by_axes([800, 75])
    except Exception as e:
        print("no variation", e, file=sys.stderr)
    t = "OW"
    bb = d.textbbox((0, 0), t, font=f)
    d.text((cx - (bb[0] + bb[2]) / 2, cy - (bb[1] + bb[3]) / 2), t, font=f, fill=WHITE)
    return im.resize((size, size), Image.LANCZOS)


import os
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "icons") + "/"
make(180).save(out + "icon-180.png", optimize=True)
make(192).save(out + "icon-192.png", optimize=True)
make(512).save(out + "icon-512.png", optimize=True)
make(512, safe=0.78).save(out + "icon-512-maskable.png", optimize=True)
print("ok")
