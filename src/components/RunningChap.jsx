import { useLayoutEffect, useRef, useState } from 'react';
import ART from '../art/hillsArt';
import { BODY, BIRD_LEN, FRAMES } from '../art/chapBird';

// The intro's running Chap: a red roadrunner that sprints in along the front
// ridge of the hero art, skids to a stop under the wordmark, bobs once, then
// dashes off to the right, kicking up caliche dust.
//
// It is drawn in its own small layer over the poster, not inside the poster
// <svg>, and moved only with transform and opacity through the Web Animations
// API. Those run on the compositor, so the run stays smooth while the app
// boots underneath and the 180 KB poster is never repainted per frame. The
// ground line comes from the art (ART.hero.run) and is mapped to screen pixels
// the way PosterArt draws it (xMidYMax slice), so the feet stay on the ridge at
// any viewport size.

const RED = '#C8102E';
const PAPER = '#F4EEE1';
const DUST = '#E6DAC0';

// The point under the bird that sits on the ground line, and the drawing's box.
const FOOT_X = 150;
const FOOT_Y = 135;
const VB = { x: -12, y: -12, w: 266, h: 162 };

// Timeline, in seconds from the splash mounting. The wordmark lands by 0.55s;
// the Chap comes in after it so the eye is free to follow it.
const RUN = {
  enter: 0.5, // feet start crossing the left edge
  cruise: 0.62, // seconds at full speed
  brake: 0.34, // seconds braking to a stop
  hold: 0.5, // standing under the wordmark
  dash: 0.46, // accelerating off the right edge
};
const STOP_AT = RUN.enter + RUN.cruise + RUN.brake;
const GO_AT = STOP_AT + RUN.hold;
const RUN_END = GO_AT + RUN.dash;
// The whole splash: hold until the Chap has gone, then fade from 82%.
const SPLASH_MS = 3000;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function groundY(x) {
  const { run, step } = ART.hero;
  const i = clamp(x / step, 0, run.length - 1.001);
  const i0 = Math.floor(i);
  return run[i0] + (run[i0 + 1] - run[i0]) * (i - i0);
}

// Art units <-> screen px for a box the poster fills with xMidYMax slice.
function mapper(width, height) {
  const [, , W, H] = ART.hero.viewBox.split(' ').map(Number);
  const s = Math.max(width / W, height / H);
  const x0 = (W - width / s) / 2;
  return {
    toArtX: (px) => x0 + px / s,
    groundPx: (px) => height - (H - groundY(x0 + px / s)) * s,
  };
}

