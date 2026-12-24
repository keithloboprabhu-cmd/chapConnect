"""Generates the Pride of the Hills artwork used across the app.

Run:  python3 scripts/hills_art/build.py
Out:  src/art/hillsArt.js  (SVG inner markup strings, plus the meadow line the
      intro's running Chap follows)

The art is the screenprint landscape of the Pride of the Hills design: layered
ridges with live oak and Ashe juniper, stair-step limestone, Lake Austin and
the Pennybacker Bridge, the Austin skyline on the horizon, and bluebonnets and
Indian paintbrush. React renders each string inside an <svg> with its viewBox.
"""
import json
import math
import random
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from hills import *  # noqa: E402,F401

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'art', 'hillsArt.js')


RUST, RUST_HI, RUST_LO = '#8A4527', '#C2703F', '#4E2615'
# cedar and brush on the limestone: nearer, so greener than the blue ridges
BRUSH, BRUSH_HI = INK['oak'], FLORA_LEAF
# downtown Austin on the horizon, between the two farthest ridge inks
CITY, CITY_HI = '#97A2BA', '#C3CADA'


def skyline(G=522):
    """Downtown Austin far off behind the bridge, flat and pale like the far
    ridges, its bases running down behind the fourth ridge. The buildings line
    up the way they do from the Pennybacker Bridge, looking south-east: to the
    north the UT Tower on its Main Building and the Capitol (framed by the
    arch), then downtown: the Waterline (the tallest: three stacked blocks
    joined by see-through bands of V columns, under a thin roof slab), the
    Frost Bank Tower (pyramid crown, with the round Frost logos that make the
    owl's eyes), Sixth and Guadalupe (stacked blocks, a west shoulder and a
    glass parapet), the Austonian (an ellipse, with a crown that bows up), One Congress Plaza at 111 Congress (the stepped triangle), 360
    Condominiums (a stepped glass crown and spire), the Independent (the
    "Jenga") and Block 185 (the sail). A moonlight tower stands against the
    sun. Plain blocks fill in between, each lower than its neighbours' crowns
    so every top reads on its own."""
    def rect(x0, x1, top, bottom=G):
        return [(x0, bottom), (x0, top), (x1, top), (x1, bottom)]

    shapes, lights = [], []
    add = lambda pts: shapes.append(poly_d(pts))
    light = lambda x0, x1, y0, y1: lights.append(f'<rect x="{x0}" y="{y0}" width="{x1 - x0:.2f}" height="{y1 - y0:.2f}"/>')
    # plain blocks: the rest of the city
    for x0, x1, top in [(612, 626, 470), (626, 638, 478), (680, 686, 484), (795, 802, 446), (824, 832, 448),
                        (853, 862, 432), (878, 886, 442), (914, 924, 446), (940, 950, 434), (978, 988, 446),
                        (1026, 1040, 452), (1040, 1056, 428), (1043, 1053, 422), (1056, 1070, 446), (1074, 1090, 438),
                        (1094, 1110, 456), (1114, 1128, 446), (1132, 1150, 462), (1156, 1174, 468)]:
        add(rect(x0, x1, top))
    # the UT Tower: the Main Building's hipped roof, the square shaft, the
    # cornice, the clock stage with its corner urns, and the open colonnade
    # with a flat roof (no spire), the sky showing between its columns
    add([(640, G), (640, 479), (645, 474.5), (675, 474.5), (680, 479), (680, G)])
    add(rect(653.5, 666.5, 446, 475))
    add(rect(652.5, 667.5, 443.5, 446.5))
    add(rect(655, 665, 437.5, 444))
    add(rect(654.2, 656.2, 435.6, 438))
    add(rect(663.8, 665.8, 435.6, 438))
    for cx in (656.2, 658.7, 661.3, 663.8):
        add(rect(cx - .6, cx + .6, 428.5, 438))
    add(rect(655.6, 664.4, 426.6, 429))
    add(rect(656.8, 663.2, 425.4, 426.9))
    lights.append('<circle cx="660" cy="440.8" r="1.9"/>')
    # the Capitol: long wings with low-domed pavilions at the ends, the
    # pedimented centre, the tall drum with its colonnade, the dome (taller
    # than a half sphere), the lantern and the Goddess of Liberty
    add(rect(685, 755, 477))
    for a in (685, 746):
        add(rect(a, a + 9, 474.5))
        shapes.append(f'M{a + 1.2} 474.8Q{a + 4.5} 468.8 {a + 7.8} 474.8Z')
    add(rect(709, 731, 474))
    add([(707.5, 474.5), (720, 468.4), (732.5, 474.5)])
    add(rect(712.5, 727.5, 462.5, 470))
    add(rect(713.5, 726.5, 453.6, 463))
    add(rect(712.8, 727.2, 451.8, 454))
    add(rect(714.6, 725.4, 449.6, 452.2))
    shapes.append('M714.8 450C714.8 442.6 717.1 437.6 720 436.8C722.9 437.6 725.2 442.6 725.2 450Z')
    add(rect(718.4, 721.6, 431.6, 437.6))
    add(rect(718.9, 721.1, 430.4, 431.9))
    add(rect(719.45, 720.55, 425.4, 430.6))
    for x in (715.3, 717.5, 719.65, 721.8, 724):
        light(x, x + .75, 455.6, 461.4)
    lights.append('<path d="M720 436.8C722.9 437.6 725.2 442.6 725.2 450H722.9C722.9 444 721.8 439.2 720 436.8Z"/>')
    # the Waterline, the tallest (1,025 ft): three stacked blocks. A full-width
    # office block whose west edge leans in as it rises, a see-through band of
    # V megacolumns, a residential shaft about four-fifths as wide that steps
    # in more on the lake side, another V band for the crown, and a thin roof
    # slab with a slight tilt. Faint floor bands give it its striated look.
    add([(760, G), (766, 402.5), (795, 402.5), (795, G)])
    add(rect(771, 774, 394, 403))
    add(rect(784, 787, 394, 403))
    add(rect(769, 791.5, 322, 394.5))
    add(rect(769, 770.8, 307.5, 322.5))
    add(rect(789.7, 791.5, 307.5, 322.5))
    add([(767.5, 308), (767.5, 305.6), (793, 304.4), (793, 308)])
    lights.append(f'<path d="M767 402.2L772.5 394.4L778.5 402.2L785.5 394.4L791.5 402.2" '
                  f'fill="none" stroke="{CITY}" stroke-width="1.1"/>')
    lights.append(f'<path d="M770.6 308.2L775.4 321.8L780.2 308.2L785 321.8L789.8 308.2" '
                  f'fill="none" stroke="{CITY}" stroke-width="1.1"/>')
    for y in range(328, 392, 7):
        light(770.5, 790, y, y + .6)
    for y in range(410, 470, 8):
        light(767.5 - (y - 402.5) * 6 / 119.5 + 2, 793.5, y, y + .6)
    # the Frost Bank Tower: notched shoulders, the pyramid crown with its two
    # "ears", a spire, and the round Frost logos that make the owl's eyes
    add(rect(802, 824, 431))
    add(rect(803.6, 822.4, 423, 431.5))
    add(rect(805.2, 820.8, 415.5, 423.5))
    add([(806, 416), (806, 408.5), (808.3, 402.5), (810.4, 407.5), (813, 394.5), (815.6, 407.5), (817.7, 402.5), (820, 408.5), (820, 416)])
    add(rect(812.5, 813.5, 384, 395.5))
    lights.append('<circle cx="809.6" cy="411.6" r="1.35"/><circle cx="816.4" cy="411.6" r="1.35"/>')
    # Sixth and Guadalupe (875 ft): stacked blocks. An office block, a terrace
    # notch, then the taller, slightly wider residential block; a lower shoulder
    # on the west side that stops about two-thirds up; a slim glass column up
    # the east edge; a flat top with a glass parapet screen.
    add(rect(827.5, 836, 404))
    add(rect(836, 852, 421))
    add(rect(834.5, 853.5, 340, 421.5))
    add(rect(836.5, 851.5, 333.5, 340.5))
    light(834.5, 853.5, 420.4, 421.6)
    light(851.2, 852.3, 343, 470)
    for x in (838.6, 841.6, 844.6, 847.6):
        light(x - .35, x + .35, 335, 339)
    # the Austonian (683 ft): an ellipse in plan, so its edges round off, and a
    # slightly narrower glass crown whose top edge bows up. No spire.
    shapes.append(f'M862 {G}V376.5Q862 372 866.5 372H873.5Q878 372 878 376.5V{G}Z')
    shapes.append('M863.6 372.6V363.6Q870 358.8 876.4 363.6V372.6Z')
    light(875.4, 876.3, 378, 470)
    # One Congress Plaza (111 Congress): nesting setbacks stepping up to a
    # flat top, the stepped triangle on Congress Avenue
    half, y, pts = 14, 452, [(886, G)]
    for nxt in (12, 10, 8, 6, 4.5):
        pts += [(900 - half, y), (900 - nxt, y)]
        half, y = nxt, y - 5.5
    pts.append((900 - half, y))
    add(pts + [(1800 - px, py) for px, py in reversed(pts)])
    # 360 Condominiums: a stepped glass crown and an antenna spire
    add(rect(924, 940, 405))
    add(rect(925.6, 938.4, 398, 405.5))
    add(rect(927.6, 936.4, 392, 398.5))
    add(rect(929.6, 934.4, 387, 392.5))
    add(rect(931.5, 932.5, 368, 387.5))
    light(925.6, 938.4, 397.6, 398.4)
    light(927.6, 936.4, 391.6, 392.4)
    # the Independent, the "Jenga": blocks slid alternately off a central core
    left, right = (951.5, 971.5), (956.5, 976.5)
    for (a, b), top, bottom in [(left, 438, G), (right, 414, 438.5), (left, 390, 414.5), (right, 366, 390.5)]:
        add(rect(a, b, top, bottom))
    add(rect(957.5, 975.5, 362, 366.5))
    for x in (960, 963, 966, 969, 972):
        light(x, x + .6, 362.6, 365.6)
    for y in (438, 414, 390):
        light(956.5, 971.5, y - .45, y + .45)
    # Block 185, the sail: sheer on its north side, its roof swelling down
    # toward the lake like a sail in the wind
    shapes.append(f'M988 {G}V392H991.5C1005.5 392.6 1019.5 409 1026 458V{G}Z')
    lights.append(f'<path d="M993.4 399.6C1004.6 400.4 1015.2 413.5 1020.2 452" fill="none" stroke="{CITY_HI}" stroke-width="1.1"/>')
    # a moonlight tower against the setting sun: a thin iron mast and its
    # ring of lamps
    add([(1190.6, G), (1191.6, 392), (1192.4, 392), (1193.4, G)])
    add(rect(1188.2, 1195.8, 389.4, 391.6))
    add(rect(1191.2, 1192.8, 386.4, 389.6))
    paths = ''.join(f'<path d="{d}"/>' for d in shapes)
    # drawn a touch taller than it stands: squeeze it down onto its base line
    # so the towers stay clear of the photo the Home page puts above them
    k = 0.88
    return (f'<g class="skyline" transform="translate(0 {G * (1 - k):.2f}) scale(1 {k})">'
            f'<g fill="{CITY}">{paths}</g><g fill="{CITY_HI}">{"".join(lights)}</g></g>')


