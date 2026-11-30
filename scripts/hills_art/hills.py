"""Hill Country ridge generator for the Limestone direction.

Ridges are defined by crest/valley control points joined with cosine easing, so every
control point is a rounded crest, a valley floor, or (when two neighbours share a y)
a flat mesa top. Trees are merged into the silhouette as one path, the way a single
screenprint stencil would cut them: live oaks as wide lumpy crowns, Ashe juniper as
narrow rounded cones.
"""
import math, random

INK = {
    'navy': '#102047', 'red': '#C8102E', 'paper': '#F4EEE1',
    'r1': '#102047', 'r2': '#24365E', 'r3': '#46597F', 'r4': '#7C8BA8', 'r5': '#B3BCCD',
    'sky1': '#F6E9CC', 'sky2': '#F3DDA8', 'sky3': '#EFC985', 'gold': '#F0A81E',
    'oak': '#3E5638', 'caliche': '#CDB37E', 'bluff': '#E6DAC0', 'strata': '#BFA97C',
    'bonnet': '#4F72D9', 'brush': '#E2513A', 'lake': '#6F86B1', 'mortar': '#D3C8B0',
}
FLORA_LEAF = '#5E7D55'


def base_fn(points):
    pts = sorted(points)
    def f(x):
        if x <= pts[0][0]:
            return pts[0][1]
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            if x0 <= x <= x1:
                t = (x - x0) / (x1 - x0) if x1 != x0 else 0
                return y0 + (y1 - y0) * (1 - math.cos(math.pi * t)) / 2
        return pts[-1][1]
    return f


def auto_trees(f, x0, x1, rmin, rmax, gap, seed, avoid=(), juniper=0.45):
    rnd = random.Random(seed)
    out, x = [], x0 + rnd.uniform(0, gap)
    while x < x1:
        if not any(a <= x <= b for a, b in avoid):
            kind = 'j' if rnd.random() < juniper else 'o'
            r = rnd.uniform(rmin, rmax) * (0.8 if kind == 'j' else 1)
            out.append((x, r, kind))
            # mottes: oaks often stand in clusters of two or three
            if kind == 'o' and rnd.random() < 0.4:
                x2 = x + r * rnd.uniform(1.1, 1.6)
                out.append((x2, r * rnd.uniform(0.65, 0.9), 'o'))
                x = x2
        x += rnd.uniform(gap * 0.5, gap * 1.6)
    return out


def silhouette(f, trees, x):
    y = f(x)
    for cx, r, kind in trees:
        dx = x - cx
        base = f(cx)
        if kind == 'o':
            for ox, rr, sink in ((-0.62, 0.72, 0.42), (0, 1.0, 0.36), (0.66, 0.8, 0.42)):
                c = cx + ox * r
                R = rr * r
                d = x - c
                if abs(d) < R:
                    y = min(y, base + sink * R - math.sqrt(R * R - d * d))
        else:
            # Ashe juniper: a dense cone with rounded shoulders, matching the
            # cedars drawn on the hero's bluffs (the old dome read as a thumb).
            w, h = r * 0.62, r * 1.45
            if abs(dx) < w:
                y = min(y, base + h * 0.12 - h * (1 - abs(dx / w) ** 1.6) ** 0.9)
    return y


def ridge_path(points, width, bottom, trees=(), step=2.0):
    f = base_fn(points)
    xs = [i * step for i in range(int(width / step) + 1)]
    d = [f"M0 {bottom}"]
    for x in xs:
        d.append(f"L{x:g} {silhouette(f, trees, x):.1f}")
    d.append(f"L{width} {bottom}Z")
    return ''.join(d), f


def ridge(points, width, bottom, fill, trees=(), extra=''):
    d, f = ridge_path(points, width, bottom, trees)
    return f'<path d="{d}" fill="{fill}"{extra}/>', f


def shift(points, dy, sx=1.0, dx=0):
    return [(x * sx + dx, y + dy) for x, y in points]


# ---- small symbols -------------------------------------------------------

