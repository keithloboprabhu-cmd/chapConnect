import { motion, useReducedMotion } from 'framer-motion';
import { ease } from '../../lib/motion';

// Red diamonds mark where two trails cross, so a new connection (joining a
// group, a sent message, a match) gets a small burst of them: red, gold and
// the surrounding text colour, so some always read on light, dark or navy.
const COUNT = 10;
const COLORS = ['#C8102E', '#F0A81E', 'currentColor'];
const PARTICLES = Array.from({ length: COUNT }, (_, i) => {
  // Even spacing with a fixed wobble, so every burst looks the same and the
  // render stays pure (no Math.random).
  const angle = (i / COUNT) * Math.PI * 2 + (i % 2 ? 0.24 : -0.14);
  return {
    dx: Math.cos(angle),
    dy: Math.sin(angle),
    reach: 0.78 + ((i * 7) % 5) * 0.06,
    size: 6 + (i % 3) * 1.5,
    color: COLORS[i % 3],
    spin: i % 2 ? 90 : -90,
  };
});

/**
 * A one-shot burst of diamonds from the centre of its positioned parent.
 * Mount it with a new `key` each time it should fire:
 *
 *   {burst > 0 && <DiamondBurst key={burst} rx={80} ry={30} />}
 *
 * `rx` and `ry` set how far it spreads sideways and up and down, so a wide
 * button can throw them clear of its own edges. Purely decorative: hidden
 * from screen readers, never catches a click, and absent under reduced motion.
 */
export default function DiamondBurst({ rx = 34, ry = 34, delay = 0, className = '' }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <span aria-hidden="true" className={`pointer-events-none absolute left-1/2 top-1/2 z-10 h-0 w-0 ${className}`}>
      {PARTICLES.map((p, i) => (
        <motion.svg
          key={i}
          viewBox="0 0 12 12"
          width={p.size}
          height={p.size}
          className="absolute overflow-visible"
          style={{ left: -p.size / 2, top: -p.size / 2 }}
          initial={{ x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }}
          animate={{ x: p.dx * rx * p.reach, y: p.dy * ry * p.reach, scale: [0, 1.15, 0.5], opacity: [1, 1, 0], rotate: p.spin }}
          transition={{
            default: { duration: 0.6, ease: ease.out, delay },
            scale: { duration: 0.6, times: [0, 0.35, 1], delay },
            opacity: { duration: 0.6, times: [0, 0.6, 1], delay },
          }}
        >
          <path d="M6 0L12 6L6 12L0 6Z" fill={p.color} />
        </motion.svg>
      ))}
    </span>
  );
}