def mound(x, y, r, kind='o', sink=1.8):
    """A shrub (or a cedar, kind 'j') standing on flat ground at y: the same
    lobed outline the ridges use, with a flat foot just under the ground."""
    flat = lambda _: y
    span = r * 1.5
    top = [(u, silhouette(flat, [(x, r, kind)], u)) for u in (x - span + i for i in range(int(2 * span) + 1))]
    top = [(u, v) for u, v in top if v < y - 0.2]
    if len(top) < 2:            # too small to draw: a point, so paths stay valid
        return [(x, y), (x, y)]
    return top + [(top[-1][0], y + sink), (top[0][0], y + sink)]


def hero(W=1440, H=680):
    """The Home poster: Hill Country at sundown, looking across the canyon of
    Lake Austin to the Pennybacker Bridge, with downtown Austin far off on the
    horizon. The ridges step back in five inks; the near hills are limestone
    escarpments, benches stepping up from the edges and breaking off to the
    water in stairs, with cedar and brush on the benches and a band of brush,
    bluebonnets and paintbrush at their feet; the bridge's arch lands on their
    stairs. Bluebonnets stand one by one in the meadow in front. The upper left
    stays open sky for the page's headline, a phone's crop is centred on the
    bridge, and the page can slot a photo in front of the sky at the
    `<!--photo-->` mark."""
    out = []
    # sky: three flat bands joined by halftone rows, and the setting sun
    e1, e2 = 336, 402
    hd, hr = halftone_rows('hht', e1, W, INK['sky2'])
    hd2, hr2 = halftone_rows('hhu', e2, W, INK['sky3'])
    hw, hwr = halftone_rows('hhw', 566, 320, '#8EA2CA', rows=((4, 1.8), (11, 1.4), (18, 1.0), (25, .6)), pitch=7)
    out.append(f'<defs>{defs_flora("hlf")}{hd}{hd2}{hw}</defs>')
    out.append(f'<rect width="{W}" height="{H}" fill="{INK["sky1"]}"/>{hr}')
    out.append(f'<rect y="{e1}" width="{W}" height="{H}" fill="{INK["sky2"]}"/>{hr2}')
    out.append(f'<rect y="{e2}" width="{W}" height="{H}" fill="{INK["sky3"]}"/>')
    out.append('<!--photo-->')
    out.append(sun(1250, 422, 70, INK['sky3'], ((8, 3), (19, 4), (31, 5), (44, 6))))

    def layer(pts, fill, trees=(), step=2.0):
        f = base_fn(pts)
        out.append(f'<path d="{poly_d([(-2, H + 2)] + crest_pts(f, trees, -2, W + 2, step) + [(W + 2, H + 2)])}" fill="{fill}"/>')
        return f

    # far hills, kept calm: long flat mesa tops and soft domes, few trees
    r5 = [(0, 438), (110, 428), (250, 428), (330, 438), (450, 432), (560, 442), (680, 448), (760, 446), (860, 434), (960, 424), (1170, 424), (1240, 436), (1330, 430), (1440, 436)]
    layer(r5, INK['r5'], step=4)
    # the city stands between the farthest hills and the next
    out.append(skyline())
    r4 = [(0, 468), (120, 454), (200, 454), (300, 464), (420, 452), (540, 468), (640, 488), (720, 496), (800, 488), (900, 464), (980, 452), (1060, 452), (1140, 464), (1270, 454), (1440, 466)]
    layer(r4, INK['r4'], auto_trees(base_fn(r4), 0, W, 2.4, 3.6, 26, 41, juniper=.6, avoid=[(640, 800)]), step=3)
    # the hills behind the canyon part to let the lake through
    r3 = [(0, 500), (150, 486), (300, 496), (440, 484), (540, 500), (610, 532), (668, 556), (720, 562), (772, 556), (830, 532), (900, 504), (1000, 494), (1100, 500), (1210, 486), (1320, 494), (1440, 488)]
    layer(r3, INK['r3'], auto_trees(base_fn(r3), 0, W, 3.4, 5.6, 22, 31, avoid=[(590, 850)], juniper=.5))
    # the lake under the bridge, with the bright sky reflected in halftone
    out.append(f'<path d="M560 566H880V640H560Z" fill="{INK["lake"]}"/><g transform="translate(560 0)">{hwr}</g>')

    # The canyon walls: a limestone escarpment on each side. Benches step up
    # from the edges of the poster and the rock breaks off to the water in
    # stairs; the bridge's ends sit on the rims, where the road runs on into
    # cuts in the rock behind the cedar.
    deck = 548

    def stairs(x0, y0, x1, y1, cuts, lean):
        pts = [(x0, y0)]
        prev = 0.0
        for c in cuts:
            pts.append((x0 + (x1 - x0) * prev + lean, y0 + (y1 - y0) * (prev + (c - prev) * 0.82)))
            pts.append((x0 + (x1 - x0) * c, y0 + (y1 - y0) * c))
            prev = c
        return pts

    def chipped(pts, seed, jog=1.3):
        """Breaks up the stairs' long risers so the rock looks broken off
        rather than sawn: each riser taller than 5 gets two small jogs."""
        rnd = random.Random(seed)
        res = [pts[0]]
        for (xa, ya), (xb, yb) in zip(pts, pts[1:]):
            if abs(yb - ya) >= 5:
                for f in (0.3, 0.62):
                    res.append((xa + (xb - xa) * f + rnd.uniform(-jog, jog), ya + (yb - ya) * f))
            res.append((xb, yb))
        return res

    faceL = chipped(stairs(566, 552, 598, 616, (0.2, 0.42, 0.56, 0.8, 1.0), 1.2), 41)
    faceR = chipped(stairs(874, 552, 842, 616, (0.24, 0.4, 0.62, 0.82, 1.0), -1.2), 42)
    # The benches sit on the same beds on both sides of the canyon, the way
    # flat-lying limestone weathers, one level every 10 or 11 px: long low
    # benches away from the water, and two-bed cliffs where the river cut in.
    topL = [(-2, 542), (88, 542), (91, 531), (196, 531), (199, 520), (286, 520), (289, 509), (330, 509), (333, 499), (452, 499),
            (458, 520), (520, 520), (526, 542), (566, 548)]
    topR = [(874, 548), (884, 542), (888, 520), (936, 520), (942, 499), (1060, 499), (1063, 509), (1150, 509), (1153, 520),
            (1250, 520), (1253, 531), (1360, 531), (1363, 542), (W + 2, 542)]
    polyL = topL + faceL + [(598, H + 2), (-2, H + 2)]
    polyR = [(842, H + 2)] + list(reversed(faceR)) + topR + [(W + 2, H + 2)]

    # Limestone weathers to a warm grey rather than tan. Each set is base, lit,
    # dim, shadow and crack: the left escarpment faces the sun, and the right
    # one is in its own shadow.
    ROCK_SUN = ('#E6DECE', '#EEE7DA', '#DBD2C1', '#B9B0A1', '#9C9385')
    ROCK_SHADE = ('#CEC4B1', '#D7CEBD', '#C4B9A5', '#A39A8C', '#8A8276')
    # the texture runs to many small shapes, so its paths are written short:
    # pairs after the first are implied line-tos
    line_d = lambda pts: 'M' + ' '.join(f'{x:.1f} {y:.1f}' for x, y in pts)
    short_d = lambda pts: line_d(pts) + 'Z'

    def escarpment(cid, poly, beds, tones, seed):
        """Flat-lying limestone, drawn as stone rather than boards. Every bed
        breaks into blocks of uneven width along joints that wander down
        through it and never line up with the bed above, and some blocks
        catch more light than others. Under each ledge the overhang throws a
        shadow that comes and goes where the lip has broken away, ragged along
        its foot, with a notch knocked out where a joint meets it, a rain
        streak below now and then, and a few pits in the rock. All kept inside
        the outline."""
        base, lit, dim, shadow, crack = tones
        rnd = random.Random(seed)
        d = poly_d(poly)
        blocks = {lit: [], dim: []}
        streaks, cracks, shades, notches, pits = [], [], [], [], []

        def part(joint, f):
            """The top of a joint, down to fraction f of the bed."""
            (xa, ya), (xm, ym), (xb, yb) = joint
            y = ya + (yb - ya) * f
            if y <= ym:
                return [(xa, ya), (xa + (xm - xa) * (y - ya) / (ym - ya), y)]
            return [(xa, ya), (xm, ym), (xm + (xb - xm) * (y - ym) / (yb - ym), y)]

        beds = sorted(beds)
        for ya, yb in zip(beds, beds[1:]):
            h = yb - ya
            for sx0, sx1 in hspans(poly, (ya + yb) / 2):
                x, prev = sx0 - rnd.uniform(4, 24), None
                while True:
                    joint = [(x + rnd.uniform(-.6, .6), ya), (x + rnd.uniform(-1.6, 1.6), ya + h * rnd.uniform(.35, .65)),
                             (x + rnd.uniform(-2.2, 2.2), yb)]
                    if prev:
                        r = rnd.random()
                        if r < .44:
                            blocks[lit if r < .26 else dim].append(short_d(prev + joint[::-1]))
                        if rnd.random() < .1:   # a cluster of solution pits
                            px, py = (prev[1][0] + joint[1][0]) / 2 + rnd.uniform(-6, 6), ya + h * rnd.uniform(.35, .7)
                            for _ in range(rnd.randint(3, 5)):
                                pits.append(f'M{px + rnd.uniform(-4, 4):.1f} {py + rnd.uniform(-1.6, 1.6):.1f}h{rnd.uniform(.1, .9):.1f}')
                    if sx0 < x < sx1:
                        cracks.append(line_d(part(joint, 1 if rnd.random() < .7 else rnd.uniform(.55, .85))))
                        if rnd.random() < .45:   # the ledge has chipped where the joint meets it
                            w, deep, jx = rnd.uniform(1.4, 2.8), rnd.uniform(2.4, 4.4), joint[0][0]
                            notches.append(short_d([(jx - w, ya - .2), (jx + w, ya - .2), (jx + rnd.uniform(-.5, .5), ya + deep)]))
                    if x > sx1:
                        break
                    prev = joint
                    x += rnd.uniform(2.4, 7.0) * min(h, 15)
            # the overhang's shadow, in runs, with the lip broken between them
            for sx0, sx1 in hspans(poly, ya + .6):
                x = sx0 - rnd.uniform(0, 30)
                while x < sx1:
                    run = rnd.uniform(44, 150)
                    n = max(3, int(run / 13))
                    foot = [(x + run * i / n + (rnd.uniform(-1.2, 1.2) if 0 < i < n else 0),
                             ya + (rnd.uniform(1.4, 3.9) if 0 < i < n else .5)) for i in range(n + 1)]
                    shades.append(short_d([(x, ya - .3), (x + run, ya - .3)] + foot[::-1]))
                    if rnd.random() < .4:   # rain has streaked the face below
                        cx, w, foot_y = x + run * rnd.uniform(.2, .8), rnd.uniform(2.5, 6), ya + h * rnd.uniform(.5, .95)
                        streaks.append(short_d([(cx - w / 2, ya + 2), (cx + w / 2, ya + 2), (cx + w * .12, foot_y), (cx - w * .12, foot_y)]))
                    x += run + rnd.uniform(3, 11)
        group = lambda fill, ds: f'<path d="{"".join(ds)}" fill="{fill}"/>' if ds else ''
        return (f'<clipPath id="{cid}"><path d="{d}"/></clipPath><path d="{d}" fill="{base}"/><g clip-path="url(#{cid})">'
                + group(lit, blocks[lit]) + group(dim, blocks[dim]) + group(dim, streaks)
                + f'<path d="{"".join(cracks)}" fill="none" stroke="{crack}" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/>'
                + group(shadow, shades) + group(shadow, notches)
                + f'<path d="{"".join(pits)}" stroke="{shadow}" stroke-width="1.1" stroke-linecap="round"/></g>')

    def boulders(spots, tones, seed):
        """Blocks fallen from the ledges, lying at the foot of the stairs:
        flat underneath, lit on the right, where the sun is, and shaded down
        their left flank."""
        base, lit, dim, shadow, crack = tones
        rnd = random.Random(seed)
        s = []
        for x, y, r in spots:
            w, top = r * rnd.uniform(1.25, 1.6), y - r * rnd.uniform(.95, 1.1)
            body = [(x - w, y), (x - w * .96, y - r * .42), (x - w * .58, top + r * .08), (x + w * .12, top),
                    (x + w * .74, y - r * .78), (x + w, y - r * .3), (x + w * .97, y)]
            flank = [(x - w, y), (x - w * .96, y - r * .42), (x - w * .58, top + r * .08), (x - w * .22, y - r * .5), (x - w * .12, y)]
            s.append(f'<path d="{poly_d(body)}" fill="{lit}"/><path d="{poly_d(flank)}" fill="{shadow}"/>')
        return ''.join(s)

    ledges = [500.5, 510.5, 521.5, 532.5, 543.5]
    out.append(escarpment('hcl', polyL, ledges + [554, 565, 579, 588, 603.5, 618], ROCK_SUN, 5))
    out.append(escarpment('hcr', polyR, ledges + [554, 567.5, 577.5, 591.5, 604.5, 618], ROCK_SHADE, 6))

    def bench_plants(top, seed, keep=lambda x: True):
        """Shrubs and cedar along the benches, in clumps with bare rock
        between them."""
        rnd = random.Random(seed)
        plants = []
        for (xa, ya), (xb, yb) in zip(top, top[1:]):
            if abs(ya - yb) > 1 or xb - xa < 14:
                continue
            x = xa + rnd.uniform(4, 16)
            while x < xb - 5:
                if rnd.random() < 0.62 and keep(x):
                    for _ in range(rnd.choice((1, 1, 2, 2, 3))):
                        if x > xb - 5:
                            break
                        k = 'j' if rnd.random() < 0.3 else 'o'
                        r = rnd.uniform(7, 11.5) if k == 'j' else rnd.uniform(5, 10)
                        plants.append((x, r, k))
                        x += r * rnd.uniform(1.1, 1.6)
                x += rnd.uniform(14, 44)
        return plants

    def bench_brush(cid, top, x0, x1, trees, seed):
        """One green shape that runs along every bench as a fringe and rises
        where a plant stands, lit on the sun side, with small flowers in the
        bare stretches between the clumps."""
        f = base_fn(top)
        crest = crest_pts(f, trees, x0, x1, 1.5)
        fringe = [(x, f(x) + 3.4) for x, _ in reversed(crest)]
        d = poly_d(crest + fringe)
        s = f'<clipPath id="{cid}"><path d="{d}"/></clipPath><path d="{d}" fill="{BRUSH}"/>'
        s += f'<g clip-path="url(#{cid})" fill="{BRUSH_HI}">'
        s += ''.join(f'<circle cx="{x + r * .3:.1f}" cy="{f(x) - r * (.62 if k == "o" else 1.0):.1f}" r="{r * (.42 if k == "o" else .3):.1f}"/>' for x, r, k in trees)
        s += '</g>'
        rnd = random.Random(seed)
        for (xa, ya), (xb, yb) in zip(top, top[1:]):
            if abs(ya - yb) > 1 or xb - xa < 14:
                continue
            x = xa + rnd.uniform(4, 12)
            while x < xb - 4:
                if not any(abs(x - tx) < r * 1.5 for tx, r, _ in trees) and rnd.random() < 0.7:
                    s += flower('hlf', 'pb' if rnd.random() < 0.3 else 'bb', x, f(x) + 1.6, rnd.uniform(.4, .52))
                x += rnd.uniform(9, 22)
        return s
    out.append(bench_brush('hbl', topL, -2, 566, bench_plants(topL, 15), 15))
    out.append(bench_brush('hbr', topR, 874, W + 2, bench_plants(topR, 16), 16))
    # shrubs hold on to the ledges lower down, each with a flower or two
    rnd = random.Random(9)
    tufts = []
    for x, y in [(30, 554), (118, 565), (190, 554), (262, 579), (330, 554), (402, 565), (480, 532.5), (506, 579), (581, 579), (591, 603.5),
                 (857, 577.5), (849, 604.5), (912, 543.5), (1000, 554), (1074, 567.5), (1150, 577.5), (1206, 554), (1290, 567.5), (1372, 554), (1420, 577.5)]:
        r = rnd.uniform(5, 8.5)
        k = 'j' if rnd.random() < 0.25 else 'o'
        tufts.append(f'<path d="{poly_d(mound(x, y, r, k))}" fill="{BRUSH}"/>')
        if k == 'o':
            tufts.append(f'<circle cx="{x + r * .3:.1f}" cy="{y - r * .5:.1f}" r="{r * .32:.1f}" fill="{BRUSH_HI}"/>')
        for dx in ((r * 1.5 + 2,) if rnd.random() < 0.6 else (r * 1.5 + 2, -r * 1.5 - 2)):
            tufts.append(flower('hlf', 'pb' if rnd.random() < 0.35 else 'bb', x + dx, y + .6, rnd.uniform(.44, .54)))
    out.append(''.join(tufts))
    # open water in front of the bluffs' feet
    out.append(f'<path d="M598 616H842C876 628 906 642 926 662H514C544 642 570 628 598 616Z" fill="{INK["lake"]}"/>')
    for x, y, w in [(700, 580, 40), (650, 594, 56), (760, 600, 50), (620, 628, 70), (740, 634, 64)]:
        out.append(f'<path d="M{x} {y}h{w}" stroke="{INK["paper"]}" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>')
    # blocks fallen from the ledges lie where the stairs meet the water
    out.append(boulders([(600.5, 614.5, 3.0), (607, 617.2, 2.0)], ROCK_SUN, 53)
               + boulders([(846, 614.5, 3.4), (853.5, 617, 2.5), (839.5, 617.5, 1.8)], ROCK_SHADE, 54))

    # Pennybacker Bridge (Loop 360): one weathering-steel arch springing from
    # the stairs. It passes under the roadway near each end (short columns carry
    # the road) and rises above it in the middle (the road hangs from it).
    ax0, ax1, ay = 591, 849, 602
    apex = deck - 48
    cy = 2 * apex - ay        # quadratic control point that puts the crown at apex
    mid = (ax0 + ax1) / 2

    def arch_y(x):
        t = (x - ax0) / (ax1 - ax0)
        return (1 - t) ** 2 * ay + 2 * (1 - t) * t * cy + t * t * ay
    arch = f'M{ax0} {ay} Q{mid} {cy} {ax1} {ay}'
    out.append(f'<path d="M{ax0 + 3} {ay - 4} Q{mid} {cy - 8} {ax1 - 3} {ay - 4}" fill="none" stroke="{RUST_LO}" stroke-width="4.5"/>')
    for x in range(ax0 + 9, ax1 - 4, 10):
        y = arch_y(x)
        if y > deck + 3:
            out.append(f'<path d="M{x} {deck}V{y:.1f}" stroke="{RUST_LO}" stroke-width="2.4"/>')
        elif y < deck - 3:
            out.append(f'<path d="M{x} {y:.1f}V{deck}" stroke="{RUST_LO}" stroke-width="1" opacity=".85"/>')
    out.append(f'<path d="{arch}" fill="none" stroke="{RUST}" stroke-width="7"/>')
    out.append(f'<path d="{arch}" fill="none" stroke="{RUST_HI}" stroke-width="1.5" transform="translate(0 -2.4)"/>')
    out.append(f'<path d="M494 {deck + 2.5}H946" stroke="{RUST_LO}" stroke-width="8"/>'
               f'<path d="M494 {deck}H946" stroke="{RUST}" stroke-width="3.2"/>'
               f'<path d="M494 {deck - 4}H946" stroke="{INK["paper"]}" stroke-width="1.2" opacity=".85"/>')
    # the road runs on into the rock behind the cedar
    for x, y, h in [(488, 553, 22), (503, 553, 15), (952, 553, 21), (938, 553, 14)]:
        out.append(cedar(x, y, h, BRUSH))

    # the meadow in front, and where it meets the rock a band of brush with
    # bluebonnets and paintbrush standing in front of it, one by one
    r1 = [(0, 604), (160, 592), (340, 606), (480, 600), (590, 616), (700, 644), (800, 650), (900, 634), (1000, 618), (1100, 612), (1240, 620), (1440, 608)]
    f1 = base_fn(r1)
    rnd = random.Random(23)
    band, lights, gaps = [], [], []
    for x0, x1 in [(-6, 552), (892, W + 6)]:
        x = x0 + rnd.uniform(0, 8)
        while x < x1:
            lift = rnd.choice((0, 0, 0, 5, 9, 14))     # some climb the foot of the rock
            for _ in range(rnd.choice((1, 2, 2, 3))):
                k = 'j' if rnd.random() < 0.22 else 'o'
                r = rnd.uniform(11, 16) if k == 'j' else rnd.uniform(9, 16)
                g = f1(x) + 3 - lift
                band.append(poly_d(mound(x, g, r, k, sink=10 + lift)))
                if k == 'o':
                    lights.append(f'<circle cx="{x + r * .32:.1f}" cy="{g - r * .62:.1f}" r="{r * .4:.1f}"/>')
                x += r * rnd.uniform(1.2, 1.7)
            gap = rnd.uniform(12, 50)
            gaps.append((x, x + gap))
            x += gap + 8
    band_d = ''.join(band)
    out.append(f'<clipPath id="hfb"><path d="{band_d}"/></clipPath><path d="{band_d}" fill="{BRUSH}"/><g clip-path="url(#hfb)" fill="{BRUSH_HI}">{"".join(lights)}</g>')

    def prickly_pear(x, y, s):
        """Prickly pear: a few flat pads, the top ones with red fruit."""
        pads = [(0, -4.5, 4.4, 5.6, 0), (-4.2, -11, 3.6, 4.7, -24), (4, -11.5, 3.8, 4.9, 22), (0.4, -17.5, 3.1, 4.1, 6)]
        o = ''.join(f'<ellipse cx="{x + dx * s:.1f}" cy="{y + dy * s:.1f}" rx="{rx * s:.1f}" ry="{ry * s:.1f}" transform="rotate({a} {x + dx * s:.1f} {y + dy * s:.1f})" fill="{BRUSH_HI}"/>'
                    for dx, dy, rx, ry, a in pads)
        return o + ''.join(f'<circle cx="{x + dx * s:.1f}" cy="{y + dy * s:.1f}" r="{1.1 * s:.1f}" fill="#C2402F"/>' for dx, dy in [(-6, -15), (1.5, -21.6), (6.6, -15.6)])

    def yucca(x, y, s):
        """Twist-leaf yucca in bloom: a spiky rosette and a tall stalk of
        cream flowers."""
        leaves = ''.join(f'<path d="M{x:.1f} {y:.1f}L{x + math.sin(math.radians(a)) * L * s:.1f} {y - math.cos(math.radians(a)) * L * s:.1f}"/>'
                         for a, L in [(-72, 9), (-50, 12), (-28, 14), (-8, 15), (12, 14), (34, 12), (58, 10), (78, 8)])
        bloom = ''.join(f'<ellipse cx="{x + dx * s:.1f}" cy="{y + dy * s:.1f}" rx="{1.5 * s:.1f}" ry="{1.9 * s:.1f}" fill="{INK["paper"]}"/>'
                        for dx, dy in [(0, -38), (-2, -34.5), (2, -34), (-2.4, -30.5), (2.3, -30), (0, -27)])
        return (f'<g stroke="{BRUSH}" stroke-width="{1.5 * s:.1f}" stroke-linecap="round">{leaves}</g>'
                f'<path d="M{x:.1f} {y - 6 * s:.1f}V{y - 27 * s:.1f}" stroke="{BRUSH_HI}" stroke-width="{1.3 * s:.1f}"/>{bloom}')
    out.append(''.join(prickly_pear(x, f1(x) + 1.5, 1.0) for x in (66, 372, 1012, 1296)))
    out.append(''.join(yucca(x, f1(x) + 1, 0.9) for x in (236, 1186, 1404)))
    # bluebonnets and paintbrush in the open ground between the clumps, a
    # few standing up on the rock, and some in front
    fl = []
    for ga, gb in gaps:
        x = ga + rnd.uniform(-4, 6)
        while x < gb + 4:
            if -4 < x < 548 or 896 < x < W + 4:
                fl.append((f1(x) - rnd.choice((0, 0, 1, 2, 5, 9)), x, rnd.uniform(.56, .82)))
            x += rnd.uniform(8, 17)
    for x in range(0, W, 70):
        x += rnd.uniform(0, 50)
        if -4 < x < 540 or 900 < x < W + 4:
            fl.append((f1(x) + rnd.uniform(0, 2), x, rnd.uniform(.7, .9)))
    out.append(''.join(flower('hlf', 'pb' if rnd.random() < 0.3 else 'bb', x, y, sc) for y, x, sc in sorted(fl)))

    out.append(f'<path d="{poly_d([(-2, H + 2)] + crest_pts(f1, [], -2, W + 2, 4) + [(W + 2, H + 2)])}" fill="{INK["r1"]}"/>')
    out.append(meadow('hlf', f1, -4, W + 4, H, 7,
                      gap=13, paintbrush=0.05,
                      skip=lambda x, y: (560 < x < 880 and y < f1(x) + 14) or ((x < 150 or x > 1290) and y > H - 34)))
    # a few tall ones in the corners, close enough to touch
    out.append(''.join(flower('hlf', k, x, y, sc) for x, y, sc, k in [
        (16, 686, 3.0, 'bb'), (50, 690, 2.5, 'bb'), (84, 686, 2.6, 'pb'), (118, 691, 2.2, 'bb'),
        (1318, 691, 2.2, 'bb'), (1352, 686, 2.7, 'bb'), (1388, 690, 2.4, 'pb'), (1422, 686, 3.0, 'bb')]))

    # two red-tailed hawks riding the evening air, clear of the headline
    for x, y, k in [(930, 200, 1.0), (990, 232, 0.72)]:
        out.append(f'<path class="hawk" fill="{INK["r3"]}" transform="translate({x} {y}) scale({k})" '
                   'd="M0 0C-5 -1.5 -10 -4.5 -17 -9C-12 -3.5 -7 .5 -2 2.4L-1.4 5H1.4L2 2.4C7 .5 12 -3.5 17 -9C10 -4.5 5 -1.5 0 0Z"/>')
    # Ground line of the meadow, every `step` px, so the intro's running Chap
    # can keep its feet on the hill.
    run = [round(f1(x), 1) for x in range(0, W + 1, 5)]
    return {'viewBox': f'0 0 {W} {H}', 'markup': ''.join(out), 'run': run, 'step': 5}