def defs_flora(prefix='lf'):
    """Bluebonnet and Indian paintbrush, drawn so each reads as one plant.
    Bluebonnet: a slim spike of florets in two blues, tapering to the white
    tip. Paintbrush: a brush of red-orange bracts with paler tips on a short
    leafy stem. The stem foot is at (0, 2) in symbol units."""
    b, b2, hi = INK['bonnet'], '#3A58BE', '#7C98E8'
    r, r2, tip, cream, leaf = INK['brush'], '#C2402F', '#F4A27A', INK['paper'], FLORA_LEAF
    bb = [f'<path d="M0 2V-5" stroke="{leaf}" stroke-width="1.15" stroke-linecap="round"/>']
    for i in range(8):
        y = -4.8 - i * 1.78
        o = 1.95 - i * 0.17
        rx = 1.7 - i * 0.1
        ry = 1.08 - i * 0.03
        s = -1 if i % 2 else 1
        bb.append(f'<ellipse cx="0" cy="{y - 0.9:.2f}" rx="{rx * 0.82:.2f}" ry="{ry:.2f}" fill="{b2}"/>')
        for side, dy in ((s, 0), (-s, 0.6)):
            cx = side * o * 0.6
            rot = f' transform="rotate({side * -18} {cx:.2f} {y + dy:.2f})"'
            bb.append(f'<ellipse cx="{cx:.2f}" cy="{y + dy:.2f}" rx="{rx:.2f}" ry="{ry:.2f}" fill="{b}"{rot}/>')
            bb.append(f'<ellipse cx="{cx + side * 0.2:.2f}" cy="{y + dy - 0.42:.2f}" rx="{rx * 0.5:.2f}" ry="{ry * 0.36:.2f}" fill="{hi}"{rot}/>')
        if i in (0, 2):
            bb.append(f'<circle cx="{s * (o * 0.6 + 0.3):.2f}" cy="{y - 0.25:.2f}" r=".36" fill="{cream}"/>')
    top = -4.8 - 8 * 1.78
    bb.append(f'<ellipse cx="-.25" cy="{top + 0.4:.2f}" rx="1.25" ry="1.05" fill="{cream}"/>'
              f'<ellipse cx=".3" cy="{top - 0.9:.2f}" rx="1.0" ry=".95" fill="{cream}"/>'
              f'<path d="M-.75 {top - 1.4:.2f}Q0 {top - 3.6:.2f} .75 {top - 1.4:.2f}Z" fill="{cream}"/>')
    pb = [f'<path d="M0 2V-5" stroke="{leaf}" stroke-width="1.15" stroke-linecap="round"/>',
          f'<path d="{leaf_path(0, -0.5, -3.6, -5.2, 0.8)}" fill="{leaf}"/>',
          f'<path d="{leaf_path(0, -1.5, 3.6, -6.4, 0.8)}" fill="{leaf}"/>']
    for tx, ty, w, c in [(-4.6, -11.4, 1.5, r2), (4.6, -11.6, 1.5, r2), (-3.3, -16.2, 1.8, r), (3.3, -16.4, 1.8, r), (0, -19.6, 2.3, r)]:
        bx = tx * 0.1
        pb.append(f'<path d="{leaf_path(bx, -4.2, tx, ty, w)}" fill="{c}"/>')
        pb.append(f'<path d="{leaf_path(bx + (tx - bx) * .66, -4.2 + (ty + 4.2) * .66, tx, ty, w * .55)}" fill="{tip}"/>')
    return (f'<symbol id="{prefix}-bb" viewBox="-6 -22 12 24" overflow="visible">{"".join(bb)}</symbol>'
            f'<symbol id="{prefix}-pb" viewBox="-6 -22 12 24" overflow="visible">{"".join(pb)}</symbol>')


def blaze(x, y, fill='#C8102E', stroke='#F4EEE1', w=10, h=16, hollow=False):
    if hollow:
        return f'<rect x="{x - w/2:.1f}" y="{y - h:.1f}" width="{w}" height="{h}" rx="2" fill="{stroke}" stroke="{fill}" stroke-width="2.5"/>'
    return f'<rect x="{x - w/2:.1f}" y="{y - h:.1f}" width="{w}" height="{h}" rx="2" fill="{fill}" stroke="{stroke}" stroke-width="2"/>'


def diamond(x, y, s=7, fill='#C8102E', stroke='#F4EEE1'):
    return f'<path d="M{x} {y - s}L{x + s} {y}L{x} {y + s}L{x - s} {y}Z" fill="{fill}" stroke="{stroke}" stroke-width="2"/>'