function plan(width, height) {
  const m = mapper(width, height);
  const L = clamp(width * 0.13, 104, 176); // bird length on screen, px
  const k = L / BIRD_LEN; // px per bird unit
  // Feet a little below the ridge line, in the grass rather than skating on its
  // edge, which over the lake would read as running on water.
  const ground = (x) => m.groundPx(x) + 0.06 * L;
  const box = { w: VB.w * k, h: VB.h * k, ox: (FOOT_X - VB.x) * k, oy: (FOOT_Y - VB.y) * k };

  // Feet positions: beak just off the left edge, stop under the wordmark,
  // leave once the tail clears the right edge.
  const xStart = -(240 - FOOT_X) * k - 8;
  const xStop = width * 0.5 + 0.12 * L;
  const xEnd = width + (FOOT_X - 13) * k + 12;
  const v = (xStop - xStart) / (RUN.cruise + RUN.brake / 2);

  // x and lean (deg, + leans the beak down) at time t.
  const at = (t) => {
    if (t <= RUN.enter) return { x: xStart, lean: 5, moving: true };
    if (t <= RUN.enter + RUN.cruise) return { x: xStart + v * (t - RUN.enter), lean: 5, moving: true };
    if (t <= STOP_AT) {
      const u = t - RUN.enter - RUN.cruise;
      const p = u / RUN.brake;
      // braking leans back, beak up, then settles as it stops
      return { x: xStart + v * RUN.cruise + v * u - (v / (2 * RUN.brake)) * u * u, lean: 5 - 15 * Math.sin(Math.PI * Math.min(1, p * 1.1)), moving: true };
    }
    if (t <= GO_AT) {
      const p = (t - STOP_AT) / RUN.hold;
      // one quick bob forward while it stands, like checking who's watching
      return { x: xStop, lean: p > 0.25 && p < 0.75 ? 6 * Math.sin(Math.PI * (p - 0.25) * 2) : 0, moving: false };
    }
    const p = Math.min(1, (t - GO_AT) / RUN.dash);
    return { x: xStop + (xEnd - xStop) * p * p * (1.6 - 0.6 * p), lean: 4 + 8 * Math.sin(Math.PI * Math.min(1, p * 1.6) / 2), moving: true };
  };

  // Ridge slope under the bird, measured across its whole length so a bump in
  // the line never snaps the angle, and kept gentle.
  const slope = (x) => {
    const a = ground(x - 0.45 * L);
    const b = ground(x + 0.45 * L);
    return clamp((Math.atan2(b - a, 0.9 * L) * 180) / Math.PI, -9, 9);
  };

  const dt = 1 / 60;
  const pose = [];
  const switches = []; // [t, frame]
  const puffs = [];
  const stride = 0.95 * L; // ground covered per full leg cycle
  let frame = 0;
  for (let t = 0; t <= RUN_END + 1e-6; t += dt) {
    const { x, lean, moving } = at(t);
    pose.push({ t, x, y: ground(x), r: slope(x) + lean });
    const next = moving ? Math.floor(((x - xStart) / stride) * 3) % 3 : 0;
    if (next !== frame || switches.length === 0) {
      switches.push([t, next]);
      if (next === 0 && moving && x > -20 && x < width + 20 && t > RUN.enter) puffs.push({ t, x, y: ground(x), big: false });
      frame = next;
    }
  }
  // a skid burst where it stops and a kick where it leaves
  for (const [t, dx, big] of [[STOP_AT - 0.12, -0.2, true], [STOP_AT - 0.04, 0.1, true], [GO_AT + 0.04, -0.15, true]]) {
    const x = at(t).x + dx * L;
    puffs.push({ t, x, y: ground(x), big });
  }
  return { L, k, box, pose, switches, puffs, xStop, yStop: ground(xStop), slopeStop: slope(xStop) };
}

function BirdSvg({ f, k }) {
  const outline = 4.5 / k; // about 4.5 screen px of paper halo
  const leg = Math.max(9, 3.2 / k);
  return (
    <svg viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} className="absolute inset-0 h-full w-full overflow-visible">
      <g transform={`translate(0 ${f.dy})`}>
        <path d={BODY} fill={PAPER} stroke={PAPER} strokeWidth={outline} strokeLinejoin="round" />
        <path d={f.legs} fill="none" stroke={PAPER} strokeWidth={leg + outline} strokeLinecap="round" strokeLinejoin="round" />
        <path d={BODY} fill={RED} />
        <path d={f.legs} fill="none" stroke={RED} strokeWidth={leg} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="189" cy="32" r="4.6" fill={PAPER} />
      </g>
    </svg>
  );
}

