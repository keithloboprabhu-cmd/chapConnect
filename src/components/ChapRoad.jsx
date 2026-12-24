import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { BODY, FRAMES } from '../art/chapBird';

// Onboarding progress as a road: a small Chap runs along it to where you are,
// legs going while it moves, toward a red pennant at the finish. No step
// numbers. Screen readers still get "Step n of total".
//
// Each onboarding step mounts its own card, so the Chap's last spot is kept
// here, outside React, and the next card's Chap runs on from it.
let lastFrac = 0;

const VB = '-12 -12 266 162';
const PAPER = '#F4EEE1';
const RED = 'var(--color-westlake-red)';

export default function ChapRoad({ current, total, className = '' }) {
  const reduce = useReducedMotion();
  const frac = total > 1 ? Math.min(1, Math.max(0, (current - 1) / (total - 1))) : 0;
  const from = lastFrac;
  const [running, setRunning] = useState(!reduce && from !== frac);

  return (
    <div
      className={`relative h-9 ${className}`}
      role="progressbar"
      aria-label="Onboarding progress"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={current}
      aria-valuetext={`Step ${current} of ${total}`}
    >
      {/* the road, with the stretch already run filled in */}
      <span aria-hidden="true" className="absolute inset-x-0 bottom-[3px] h-[6px] overflow-hidden bg-rule-strong">
        <motion.span
          className="absolute inset-0 origin-left bg-ink"
          initial={reduce ? false : { scaleX: from }}
          animate={{ scaleX: frac }}
          transition={{ duration: 0.9, ease: [0.45, 0, 0.2, 1] }}
        />
        <span className="absolute inset-x-1 top-1/2 -translate-y-1/2 border-t border-dashed border-[#F4EEE1]/80" />
      </span>

      {/* the finish: a red pennant on a post */}
      <svg aria-hidden="true" viewBox="0 0 16 30" className="absolute bottom-[3px] right-0 h-[30px] w-4">
        <rect x="1" y="2" width="2" height="28" fill="currentColor" className="text-ink" />
        <path d="M3 3 L15 7.5 L3 12 Z" fill={RED} />
      </svg>

      {/* the Chap; its box stops short of the pennant */}
      <span aria-hidden="true" className="absolute inset-y-0 left-0 right-7">
        <motion.span
          className={`chap-step absolute bottom-[6px] block h-6 w-10 ${running ? 'is-running' : ''}`}
          style={{ marginLeft: -6 }}
          initial={reduce ? false : { left: `${from * 100}%` }}
          animate={{ left: `${frac * 100}%` }}
          transition={{ duration: 0.9, ease: [0.45, 0, 0.2, 1] }}
          onAnimationComplete={() => {
            lastFrac = frac;
            setRunning(false);
          }}
        >
          <svg viewBox={VB} className="h-full w-full overflow-visible">
            {FRAMES.map((f, i) => (
              <g key={i} className={`f f${i}`} transform={`translate(0 ${f.dy})`}>
                <path d={BODY} fill={PAPER} stroke={PAPER} strokeWidth="22" strokeLinejoin="round" />
                <path d={f.legs} fill="none" stroke={PAPER} strokeWidth="36" strokeLinecap="round" strokeLinejoin="round" />
                <path d={BODY} fill={RED} />
                <path d={f.legs} fill="none" stroke={RED} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="189" cy="32" r="6" fill={PAPER} />
              </g>
            ))}
          </svg>
        </motion.span>
      </span>
    </div>
  );
}
