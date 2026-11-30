import { motion, useReducedMotion } from 'framer-motion';
import { transition } from '../../lib/motion';

/**
 * Swaps a button's label between states (Save → Saving… → Saved) without the
 * button changing width. Every state sits in the same grid cell, so the widest
 * one sets the size and nothing beside the button moves. The current state
 * fades in; the others fade out, then hide so screen readers skip them.
 *
 * Under reduced motion only the fade remains.
 *
 * <SwapLabel state={saving ? 'busy' : 'idle'} states={{ idle: <>…</>, busy: <>…</> }} />
 */
export default function SwapLabel({ state, states, className = '' }) {
  const reduce = useReducedMotion();
  return (
    <span className={`grid ${className}`}>
      {Object.entries(states).map(([key, content]) => {
        const on = key === state;
        return (
          <motion.span
            key={key}
            aria-hidden={on ? undefined : true}
            className="col-start-1 row-start-1 inline-flex items-center justify-center gap-2"
            initial={false}
            animate={on
              ? { opacity: 1, y: 0, visibility: 'visible', transition: transition.fast }
              : { opacity: 0, y: reduce ? 0 : -4, transition: transition.exit, transitionEnd: { visibility: 'hidden' } }}
          >
            {content}
          </motion.span>
        );
      })}
    </span>
  );
}
