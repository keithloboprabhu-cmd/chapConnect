import { motion, useReducedMotion } from 'framer-motion';
import { fadeUp } from '../../lib/motion';

/**
 * Fades and lifts its content in the first time it scrolls into view, then
 * leaves it alone. Pattern after Motion Primitives' In View and Magic UI's
 * Blur Fade (https://magicui.design/docs/components/blur-fade), without the
 * blur: only opacity and transform animate.
 *
 * Under reduced motion it renders a plain element: nothing starts hidden.
 *
 * <Reveal as="section" delay={0.1}>…</Reveal>
 */
export default function Reveal({ as = 'div', delay = 0, amount = 0.15, variants = fadeUp, className, children, ...rest }) {
  const reduce = useReducedMotion();
  if (reduce) {
    const Plain = as;
    return <Plain className={className} {...rest}>{children}</Plain>;
  }
  const Tag = motion[as] || motion.div;
  return (
    <Tag
      className={className}
      variants={variants}
      custom={delay}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount, margin: '0px 0px -40px 0px' }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
