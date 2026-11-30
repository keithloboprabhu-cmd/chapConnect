import { motion, useReducedMotion } from 'framer-motion';
import { duration, ease, staggerDelay } from '../../lib/motion';

/**
 * A chart bar that grows from its baseline the first time it's on screen.
 * The bar is laid out at its final size and animated with scale, so nothing
 * around it reflows (the old bars animated width and height).
 *
 * `fraction` is 0–1. Horizontal bars grow from the left (`scaleX`); vertical
 * bars (`vertical`) grow up from the bottom (`scaleY`). `index` staggers a set.
 */
export default function GrowBar({ as = 'div', fraction = 0, vertical = false, index = 0, className = '', style, title, minPx = 0 }) {
  const reduce = useReducedMotion();
  const pct = `${Math.max(0, Math.min(1, fraction)) * 100}%`;
  const size = vertical ? { height: pct, minHeight: minPx || undefined } : { width: pct, minWidth: minPx || undefined };
  const axis = vertical ? 'scaleY' : 'scaleX';
  const Tag = motion[as] || motion.div;
  return (
    <Tag
      title={title}
      className={className}
      style={{ ...size, ...style, transformOrigin: vertical ? 'bottom' : 'left' }}
      initial={reduce ? false : { [axis]: 0 }}
      whileInView={{ [axis]: 1 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: duration.slow, ease: ease.out, delay: staggerDelay(index, 0.04) }}
    />
  );
}
