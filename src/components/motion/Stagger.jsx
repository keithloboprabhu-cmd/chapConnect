import { motion, useReducedMotion } from 'framer-motion';
import { fadeUp, stagger, STAGGER } from '../../lib/motion';

/**
 * A container whose StaggerItem children enter one after another. By default
 * it plays on mount; `inView` waits until it scrolls into view. Under reduced
 * motion both render as plain elements, so nothing starts hidden.
 *
 * <Stagger as="ul" step={0.06}>
 *   <StaggerItem as="li">…</StaggerItem>
 * </Stagger>
 */
export function Stagger({ as = 'div', step = STAGGER, delay = 0, inView = false, className, children, ...rest }) {
  const reduce = useReducedMotion();
  if (reduce) {
    const Plain = as;
    return <Plain className={className} {...rest}>{children}</Plain>;
  }
  const Tag = motion[as] || motion.div;
  const trigger = inView
    ? { whileInView: 'show', viewport: { once: true, amount: 0.15 } }
    : { animate: 'show' };
  return (
    <Tag className={className} variants={stagger(step, delay)} initial="hidden" {...trigger} {...rest}>
      {children}
    </Tag>
  );
}

export function StaggerItem({ as = 'div', variants = fadeUp, className, children, ...rest }) {
  const reduce = useReducedMotion();
  if (reduce) {
    const Plain = as;
    return <Plain className={className} {...rest}>{children}</Plain>;
  }
  const Tag = motion[as] || motion.div;
  return (
    <Tag className={className} variants={variants} {...rest}>
      {children}
    </Tag>
  );
}
