import ART from '../../art/hillsArt';

// The geometry behind Home's bridge: where the poster is cropped, where people
// stand, and the Pennybacker drawn on its own so it can grow. Positions are in
// the art's units (the poster is 1440 wide) unless a name says CSS.

/* The poster's own bridge comes out so ours can stand in its place. It's found
   by its first and last strokes; if the generated art ever changes and they
   aren't there, the poster stays whole and Home simply doesn't draw one. */
const FIRST = '<path d="M594 598 Q720.0 390 846 598"';
const LAST = '<path d="M494 544H946" stroke="#F4EEE1" stroke-width="1.2" opacity=".85"/>';
function split() {
  const art = ART.hero.markup;
  const from = art.indexOf(FIRST);
  const to = from < 0 ? -1 : art.indexOf(LAST, from);
  return to < 0 ? { before: art, after: '', whole: true } : { before: art.slice(0, from), after: art.slice(to + LAST.length), whole: false };
}

// The same bridge, same numbers and rust, in halves so it can grow from both
// bluffs and meet in the middle.
function drawn() {
  const archY = (x) => { const t = (x - 591) / 258; return (602 - 408 * t * (1 - t)).toFixed(1); };
  const line = (d, c, w, cls) => `<path class="${cls}" pathLength="1" d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  const both = (l, r, c, w, cls = 'grow') => line(l, c, w, cls) + line(r, c, w, cls);
  const L = 'M591 602Q655.5 500 720 500h.5';
  const R = 'M849 602Q784.5 500 720 500h-.5';
  const deck = (y, c, w) => both(`M494 ${y}H720.5`, `M946 ${y}H719.5`, c, w);
  let hang = '';
  for (let x = 640; x <= 800; x += 10) hang += `<path d="M${x} ${archY(x)}V548" stroke="#4E2615" opacity=".85"/>`;
  for (const x of [600, 610, 620, 820, 830, 840]) hang += `<path d="M${x} 548V${archY(x)}" stroke="#4E2615" stroke-width="2.4"/>`;
  return both('M594 598Q657 494 720 494h.5', 'M846 598Q783 494 720 494h-.5', '#4E2615', 4.5)
    + `<g class="hang">${hang}</g>${both(L, R, '#8A4527', 7)}<g transform="translate(0 -2.4)">${both(L, R, '#C2703F', 1.5)}</g>`
    + deck(550.5, '#4E2615', 8) + deck(548, '#8A4527', 3.2) + deck(544, '#F4EEE1', 1.2)
    // The red line the roadrunner leaves behind it, from your side to theirs.
    + `<g class="paint">${line('M494 543.5H946', '#F4EEE1', 6, 'run')}${line('M494 543.5H946', '#C8102E', 3.2, 'run')}</g>`;
}

let cached;
/** The poster with our bridge in it, as SVG markup (ids not yet scoped). */
export function posterMarkup() {
  if (!cached) {
    const { before, after, whole } = split();
    cached = whole ? before : `${before}<g class="mine">${drawn()}</g>${after}`;
  }
  return cached;
}

export const YOU = 392;
export const THEM = 1030;
export const BENCH = 501; // where people stand
export const DECK = 546; // where signs stand
export const LEFT = 580;
export const RIGHT = 860;

/**
 * The part of the poster to show in a W × H box (CSS pixels). Desktop keeps the
 * whole skyline and sun while there's height for them; a phone keeps both
 * benches. The bottom edge is the meadow, and rises only as far as the
 * bridge's feet on a short window.
 */
export function crop(W, H) {
  const rim = W < 640 ? 10 : H < 260 ? 14 : 18;
  const s = W < 640 ? W / 760 : Math.max(Math.min(W / (W < 1000 ? 760 : 1240), H / 330), W / 1440);
  const w = W / s;
  const h = H / s;
  return { s, rim, w, h, x: Math.min(1440 - w, Math.max(0, 711 - w / 2)), y: Math.min(644, Math.max(602 + (rim + 4) / s, 322 + h)) - h };
}

/**
 * How tall a sign's post is, in CSS pixels. Signs beside the arch sit low if
 * they clear it, and go above its crown if they don't.
 */
export function postHeight(W, s, kind, widest) {
  if (kind === 'arch') return 51 * s + (W < 640 ? 7 : 24);
  if (kind === 'only') return 51 * s + (W < 640 ? 7 : 12);
  const y = DECK - 22 / s;
  const archX = 591 + 258 * (0.5 - Math.sqrt(Math.max(0, 0.25 - (602 - y) / 408))) - 6;
  return widest / 2 <= (archX - LEFT) * s - 5 && W >= 640 ? 22 : 52 * s + 6;
}

/**
 * Where the scene meets the page: the page itself is the top of a limestone
 * ledge, stepping up toward both bluffs, with the meadow's own flowers rooted
 * in it. It sits inside the scene, so it takes no room from the words. CSS
 * pixels. `ids` is the prefix the poster's ids were given.
 */
export function ledge(W, rim, ids) {
  const small = W < 640;
  const f = (v) => v.toFixed(1);
  const tops = [];
  let n = 11;
  let x = -20;
  let cap = '';
  const r = (a, b) => a + (b - a) * ((n = (n * 16807) % 2147483647) / 2147483647);
  while (x < W) {
    const w = small ? r(34, 78) : r(60, 170);
    const g = Math.min(1, Math.abs((x + w / 2) / W - 0.5) * 2);
    const y = rim * (0.72 - 0.6 * g + r(-0.1, 0.1)); // low over the lake
    cap += `${cap ? `V${f(y)}` : `M${x} ${f(y)}`}H${f(x + w)}`;
    tops.push([x + w, y]);
    x += w;
  }
  const spots = small ? [] : [['bb', 26, 2.5], ['bb', 56, 1.9], ['pb', 88, 2], ['bb', 118, 2.3], ['bb', W - 146, 1.9], ['bb', W - 110, 2.4], ['pb', W - 74, 2.1], ['bb', W - 34, 2.6]];
  const bloom = ([k, at, s]) => `<use href="#${ids}hlf-${k}" width="12" height="24" transform="translate(${at} ${f(tops.find((t) => t[0] >= at)[1] + 1)}) scale(${s}) translate(-6 -24)"/>`;
  return `<g class="bloom">${spots.map(bloom).join('')}</g><path d="${cap}V${rim + 2}H-20Z" fill="var(--canvas)"/>`
    + `<path d="${cap}" fill="none" stroke="${small ? '#3E5638' : '#4E6650'}" stroke-width="${small ? 2.5 : 3.5}"/>`;
}