def ground_strip(W=1440, H=150):
    """The foreground band for page footers: two near ridges, a live oak motte,
    an Aermotor windmill on the far ridge, and bluebonnets and paintbrush
    spaced along the front, so each reads as a plant."""
    out = [f'<defs>{defs_flora("glf")}</defs>']
    a = [(-20, 70), (160, 52), (340, 74), (520, 50), (700, 70), (880, 48), (1060, 72), (1240, 54), (1460, 66)]
    b = [(-20, 104), (200, 92), (420, 110), (640, 96), (860, 112), (1080, 94), (1300, 108), (1460, 98)]
    pa, fa = ridge(a, W, H + 2, INK['r4'], auto_trees(base_fn(a), 0, W, 3, 5.5, 14, 71))
    pb, fb = ridge(b, W, H + 2, INK['r1'], [(140, 22, 'o'), (178, 15, 'o'), (420, 12, 'j'), (980, 14, 'j'), (1010, 10, 'j'), (1330, 20, 'o')])
    out.append(pa)
    wx, wy = 1180, fa(1180)
    out.append(f'<g stroke="#46597F" stroke-width="1.4" fill="none"><path d="M{wx - 7} {wy}L{wx} {wy - 40}L{wx + 7} {wy}M{wx - 5} {wy - 14}H{wx + 5}M{wx - 3} {wy - 27}H{wx + 3}"/></g>'
               + ''.join(f'<path d="M{wx} {wy - 41}l{dx} {dy}" stroke="#46597F" stroke-width="1.8"/>' for dx, dy in [(9, -3), (7, 7), (-3, 9), (-9, 3), (-7, -7), (3, -9)])
               + f'<path d="M{wx} {wy - 41}h-13l-3 -3v6l3 -3" fill="#46597F"/>')
    out.append(pb)
    out.append(meadow('glf', fb, -4, W + 4, H, 13, size=(0.55, 1.05), gap=12, paintbrush=0.07))
    return {'viewBox': f'0 0 {W} {H}', 'markup': ''.join(out)}


