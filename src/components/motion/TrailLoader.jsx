import { useEffect, useMemo } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { ease } from '../../lib/motion';
import { pointAt, samplePath } from '../../lib/trailPath';

// A short climb with one blaze per step. The walker moves to the next blaze
// as each step begins, the trail behind it turns red, and while it waits it
// breathes, so a slow answer never looks frozen.
const TRAIL = 'M12 38 C40 38 52 29 80 29 S124 18 150 18 S196 10 228 10';
const HILL = 'M0 48 V38 H12 C40 38 52 29 80 29 S124 18 150 18 S196 10 228 10 H240 V48 Z';

/**
 * Progress for a wait made of known steps (matchmaking). `step` is the
 * current step, from 0 to `total - 1`. Decorative: pair it with a status line
 * that says the same thing in words.
 */
export default function TrailLoader({ step = 0, total = 4, className = '' }) {
  const reduce = useReducedMotion();
  const samples = useMemo(() => samplePath(TRAIL), []);
  const stops = useMemo(
    () => Array.from({ length: total }, (_, i) => pointAt(samples, total > 1 ? i / (total - 1) : 1)),
    [samples, total],
  );
  const target = total > 1 ? Math.min(Math.max(step, 0), total - 1) / (total - 1) : 1;

  const p = useMotionValue(reduce ? target : 0);
  const x = useTransform(p, (v) => pointAt(samples, v).x);
  const y = useTransform(p, (v) => pointAt(samples, v).y);

  useEffect(() => {
    if (reduce) {
      p.set(target);
      return undefined;
    }
    const controls = animate(p, target, { duration: 0.7, ease: ease.inOut });
    return () => controls.stop();
  }, [target, reduce, p]);

  return (
    <svg viewBox="0 0 240 48" className={`block w-full max-w-[240px] ${className}`} aria-hidden="true" focusable="false">
      <path d={HILL} style={{ fill: 'var(--surface-sunken)' }} />
      <path d={TRAIL} fill="none" strokeWidth="2" strokeLinecap="round" strokeDasharray="5 4" style={{ stroke: 'var(--rule-strong)' }} />
      <motion.path d={TRAIL} fill="none" stroke="#C8102E" strokeWidth="2.6" strokeLinecap="round" style={{ pathLength: p }} />
      {stops.map((pt, i) => {
        const lit = i <= step;
        return (
          <g key={i}>
            <rect x={pt.x - 4} y={pt.y - 13} width="8" height="12" rx="1.5" strokeWidth="1.5" style={{ fill: 'var(--surface)', stroke: 'var(--rule-strong)' }} />
            <motion.rect
              x={pt.x - 4}
              y={pt.y - 13}
              width="8"
              height="12"
              rx="1.5"
              fill="#C8102E"
              initial={false}
              animate={lit ? { scale: 1, opacity: 1 } : { scale: 0.4, opacity: 0 }}
              transition={{ duration: 0.3, ease: ease.out, delay: lit && i > 0 ? 0.45 : 0 }}
            />
          </g>
        );
      })}
      <motion.g style={{ x, y }}>
        <motion.circle
          r="5"
          strokeWidth="2"
          style={{ fill: 'var(--ink)', stroke: 'var(--surface)' }}
          animate={reduce ? undefined : { y: [0, -2.5, 0] }}
          transition={reduce ? undefined : { duration: 1.2, ease: 'easeInOut', repeat: Infinity }}
        />
      </motion.g>
    </svg>
  );
}
