import { motion } from 'framer-motion';
import ChapAvatar from './ChapAvatar';
import { Stagger, StaggerItem } from './motion/Stagger';

// Empty state with a Chap in it: one plain sentence, one action at most.
// The Chap rises in first, then the words and the action, so the eye lands
// on the face before the message. Once it lands it tips its head, the way a
// roadrunner does when it sizes you up (no movement under reduced motion).
export default function ChapEmpty({ avatar = 'blue:whoa', title, children, action }) {
  return (
    <Stagger step={0.06} className="card flex flex-col items-center px-6 py-10 text-center">
      <StaggerItem>
        <motion.span
          className="inline-block"
          style={{ transformOrigin: '50% 85%' }}
          animate={{ rotate: [0, -10, 6, 0] }}
          transition={{ duration: 0.8, delay: 0.45, ease: 'easeInOut' }}
        >
          <ChapAvatar avatar={avatar} size={72} className="border border-rule" title="" />
        </motion.span>
      </StaggerItem>
      <StaggerItem as="p" className="mt-4 font-heading text-lg font-semibold text-ink">{title}</StaggerItem>
      {children && <StaggerItem as="p" className="mt-1 max-w-md text-sm text-ink-muted">{children}</StaggerItem>}
      {action && <StaggerItem className="mt-4">{action}</StaggerItem>}
    </Stagger>
  );
}
