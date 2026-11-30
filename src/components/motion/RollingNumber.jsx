import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { duration, ease } from '../../lib/motion';

// Each digit rolls on its own, like the stadium scoreboard: only the digits
// that changed move, the ones place first and the tens a beat after. A count
// going up rolls upward; going down, it rolls back.
const roll = {
  enter: ({ dir }) => ({ y: dir > 0 ? '70%' : '-70%', opacity: 0 }),
  center: ({ place }) => ({ y: 0, opacity: 1, transition: { duration: duration.base, ease: ease.out, delay: place * 0.05 } }),
  exit: ({ dir, place }) => ({ y: dir > 0 ? '-70%' : '70%', opacity: 0, transition: { duration: duration.fast, ease: ease.in, delay: place * 0.05 } }),
};

/**
 * A live count that rolls when it changes. Used where a number answers
 * something you just did (a filter count), so the change is noticed without
 * being a show. Pattern after Motion Primitives' Sliding Number
 * (https://21st.dev/@ibelick/components/sliding-number.md), split per digit.
 *
 * Each new digit takes its place in the layout at once (popLayout), so there's
 * no shift after the fact; only the outgoing copy floats while it fades.
 */
export default function RollingNumber({ value, className = '' }) {
  const reduce = useReducedMotion();
  const [prev, setPrev] = useState(value);
  const [dir, setDir] = useState(1);
  if (value !== prev) {
    setDir(Number(value) >= Number(prev) ? 1 : -1);
    setPrev(value);
  }

  if (reduce) return <span className={`tabular-nums ${className}`}>{value}</span>;
  const digits = String(value).split('');
  // Screen readers (and a live region around this) get the plain number once;
  // the rolling digits, with their brief outgoing copies, are hidden from them.
  return (
    <>
    <span aria-hidden="true" className={`inline-flex overflow-hidden align-bottom tabular-nums ${className}`}>
      {digits.map((ch, i) => {
        // Keyed by place value, so the ones digit stays the ones digit when
        // the count gains or loses a digit.
        const place = digits.length - 1 - i;
        return (
          <span key={place} className="relative inline-block">
            <AnimatePresence mode="popLayout" initial={false} custom={{ dir, place }}>
              <motion.span
                key={ch}
                custom={{ dir, place }}
                variants={roll}
                initial="enter"
                animate="center"
                exit="exit"
                className="inline-block"
              >
                {ch}
              </motion.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
    <span className="sr-only">{value}</span>
    </>
  );
}