def pier(x, y, h=26, fill='#E6DAC0', line='#102047'):
    """Trailhead: the battered (tapered) limestone pier from Westlake's C-building entry."""
    w0, w1 = h * 0.62, h * 0.36
    return (f'<path d="M{x - w0/2:.1f} {y}L{x - w1/2:.1f} {y - h}L{x + w1/2:.1f} {y - h}L{x + w0/2:.1f} {y}Z" fill="{fill}" stroke="{line}" stroke-width="1.6"/>'
            f'<path d="M{x - w0*0.42:.1f} {y - h*0.33:.1f}H{x + w0*0.42:.1f}M{x - w0*0.34:.1f} {y - h*0.66:.1f}H{x + w0*0.34:.1f}" stroke="{line}" stroke-width="1" opacity=".6"/>'
            f'<rect x="{x - w1/2 - 2:.1f}" y="{y - h - 4:.1f}" width="{w1 + 4:.1f}" height="4" fill="{line}"/>')


def trail(d, under='#102047', over='#F4EEE1', w=2.6, dash='7 6', under_op=0.55):
    return (f'<path d="{d}" fill="none" stroke="{under}" stroke-width="{w + 2.6}" stroke-linecap="round" stroke-linejoin="round" opacity="{under_op}"/>'
            f'<path d="{d}" fill="none" stroke="{over}" stroke-width="{w}" stroke-linecap="round" stroke-dasharray="{dash}"/>')


def tag(x, y, text, anchor='start', size=12, fg='#102047', bg='#F4EEE1', sub=None, pad=5):
    """Sticker-style label: condensed italic caps on a paper chip with a navy offset."""
    cw = size * 0.47
    w = len(text) * cw + pad * 2
    if sub:
        w = max(w, len(sub) * size * 0.5 + pad * 2)
    h = size + pad * 1.6 + (size + 2 if sub else 0)
    x0 = x if anchor == 'start' else (x - w if anchor == 'end' else x - w / 2)
    s = (f'<g><rect x="{x0 + 2:.1f}" y="{y + 2:.1f}" width="{w:.1f}" height="{h:.1f}" fill="#102047"/>'
         f'<rect x="{x0:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{bg}" stroke="#102047" stroke-width="1.2"/>'
         f'<text x="{x0 + pad:.1f}" y="{y + pad * 0.6 + size * 0.92:.1f}" font-family="Archivo, Arial Narrow, sans-serif" font-size="{size}" font-weight="800" font-style="italic" style="font-stretch:72%" fill="{fg}">{text}</text>')
    if sub:
        s += f'<text x="{x0 + pad:.1f}" y="{y + pad * 0.6 + size * 0.92 + size + 2:.1f}" font-family="Archivo, Arial, sans-serif" font-size="{size - 1}" font-weight="500" fill="#3A4560">{sub}</text>'
    return s + '</g>'


def grain_defs(fid):
    return (f'<filter id="{fid}" x="0" y="0" width="100%" height="100%">'
            f'<feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch" seed="7"/>'
            f'<feColorMatrix values="0 0 0 0 .06  0 0 0 0 .1  0 0 0 0 .2  0 0 0 .55 0"/></filter>')


def halftone_rows(pid, y_edge, width, color, rows=((-6, 2.1), (-13, 1.5), (-20, 0.9)), pitch=8):
    out = []
    for i, (dy, r) in enumerate(rows):
        off = (pitch / 2) if i % 2 else 0
        out.append(f'<pattern id="{pid}{i}" x="{off}" y="{y_edge + dy - pitch/2}" width="{pitch}" height="{pitch}" patternUnits="userSpaceOnUse"><circle cx="{pitch/2}" cy="{pitch/2}" r="{r}" fill="{color}"/></pattern>')
    rects = ''.join(f'<rect x="0" y="{y_edge + dy - pitch/2}" width="{width}" height="{pitch}" fill="url(#{pid}{i})"/>' for i, (dy, r) in enumerate(rows))
    return ''.join(out), rects


def sun(cx, cy, r, band_color, stripes=((4, 3), (13, 4), (23, 5), (34, 6))):
    s = f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#F0A81E"/>'
    for dy, h in stripes:
        s += f'<rect x="{cx - r - 2}" y="{cy + dy}" width="{2 * r + 4}" height="{h}" fill="{band_color}"/>'
    return s


