"""Turns a photo into the faded backdrop behind the Home hero's headline.

Run:  python3 scripts/hills_art/photo.py <photo> [out]
Out:  public/art/westlake-sign.webp  (HomeHero draws it in the poster's sky)

The photo is cropped round the sign and kept in its own colours, muted a
little so it sits with the poster. Its blue sky and brightest highlights drop
out, so the poster's sky shows through and the photo blends in with no edge.
It is strongest round the sign and thins out in every direction, most to the
left, where the headline sits, and along the bottom, where the skyline begins. HomeHero
places it by the sign, so a new photo needs the same crop.
Needs Pillow; this is a local tool, and the app only loads the WebP.
"""
import math
import os
import sys

from PIL import Image, ImageEnhance, ImageFilter

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'art', 'westlake-sign.webp')
SATURATION = 0.55           # muted, so the photo sits with the poster's palette
CROP = (0.18, 0.06, 0.98, 0.86)   # left, top, right, bottom, as fractions of the photo
WIDTH = 840                # drawn about 616 art units wide: crisp up to 1920px screens
MAX_ALPHA = 0.86           # round the sign it reads as a photo; it still fades out at every edge
CENTRE, RADII = (0.71, 0.66), (0.5, 0.62)  # where the sign is, and how far the photo carries


def smooth(a, b, t):
    t = min(1.0, max(0.0, (t - a) / (b - a)))
    return t * t * (3 - 2 * t)


def main(src, out=OUT):
    im = Image.open(src).convert('RGB')
    w0, h0 = im.size
    im = im.crop((round(CROP[0] * w0), round(CROP[1] * h0), round(CROP[2] * w0), round(CROP[3] * h0)))
    h = round(WIDTH * im.height / im.width)
    im = im.resize((WIDTH, h), Image.LANCZOS)
    px = im.load()
    res = ImageEnhance.Color(im).enhance(SATURATION).convert('RGBA')
    alpha = Image.new('L', (WIDTH, h))
    ap = alpha.load()
    for y in range(h):
        v = y / (h - 1)
        fade_v = smooth(0.0, 0.25, v) * (1 - smooth(0.8, 0.93, v))
        for x in range(WIDTH):
            u = x / (WIDTH - 1)
            # strongest round the sign, thinning out towards the headline
            dist = math.hypot((u - CENTRE[0]) / RADII[0], (v - CENTRE[1]) / RADII[1])
            fade = fade_v * smooth(0.0, 0.45, u) * (1 - smooth(0.82, 1.0, u)) * (1 - smooth(0.3, 1.0, dist))
            if fade <= 0:
                continue
            r, g, b = px[x, y]
            keep = max(0.0, 1 - 4 * max(0, b - max(r, g)) / 255)        # blue sky drops out
            lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255
            keep *= 1 - 0.6 * smooth(0.82, 0.98, lum)                  # so do glaring highlights
            ap[x, y] = round(255 * MAX_ALPHA * keep * fade)
    # just enough softening to keep the sky's edge from looking cut out
    alpha = alpha.filter(ImageFilter.GaussianBlur(0.4))
    res.putalpha(alpha)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    res.save(out, 'WEBP', quality=80, alpha_quality=70, method=6)
    print(out, os.path.getsize(out), 'bytes', res.size)


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    main(*sys.argv[1:3])
