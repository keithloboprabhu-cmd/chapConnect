// Walk an SVG path without touching the DOM. `samplePath` turns a path string
// into points with running lengths, so a marker can move along it at an even
// pace (the hero hiker, the matchmaking loader). Handles the absolute commands
// the art uses: M, L, C, S and Q.

const lerp = (a, b, t) => a + (b - a) * t;

function cubic(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
}

function quad(p0, p1, p2, t) {
  const u = 1 - t;
  return u * u * p0 + 2 * u * t * p1 + t * t * p2;
}

export function samplePath(d, steps = 24) {
  const tokens = String(d).match(/[MLCSQ]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || [];
  const pts = [];
  let i = 0;
  let cmd = 'M';
  let x = 0;
  let y = 0;
  let cx = 0; // last control point, for S
  let cy = 0;
  const num = () => Number(tokens[i++]);
  const push = (px, py) => pts.push({ x: px, y: py });

  while (i < tokens.length) {
    if (/[a-z]/i.test(tokens[i])) cmd = tokens[i++].toUpperCase();
    if (cmd === 'M' || cmd === 'L') {
      x = num(); y = num();
      cx = x; cy = y;
      push(x, y);
      if (cmd === 'M') cmd = 'L';
    } else if (cmd === 'C' || cmd === 'S') {
      let x1; let y1;
      if (cmd === 'C') { x1 = num(); y1 = num(); } else { x1 = 2 * x - cx; y1 = 2 * y - cy; }
      const x2 = num(); const y2 = num(); const ex = num(); const ey = num();
      for (let s = 1; s <= steps; s += 1) {
        const t = s / steps;
        push(cubic(x, x1, x2, ex, t), cubic(y, y1, y2, ey, t));
      }
      cx = x2; cy = y2; x = ex; y = ey;
    } else if (cmd === 'Q') {
      const x1 = num(); const y1 = num(); const ex = num(); const ey = num();
      for (let s = 1; s <= steps; s += 1) {
        const t = s / steps;
        push(quad(x, x1, ex, t), quad(y, y1, ey, t));
      }
      cx = x1; cy = y1; x = ex; y = ey;
    } else {
      i += 1; // unknown token: skip it rather than loop forever
    }
  }

  let len = 0;
  return pts.map((p, k) => {
    if (k > 0) len += Math.hypot(p.x - pts[k - 1].x, p.y - pts[k - 1].y);
    return { ...p, len };
  });
}

/** The point `t` (0 to 1) of the way along the sampled path, by distance. */
export function pointAt(samples, t) {
  if (!samples.length) return { x: 0, y: 0 };
  const total = samples[samples.length - 1].len;
  const target = Math.min(Math.max(t, 0), 1) * total;
  let lo = 0;
  let hi = samples.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].len < target) lo = mid; else hi = mid;
  }
  const a = samples[lo];
  const b = samples[hi];
  const span = b.len - a.len || 1;
  const k = (target - a.len) / span;
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) };
}

/** How far along the path (0 to 1) its closest point to [x, y] sits. */
export function fractionNearest(samples, [x, y]) {
  if (!samples.length) return 0;
  let best = 0;
  let bestD = Infinity;
  samples.forEach((p, k) => {
    const dd = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (dd < bestD) { bestD = dd; best = k; }
  });
  return samples[best].len / (samples[samples.length - 1].len || 1);
}

export const pathLength = (samples) => (samples.length ? samples[samples.length - 1].len : 0);