def divider(W=1440, H=54, seed=4):
    a = [(x, 30 + (seed * 7 + i * 13) % 14) for i, x in enumerate(range(-40, 1500, 150))]
    b = [(x, 40 + (seed * 5 + i * 11) % 12) for i, x in enumerate(range(-90, 1500, 190))]
    pa, _ = ridge(a, W, H, '#B3BCCD', auto_trees(base_fn(a), 0, W, 2, 3.4, 12, seed))
    pb, _ = ridge(b, W, H, '#7C8BA8', auto_trees(base_fn(b), 0, W, 3, 5, 18, seed + 1))
    return {'viewBox': f'0 0 {W} {H}', 'markup': pa + pb}


def strip_svg(svg):
    """mini_landscape returns a full <svg>; keep only its inside."""
    inner = svg[svg.index('>') + 1:svg.rindex('</svg>')]
    return inner


def wide_land():
    """Match header: a taller mini landscape with the sun going down."""
    return {'viewBox': '0 0 900 200', 'markup': strip_svg(mini_landscape(900, 200, 14, sun_x=.8))}


def ticket_land(w=400, h=120):
    a = [(-20, 70), (90, 58), (200, 74), (300, 54), (420, 66)]
    b = [(-20, 92), (120, 80), (240, 96), (340, 84), (420, 90)]
    pa, _ = ridge(a, w, h, '#7C8BA8', auto_trees(base_fn(a), 0, w, 2.5, 4, 14, 3))
    pb, fb = ridge(b, w, h, '#102047', auto_trees(base_fn(b), 0, w, 4, 7, 26, 4, avoid=[(290, 330)]))
    tx, ty = 312, fb(312)
    tower = (f'<path d="M{tx} {ty}V{ty - 52}" stroke="#102047" stroke-width="3"/>'
             f'<rect x="{tx - 13}" y="{ty - 66}" width="26" height="14" fill="#102047"/>'
             + ''.join(f'<circle cx="{tx - 8 + i * 5.3:.1f}" cy="{ty - 62 + j * 6}" r="1.9" fill="#F0A81E"/>' for i in range(4) for j in range(2))
             + f'<path d="M{tx - 13} {ty - 52}L{tx - 70} {ty - 8}M{tx + 13} {ty - 52}L{tx + 64} {ty - 10}" stroke="#F0A81E" stroke-width="1" opacity=".55"/>')
    return {'viewBox': f'0 0 {w} {h}', 'markup': f'<rect width="{w}" height="{h}" fill="#F3DDA8"/>{pa}{tower}{pb}'}