def hill_mark(size=48, frame=True, sun_on=True, uid='hm'):
    """The scalable hill mark: three ridges in a rounded frame. Below 24px it drops to two ridges and no sun."""
    small = size < 24
    s = f'<svg width="{size}" height="{size}" viewBox="0 0 48 48" aria-hidden="true"><defs><clipPath id="{uid}"><rect x="1" y="1" width="46" height="46" rx="10"/></clipPath></defs>'
    s += f'<g clip-path="url(#{uid})"><rect width="48" height="48" fill="#F6E9CC"/>'
    if sun_on and not small:
        s += '<circle cx="31" cy="24" r="8" fill="#F0A81E"/>'
    if not small:
        s += '<path d="M0 30C8 25 14 27 20 25C26 23 32 22 38 25C42 27 46 25 48 24V48H0Z" fill="#7C8BA8"/>'
    s += '<path d="M0 34C6 31 12 30 18 32C24 34 30 30 36 30C40 30 44 32 48 31V48H0Z" fill="#46597F"/>' if not small else '<path d="M0 28C8 22 16 22 24 26C32 30 40 24 48 25V48H0Z" fill="#7C8BA8"/>'
    s += '<path d="M0 40C8 36 14 37 22 39C30 41 38 36 48 38V48H0Z" fill="#102047"/>' if not small else '<path d="M0 36C10 31 18 33 26 35C34 37 40 33 48 34V48H0Z" fill="#102047"/>'
    s += '</g>'
    if frame:
        s += '<rect x="1" y="1" width="46" height="46" rx="10" fill="none" stroke="#102047" stroke-width="2"/>'
    return s + '</svg>'


def ridge_glyph(w=28, h=8, color='#C8102E'):
    """Tab and nav accent: a three-crest ridge line replacing the flat underline."""
    return (f'<svg width="{w}" height="{h}" viewBox="0 0 28 8" aria-hidden="true" style="display:block">'
            f'<path d="M1 7C4 3 7 2 10 4.5C12 6 13 3 16 2C19 1 22 4 24 5C25.5 6 26.5 6 27 7" fill="none" stroke="{color}" stroke-width="2.4" stroke-linecap="round"/></svg>')


def mini_landscape(w, h, seed, tones=('#B3BCCD', '#7C8BA8', '#46597F'), sky='#F6E9CC', sun_x=None):
    """Header landscape: three ridges with trees and, if sun_x is given, the
    sun going down behind them."""
    rnd = random.Random(seed)
    layers = []
    for i, tone in enumerate(tones):
        base = h * (0.42 + 0.17 * i)
        pts, x = [], -20
        while x < w + 40:
            pts.append((x, base + rnd.uniform(-h * 0.09, h * 0.09)))
            x += rnd.uniform(w * 0.14, w * 0.26)
        trees = auto_trees(base_fn(pts), 0, w, 1.6 + i * 1.2, 2.6 + i * 1.6, 16 - i * 2, seed + i)
        p, _ = ridge(pts, w, h, tone, trees)
        layers.append(p)
    svg = f'<svg viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMax slice" width="100%" height="{h}" aria-hidden="true" style="display:block"><rect width="{w}" height="{h}" fill="{sky}"/>'
    if sun_x is not None:
        svg += sun(sun_x * w, h * 0.42, h * 0.2, sky, ((2, 1.5), (6, 2), (11, 2.5)))
    return svg + ''.join(layers) + '</svg>'