export default function RunningChap({ onDone }) {
  const root = useRef(null);
  const bird = useRef(null);
  const frames = useRef([]);
  const [p, setP] = useState(null);
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Measure the splash once, before paint, so the first frame is already right.
  useLayoutEffect(() => {
    const r = root.current.getBoundingClientRect();
    setP(plan(r.width || window.innerWidth, r.height || window.innerHeight));
  }, []);

  useLayoutEffect(() => {
    if (!p) return undefined;
    const anims = [];
    // The splash's own fade is on the same clock as the run, created in the
    // same frame, so a slow boot can delay the whole intro but never cut the
    // Chap off mid-run.
    const stage = root.current.parentElement;
    const fade = stage.animate(
      [{ opacity: 1 }, { opacity: 1, offset: 0.82, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }, { opacity: 0 }],
      { duration: reduce ? 1800 : SPLASH_MS, fill: 'forwards' },
    );
    anims.push(fade);
    fade.finished.then(() => onDone?.(), () => {});
    if (reduce || !bird.current) return () => anims.forEach((a) => a.cancel());

    const T = RUN_END * 1000;
    const { box } = p;
    const opts = { duration: T, fill: 'forwards', easing: 'linear' };

    anims.push(
      bird.current.animate(
        p.pose.map(({ t, x, y, r }) => ({
          offset: Math.min(1, t / RUN_END),
          transform: `translate3d(${(x - box.ox).toFixed(2)}px, ${(y - box.oy).toFixed(2)}px, 0) rotate(${r.toFixed(2)}deg)`,
        })),
        opts,
      ),
    );

    // Leg frames: three stacked layers, one visible at a time, switched in step
    // with the ground covered so the feet never slide.
    frames.current.forEach((el, i) => {
      if (!el) return;
      const kf = p.switches.map(([t, f]) => ({ offset: Math.min(1, t / RUN_END), opacity: f === i ? 1 : 0, easing: 'steps(1, end)' }));
      kf.push({ offset: 1, opacity: i === 0 ? 1 : 0 });
      anims.push(el.animate(kf, opts));
    });

    root.current.querySelectorAll('[data-puff]').forEach((el, i) => {
      const { t, big } = p.puffs[i];
      const s = big ? 1.5 : 1;
      anims.push(
        el.animate(
          [
            { opacity: 0, transform: `translate3d(0,0,0) scale(${0.5 * s})` },
            { opacity: 0.95, transform: `translate3d(0,0,0) scale(${0.55 * s})`, offset: 0.06 },
            { opacity: 0, transform: `translate3d(${(-0.22 * p.L).toFixed(1)}px, ${(-0.16 * p.L * s).toFixed(1)}px, 0) scale(${1.25 * s})` },
          ],
          { duration: big ? 760 : 620, delay: t * 1000, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'both' },
        ),
      );
    });
    return () => anims.forEach((a) => a.cancel());
    // onDone is read once; the splash only ever passes one callback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p, reduce]);

  const box = p?.box;
  const still = p && reduce
    ? { transform: `translate3d(${p.xStop - box.ox}px, ${p.yStop - box.oy}px, 0) rotate(${p.slopeStop}deg)` }
    : { transform: 'translate3d(-9999px, 0, 0)' };

  return (
    <div ref={root} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {p && !reduce &&
        p.puffs.map(({ x, y }, i) => (
          <span
            key={i}
            data-puff=""
            className="absolute rounded-full"
            style={{
              left: x - 0.16 * p.L,
              top: y - 0.2 * p.L,
              width: 0.32 * p.L,
              height: 0.22 * p.L,
              background: DUST,
              opacity: 0,
              willChange: 'transform, opacity',
              boxShadow: `${-0.14 * p.L}px ${0.05 * p.L}px 0 ${-0.03 * p.L}px ${DUST}, ${0.12 * p.L}px ${0.04 * p.L}px 0 ${-0.05 * p.L}px ${DUST}`,
            }}
          />
        ))}
      {p && (
        <div
          ref={bird}
          className="absolute left-0 top-0"
          style={{
            width: box.w,
            height: box.h,
            transformOrigin: `${box.ox}px ${box.oy}px`,
            willChange: 'transform',
            ...still,
          }}
        >
          {FRAMES.map((f, i) => (
            <div
              key={i}
              ref={(el) => { frames.current[i] = el; }}
              className="absolute inset-0"
              style={{ opacity: i === 0 ? 1 : 0, willChange: reduce ? undefined : 'opacity' }}
            >
              <BirdSvg f={f} k={p.k} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
