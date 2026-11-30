import { useEffect, useRef } from 'react';
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { duration, ease } from '../../lib/motion';

const plain = (n) => Math.round(n).toLocaleString('en-US');

/**
 * Counts up to `value` the first time it scrolls into view, and tweens
 * between values when `value` changes later (a filter count, say). Pattern
 * after Magic UI's Number Ticker (https://magicui.design/docs/components/number-ticker)
 * and React Bits' Count Up (https://reactbits.dev/text-animations/count-up).
 *
 * - No layout shift: an invisible copy of the final value holds the width, and
 *   the moving number is drawn over it.
 * - No re-renders per frame: the digits are a motion value rendered as text.
 * - Screen readers get the final value once, never the ticking digits.
 * - Under reduced motion the final value shows immediately.
 *
 * <AnimatedNumber value={4820} format={(n) => `$${Math.round(n).toLocaleString()}`} />
 */
export default function AnimatedNumber({ value = 0, from = 0, format = plain, align = 'left', className = '' }) {
  const reduce = useReducedMotion();
  const wrap = useRef(null);
  const inView = useInView(wrap, { once: true, amount: 0.5 });
  const mv = useMotionValue(reduce ? value : from);
  const text = useTransform(mv, (v) => format(v));
  const target = Number(value) || 0;

  useEffect(() => {
    if (reduce) {
      mv.set(target);
      return undefined;
    }
    if (!inView) return undefined;
    const controls = animate(mv, target, { duration: duration.count, ease: ease.out });
    return () => controls.stop();
  }, [target, inView, reduce, mv]);

  const final = format(target);
  return (
    <span ref={wrap} className={`relative inline-block whitespace-nowrap tabular-nums ${className}`}>
      <span aria-hidden="true" className="invisible">{final}</span>
      <motion.span aria-hidden="true" className={`absolute top-0 ${align === 'right' ? 'right-0' : 'left-0'}`}>
        {text}
      </motion.span>
      <span className="sr-only">{final}</span>
    </span>
  );
}