def live_oak(x, ground, k=1.0, fill='#102047', carve='#24365E'):
    """Framing live oak, linocut style: short forked trunk, wide low lumpy crown,
    a few gouge marks carved out of the canopy in the next ridge tone."""
    import random as _r
    rnd = _r.Random(int(x))
    t = (f'<path d="M{x - 9*k:.1f} {ground}C{x - 6*k:.1f} {ground - 40*k:.1f} {x - 14*k:.1f} {ground - 60*k:.1f} {x - 48*k:.1f} {ground - 86*k:.1f}'
         f'L{x - 40*k:.1f} {ground - 92*k:.1f}C{x - 10*k:.1f} {ground - 74*k:.1f} {x:.1f} {ground - 70*k:.1f} {x + 4*k:.1f} {ground - 96*k:.1f}'
         f'L{x + 12*k:.1f} {ground - 94*k:.1f}C{x + 12*k:.1f} {ground - 70*k:.1f} {x + 30*k:.1f} {ground - 70*k:.1f} {x + 70*k:.1f} {ground - 88*k:.1f}'
         f'L{x + 72*k:.1f} {ground - 80*k:.1f}C{x + 30*k:.1f} {ground - 60*k:.1f} {x + 10*k:.1f} {ground - 40*k:.1f} {x + 12*k:.1f} {ground}Z" fill="{fill}"/>')
    blobs = [(-120, -92, 34), (-82, -112, 40), (-36, -126, 44), (12, -130, 46), (58, -122, 42), (100, -106, 38), (136, -92, 30),
             (-150, -84, 22), (-60, -96, 30), (40, -98, 34), (90, -86, 26), (-100, -132, 24), (78, -146, 26), (0, -158, 26), (-50, -150, 24)]
    c = ''.join(f'<circle cx="{x + bx*k:.1f}" cy="{ground + by*k:.1f}" r="{r*k:.1f}" fill="{fill}"/>' for bx, by, r in blobs)
    g = ''
    for bx, by, r in blobs[:9]:
        a0 = rnd.uniform(200, 250)
        import math as _m
        x1 = x + bx*k + r*k*0.55*_m.cos(_m.radians(a0)); y1 = ground + by*k + r*k*0.55*_m.sin(_m.radians(a0))
        x2 = x + bx*k + r*k*0.55*_m.cos(_m.radians(a0 + 70)); y2 = ground + by*k + r*k*0.55*_m.sin(_m.radians(a0 + 70))
        g += f'<path d="M{x1:.1f} {y1:.1f}Q{x + bx*k:.1f} {ground + (by - r*0.75)*k:.1f} {x2:.1f} {y2:.1f}" fill="none" stroke="{carve}" stroke-width="{2.2*k:.1f}" stroke-linecap="round"/>'
    return f'<g>{t}{c}{g}</g>'


def crest_pts(f, trees, x0, x1, step=2.0):
    """The silhouette of a ridge (with its trees) as points from x0 to x1."""
    n = max(1, int(round(abs(x1 - x0) / step)))
    return [(x, silhouette(f, trees, x)) for x in (x0 + (x1 - x0) * i / n for i in range(n + 1))]


def poly_d(pts):
    return 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + 'Z'


def hspans(poly, y):
    """The x ranges where a horizontal line at y lies inside a polygon."""
    xs = []
    for (x0, y0), (x1, y1) in zip(poly, poly[1:] + poly[:1]):
        if (y0 <= y < y1) or (y1 <= y < y0):
            xs.append(x0 + (y - y0) * (x1 - x0) / (y1 - y0))
    xs.sort()
    return list(zip(xs[0::2], xs[1::2]))


def leaf_path(bx, by, tx, ty, w):
    """A pointed leaf (or bract) from its base to its tip, w wide each side."""
    mx, my = (bx + tx) / 2, (by + ty) / 2
    dx, dy = tx - bx, ty - by
    n = math.hypot(dx, dy) or 1
    px, py = -dy / n * w, dx / n * w
    return f'M{bx:.2f} {by:.2f}Q{mx + px:.2f} {my + py:.2f} {tx:.2f} {ty:.2f}Q{mx - px:.2f} {my - py:.2f} {bx:.2f} {by:.2f}Z'


def cedar(x, y, h, fill, lean=0.0):
    """Ashe juniper: a dense rounded cone, a little lopsided."""
    w = h * 0.34
    return (f'<path d="M{x - w:.1f} {y + 1:.1f}C{x - w * 1.05:.1f} {y - h * .55:.1f} {x - w * .35 + lean:.1f} {y - h:.1f} {x + lean:.1f} {y - h:.1f}'
            f'C{x + w * .4 + lean:.1f} {y - h:.1f} {x + w * 1.05:.1f} {y - h * .5:.1f} {x + w:.1f} {y + 1:.1f}Z" fill="{fill}"/>')


