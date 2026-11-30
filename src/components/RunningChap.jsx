import { useMemo } from 'react';
import ART from '../art/hillsArt';

// The intro's running Chap: a red roadrunner that sprints across the front
// ridge of the hero art, kicking up caliche dust. It renders inside the
// PosterArt <svg>, so it shares the art's coordinates and its feet follow the
// ridge's ground line (ART.hero.run). The run is fitted to the part of the art
// the viewport shows (the poster is drawn xMidYMax slice), so a phone sees the
// whole crossing too. SMIL keeps the motion, the leg cycle and the dust on one
// timeline that starts when the splash mounts.

const RED = '#C8102E';
const PAPER = '#F4EEE1';
const DUST = '#E6DAC0';

// Bird drawn facing right, about 236 x 132 units. Same shape as the Sprint mark.
const BODY =
  'M240 46 Q222 37 200 34 C197 24 190 20 182 20 Q164 4 143 4 Q160 14 170 22 ' +
  'Q154 15 137 20 Q154 28 165 34 C158 44 150 50 140 52 C130 54 120 54 112 54 ' +
  'L18 29 L31 42 L13 53 L110 76 C118 92 136 98 152 96 C166 94 176 84 180 70 ' +
  'C184 58 192 52 202 48 Q222 47 240 46 Z';
const BIRD_LEN = 236;

// Run cycle in order: stance, push-off, flight. dy is the body bob.
const FRAMES = [
  {
    legs: 'M150 94 L141 114 L153 130 M153 130 L165 133 M153 130 L142 134 M142 94 L131 110 L114 103 M114 103 L104 100 M114 103 L108 110',
    dy: 0,
  },
  {
    legs: 'M146 94 L138 113 L121 128 M121 128 L109 125 M121 128 L127 135 M155 92 L172 101 L168 116 M168 116 L179 118 M168 116 L162 123',
    dy: -1,
  },
  {
    legs: 'M156 92 L172 108 L197 112 M197 112 L208 105 M197 112 L190 121 M144 93 L130 112 L106 123 M106 123 L94 119 M106 123 L110 133',
    dy: -4,
  },
];

// The point under the bird that sits on the ground line.
const FOOT_X = 150;
const FOOT_Y = 135;

const BEGIN = 0.2; // seconds after the splash mounts
const STEP = 0.17; // one pass through the three frames

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function groundY(x) {
  const { run, step } = ART.hero;
  const i = clamp(x / step, 0, run.length - 1.001);
  const i0 = Math.floor(i);
  return run[i0] + (run[i0 + 1] - run[i0]) * (i - i0);
}

function fitRun() {
  const [, , W, H] = ART.hero.viewBox.split(' ').map(Number);
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const scale = Math.max(vw / W, vh / H); // screen px per art unit
  const visW = Math.min(W, vw / scale);
  const x0 = (W - visW) / 2;
  const lenPx = clamp(vw * 0.09, 72, 120);
  const k = lenPx / scale / BIRD_LEN; // art units per bird unit
  const unit = BIRD_LEN / lenPx; // bird units per screen px
  return { x0, visW, k, unit, vw };
}

function Bird({ k, unit, x, frame = 0, animate = false }) {
  const outline = 5.5 * unit;
  const leg = Math.max(9, 3.2 * unit);
  const shown = animate ? FRAMES : [FRAMES[frame]];
  return (
    <g transform={`${x ? `translate(${x} ${groundY(x)}) ` : ''}scale(${k}) translate(${-FOOT_X} ${-FOOT_Y})`}>
      {shown.map((f, i) => (
        <g key={i} transform={`translate(0 ${f.dy})`} visibility={animate && i > 0 ? 'hidden' : undefined}>
          {animate && (
            <animate
              attributeName="visibility"
              values={FRAMES.map((_, j) => (j === i ? 'visible' : 'hidden')).join(';')}
              calcMode="discrete"
              dur={`${STEP}s`}
              repeatCount="indefinite"
            />
          )}
          <path d={BODY} fill={PAPER} stroke={PAPER} strokeWidth={outline} strokeLinejoin="round" />
          <path d={f.legs} fill="none" stroke={PAPER} strokeWidth={leg + outline} strokeLinecap="round" strokeLinejoin="round" />
          <path d={BODY} fill={RED} />
          <path d={f.legs} fill="none" stroke={RED} strokeWidth={leg} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="189" cy="32" r="4.6" fill={PAPER} />
        </g>
      ))}
    </g>
  );
}

export default function RunningChap() {
  const plan = useMemo(() => {
    const fit = fitRun();
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return { ...fit, reduce };

    const { x0, visW, k, vw } = fit;
    // Enter with the beak just off the left edge, leave once the tail clears the right.
    const start = x0 - 95 * k;
    const end = x0 + visW + 150 * k;
    const pts = [];
    for (let x = start; x < end; x += 4) pts.push([x, groundY(x)]);
    pts.push([end, groundY(end)]);
    const path = 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');

    const run = clamp(0.5 + vw / 1100, 1.1, 1.8); // seconds on screen
    const total = BEGIN + run;

    // A dust puff at each footfall, left where it was kicked up.
    const puffs = [];
    for (let t = BEGIN + STEP * 0.5; t < total; t += STEP) {
      const x = start + ((t - BEGIN) / run) * (end - start) - 18 * k;
      if (x < x0 - 20 || x > x0 + visW + 20) continue;
      puffs.push({ x, y: groundY(x) - 4 * k, t });
    }
    return { ...fit, path, total, keyAt: BEGIN / total, puffs };
  }, []);

  if (plan.reduce) {
    return <Bird k={plan.k} unit={plan.unit} x={plan.x0 + plan.visW * 0.36} />;
  }

  const { k, unit, path, total, keyAt, puffs } = plan;
  return (
    <g aria-hidden="true">
      {puffs.map(({ x, y, t }, i) => (
        <g key={i} fill={DUST} opacity="0">
          <animate attributeName="opacity" values="0.9;0" begin={`${t.toFixed(3)}s`} dur="0.8s" fill="freeze" />
          <animateTransform
            attributeName="transform"
            type="translate"
            values={`0 0;${(-34 * k).toFixed(1)} ${(-22 * k).toFixed(1)}`}
            begin={`${t.toFixed(3)}s`}
            dur="0.8s"
            fill="freeze"
          />
          <circle cx={x} cy={y} r={30 * k} />
          <circle cx={x - 32 * k} cy={y + 8 * k} r={21 * k} />
          <circle cx={x + 24 * k} cy={y + 6 * k} r={16 * k} />
        </g>
      ))}
      <g>
        <animateMotion
          path={path}
          dur={`${total}s`}
          keyPoints="0;0;1"
          keyTimes={`0;${keyAt.toFixed(3)};1`}
          calcMode="linear"
          rotate="auto"
          fill="freeze"
        />
        <Bird k={k} unit={unit} animate />
      </g>
    </g>
  );
}