def sunset(W=1440, H=900):
    """Onboarding's backdrop: Hill Country at sundown, filling the screen
    behind the card. A tall banded sky runs from dusk blue at the top down
    through cream and gold to orange at the horizon, the bands joined by
    halftone rows, with a few long flat clouds. A big sun is half set behind
    the farthest mesa on the right, ringed by a glow, and lays a gold path
    across Lake Austin. Five ridges step forward to a meadow of bluebonnets.
    The middle stays plain, since the card covers it; the sun sits right of a
    centred 672px card on laptop screens."""
    out = []
    # dusk blue to sunset orange; the cool bands are tall, the warm ones
    # narrow as they near the horizon, the way the colour packs in at sundown
    bands = [(0, '#3E5180'), (120, '#55688F'), (210, INK['r4']), (290, '#9AA6BE'), (352, INK['r5']),
             (402, '#DCD9CB'), (444, INK['sky1']), (500, INK['sky2']), (552, INK['sky3']),
             (600, '#EDB45E'), (642, '#E9A04A'), (676, '#E58F3E')]
    defs, rects = [], []
    for i, (y, fill) in enumerate(bands):
        rects.append(f'<rect y="{y}" width="{W}" height="{H - y}" fill="{fill}"/>')
        if i:
            d, r = halftone_rows(f'sst{i}', y, W, fill)
            defs.append(d)
            rects.append(r)
    out.append(f'<defs>{defs_flora("slf")}{"".join(defs)}</defs>')
    out.extend(rects)

    # long flat clouds, lit from below, kept to the sides
    def streak(x, y, w, h, fill):
        return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{h / 2}" fill="{fill}"/>'
    out.append(''.join([
        streak(40, 210, 300, 8, INK['r5']), streak(150, 226, 190, 6, INK['r5']),
        streak(1060, 196, 330, 9, INK['r5']), streak(1150, 214, 210, 6, INK['r5']),
        streak(-20, 304, 340, 9, INK['sky1']), streak(90, 322, 210, 7, INK['sky1']),
        streak(1030, 292, 380, 10, INK['sky1']), streak(1120, 312, 250, 7, INK['sky1']),
        streak(30, 418, 270, 8, INK['sky2']), streak(1170, 404, 260, 8, INK['sky2']),
        streak(60, 498, 230, 7, INK['sky3']), streak(1210, 488, 220, 7, INK['sky3']),
        streak(-10, 572, 250, 7, '#EDB45E'), streak(1250, 562, 210, 7, '#EDB45E'),
    ]))

    # the sun, half set, in a glow; long pale rays fan out across the sky
    # behind it, and stripes cross its lower half
    sx, sy, sr = 1150, 706, 100
    stripe = '#F1BD66'
    rays = []
    for i in range(13):
        a0 = math.radians(186 + i * 13.3)
        a1 = a0 + math.radians(5.2)
        L = 1900
        rays.append(f'M{sx} {sy}L{sx + L * math.cos(a0):.0f} {sy + L * math.sin(a0):.0f}L{sx + L * math.cos(a1):.0f} {sy + L * math.sin(a1):.0f}Z')
    # the rays fade out with distance, so the dusk blue overhead stays calm
    out.append(f'<defs><radialGradient id="ssray" gradientUnits="userSpaceOnUse" cx="{sx}" cy="{sy}" r="900">'
               f'<stop offset="0" stop-color="#FFF4DA" stop-opacity=".34"/><stop offset=".45" stop-color="#FFF4DA" stop-opacity=".12"/>'
               f'<stop offset="1" stop-color="#FFF4DA" stop-opacity="0"/></radialGradient></defs>'
               f'<path d="{"".join(rays)}" fill="url(#ssray)"/>')
    out.append(f'<circle cx="{sx}" cy="{sy}" r="{sr + 84}" fill="#F0B65F" opacity=".45"/>'
               f'<circle cx="{sx}" cy="{sy}" r="{sr + 40}" fill="{stripe}" opacity=".85"/>'
               f'<circle cx="{sx}" cy="{sy}" r="{sr}" fill="#F7D684"/>')
    out.append(''.join(f'<rect x="{sx - sr - 2}" y="{sy - dy}" width="{2 * sr + 4}" height="{h}" fill="{stripe}"/>'
                       for dy, h in ((40, 4), (26, 5), (13, 6))))

    # far mesas: the sun goes down behind the right-hand one
    r5 = [(0, 690), (180, 680), (380, 692), (560, 684), (760, 696), (940, 690), (1080, 704), (1240, 702), (1440, 694)]
    p5, _ = ridge(r5, W, H + 2, INK['r5'], auto_trees(base_fn(r5), 0, W, 2, 3, 30, 51, juniper=.6, avoid=[(1000, 1300)]))
    r4 = [(0, 726), (160, 712), (330, 724), (520, 714), (700, 730), (880, 720), (1060, 738), (1260, 728), (1440, 734)]
    p4, _ = ridge(r4, W, H + 2, INK['r4'], auto_trees(base_fn(r4), 0, W, 2.6, 4, 24, 52, juniper=.55))
    r3 = [(0, 758), (200, 746), (400, 760), (580, 750), (760, 764), (960, 758), (1160, 770), (1320, 762), (1440, 768)]
    p3, _ = ridge(r3, W, H + 2, INK['r3'], auto_trees(base_fn(r3), 0, W, 3.4, 5.4, 22, 53, juniper=.5))
    out.append(p5 + p4 + p3)

    # Lake Austin, with the sun's path laid across it in gold
    lake_top = 786
    hw, hwr = halftone_rows('ssw', lake_top + 2, 760, '#8EA2CA', rows=((4, 1.8), (11, 1.4), (18, 1.0), (25, .6)), pitch=7)
    out.append(f'<defs>{hw}</defs><path d="M680 {lake_top}H{W + 2}V{H + 2}H740Z" fill="{INK["lake"]}"/>'
               f'<g transform="translate(680 0)">{hwr}</g>')
    path = []
    for i, (dy, half, h) in enumerate([(4, 96, 3), (11, 80, 3), (18, 66, 3), (25, 54, 3), (32, 44, 3), (39, 36, 2.5), (46, 30, 2.5)]):
        off = 10 if i % 2 else -6
        path.append(f'<rect x="{sx - half + off}" y="{lake_top + dy}" width="{2 * half}" height="{h}" rx="{h / 2}" fill="#F3C978"/>')
    out.append(''.join(path))

    # the near hills: live oaks on the second ridge, then the meadow
    r2 = [(0, 752), (260, 744), (520, 760), (700, 778), (820, 812), (980, 836), (1200, 842), (1440, 834)]
    p2, _ = ridge(r2, W, H + 2, INK['r2'], [(90, 16, 'o'), (128, 11, 'o'), (300, 13, 'j'), (330, 9, 'j'), (560, 14, 'o'), (1360, 15, 'o'), (1396, 10, 'o')])
    r1 = [(-20, 866), (200, 852), (420, 868), (640, 856), (860, 870), (1080, 858), (1300, 868), (1460, 860)]
    p1, f1 = ridge(r1, W, H + 2, INK['r1'], [(60, 13, 'j'), (1250, 12, 'j'), (1280, 9, 'j')])
    out.append(p2 + p1)
    out.append(meadow('slf', f1, -4, W + 4, H, 17, size=(0.5, 0.95), gap=13, paintbrush=0.07))
    return {'viewBox': f'0 0 {W} {H}', 'markup': ''.join(out)}


def grain():
    return grain_defs('grainf')


def main():
    art = {
        'hero': hero(),
        'ground': ground_strip(),
        'divider': divider(),
        'wide': wide_land(),
        'ticket': ticket_land(),
        'sunset': sunset(),
    }
    js = ('// Generated by scripts/hills_art/build.py. Do not edit by hand.\n'
          '// Screenprint artwork from the Limestone (Pride of the Hills) redesign.\n'
          f'const ART = {json.dumps(art)};\nexport default ART;\n')
    with open(OUT, 'w') as fh:
        fh.write(js)
    print(OUT, len(js))


if __name__ == '__main__':
    main()