def poisson_disk(region, rmin, seed, bounds, tries=30, squash=0.6):
    """Points spread like plants in a field: none closer than rmin(x, y),
    which can change across the field. Distances count vertical gaps 1/squash
    times as much, because the field lies back in perspective."""
    rnd = random.Random(seed)
    x0, x1, y0, y1 = bounds
    pts, active = [], []
    for _ in range(4000):
        x, y = rnd.uniform(x0, x1), rnd.uniform(y0, y1)
        if region(x, y):
            pts.append((x, y))
            active.append((x, y))
            break
    while active:
        i = rnd.randrange(len(active))
        ax, ay = active[i]
        r = rmin(ax, ay)
        for _ in range(tries):
            a = rnd.uniform(0, 2 * math.pi)
            d = rnd.uniform(r, 2 * r)
            x, y = ax + math.cos(a) * d, ay + math.sin(a) * d * squash
            if not (x0 <= x <= x1 and y0 <= y <= y1) or not region(x, y):
                continue
            rr = rmin(x, y)
            if all((x - px) ** 2 + ((y - py) / squash) ** 2 >= min(rr, rmin(px, py)) ** 2
                   for px, py in pts if abs(px - x) < 2 * rr + 40):
                pts.append((x, y))
                active.append((x, y))
                break
        else:
            active.pop(i)
    return pts


def flower(prefix, kind, x, y, sc):
    """One wildflower standing at (x, y). The page's breeze (breeze.js) finds
    flowers by this exact markup, so keep its shape."""
    return f'<use href="#{prefix}-{kind}" width="12" height="24" transform="translate({x:.1f} {y:.1f}) scale({sc:.2f}) translate(-6 -24)"/>'


def meadow(prefix, ground, x0, x1, bottom, seed, size=(0.62, 1.95), gap=10.5, paintbrush=0.09, skip=None):
    """Wildflowers on a slope, spaced so each one reads as a plant: small and
    close near the crest, large and wide apart at the front, thicker in drifts
    and thinner between them. ground(x) is the crest line; skip(x, y) keeps an
    area clear."""
    rnd = random.Random(seed)
    ph = [rnd.uniform(0, 6.3) for _ in range(3)]

    def drift(x):
        v = 0.5 + 0.22 * math.sin(x / 97 + ph[0]) + 0.18 * math.sin(x / 41 + ph[1]) + 0.1 * math.sin(x / 23 + ph[2])
        return max(0.0, min(1.0, v))

    def depth(x, y):
        c = ground(x)
        return max(0.0, min(1.0, (y - c) / max(1.0, bottom - c)))

    def scale(x, y):
        return size[0] + size[1] * depth(x, y) ** 1.5

    def region(x, y):
        return ground(x) + 2 < y < bottom + 6 and not (skip and skip(x, y))

    def rmin(x, y):
        return (gap * scale(x, y) + 5) * (2.4 - 1.7 * drift(x))

    top = min(ground(x) for x in range(int(x0), int(x1) + 1, 4))
    items = []
    for x, y in poisson_disk(region, rmin, seed, (x0, x1, top, bottom + 4)):
        s = scale(x, y) * rnd.uniform(.88, 1.1)
        kind = 'pb' if rnd.random() < paintbrush else 'bb'
        items.append((y, flower(prefix, kind, x, y, s * (0.9 if kind == 'pb' else 1))))
    items.sort()
    return ''.join(i[1] for i in items)


def carpet(x0, x1, top, bottom, seed, fill='#3B58B8'):
    """A far field of bluebonnets: one shape whose top edge is a fringe of tiny
    flower spikes, thinning out at both ends, flecked with white tips and the
    odd paintbrush. top(x) is the field's upper edge."""
    rnd = random.Random(seed)
    d = [f'M{x0} {bottom}']
    tips = []
    x = x0
    while x < x1:
        t = (x - x0) / (x1 - x0)
        taper = min(1.0, t / 0.18, (1 - t) / 0.18)
        base = top(x) + (1 - taper) * 16
        w = rnd.uniform(2.2, 3.4)
        h = rnd.uniform(3.5, 6.5) * (0.4 + 0.6 * taper)
        d.append(f'L{x:.1f} {base:.1f}L{x + w / 2:.1f} {base - h:.1f}')
        if rnd.random() < 0.22 * taper:
            tips.append((x + w / 2, base - h))
        x += w
    d.append(f'L{x1} {top(x1) + 16:.1f}L{x1} {bottom}Z')
    s = f'<path d="{"".join(d)}" fill="{fill}" stroke="{fill}" stroke-width="1.2" stroke-linejoin="round"/>'
    s += ''.join(f'<circle cx="{u:.1f}" cy="{v + 0.6:.1f}" r="1.05" fill="{INK["paper"] if rnd.random() < .85 else INK["brush"]}"/>' for u, v in tips)
    return s
