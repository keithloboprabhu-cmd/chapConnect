import { motion, useReducedMotion } from 'framer-motion';
import { ease } from '../../lib/motion';

/**
 * A check mark that draws itself, for "done" moments: a message sent, a
 * profile saved, a question sent. The ring settles in, then the tick strokes
 * on. Under reduced motion it renders finished.
 *
 * Colour comes from `currentColor`, so set it with a text colour class.
 */
export default function SuccessCheck({ size = 20, className = '', delay = 0 }) {
  const reduce = useReducedMotion();
  const draw = (d) => (reduce
    ? { initial: false }
    : { initial: { pathLength: 0, opacity: 0 }, animate: { pathLength: 1, opacity: 1 }, transition: { pathLength: { duration: 0.35, ease: ease.out, delay: d }, opacity: { duration: 0.01, delay: d } } });
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
      <motion.circle
        cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"
        {...(reduce ? { initial: false } : { initial: { scale: 0.6, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { duration: 0.25, ease: ease.out, delay } })}
        style={{ transformOrigin: '12px 12px' }}
      />
      <motion.path d="M7.5 12.5l3 3 6-6.5" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" {...draw(delay + 0.15)} />
    </svg>
  );
}
