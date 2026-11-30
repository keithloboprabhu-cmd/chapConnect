import { useEffect, useId, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { overlay, dialog as dialogVariants, drawer as drawerVariants, fadeOnly } from '../../lib/motion';

/**
 * The one dialog shell. The backdrop fades, the panel rises on a soft spring
 * (or slides in from the right as a drawer), and both leave faster than they
 * came. Pattern after Aceternity's Animated Modal
 * (https://ui.aceternity.com/components/animated-modal), rebuilt on our tokens.
 *
 * Keep it mounted and drive it with `open`: the exit animation needs the
 * AnimatePresence here to stay in the tree.
 *
 * Also handles what every dialog should: Escape closes the topmost one, focus
 * moves into the panel on open and returns to whatever opened it on close.
 *
 * <Dialog open={!!x} onClose={close} labelledBy="title-id" className="…panel classes…">…</Dialog>
 */
export default function Dialog({ open, ...props }) {
  return <AnimatePresence>{open && <DialogFrame key="dialog" {...props} />}</AnimatePresence>;
}

// Dialogs open on top of each other (a message from inside the CRM drawer);
// only the topmost answers Escape.
const stack = [];

function DialogFrame({
  onClose,
  labelledBy,
  label,
  variant = 'center',
  closeOnOverlay = true,
  className = '',
  overlayClassName = 'bg-navy-950/70',
  z = 200,
  children,
}) {
  const id = useId();
  const panel = useRef(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; });

  useEffect(() => {
    const opener = document.activeElement;
    stack.push(id);
    const el = panel.current;
    if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape' && stack[stack.length - 1] === id) {
        e.stopPropagation();
        onCloseRef.current?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      const at = stack.indexOf(id);
      if (at >= 0) stack.splice(at, 1);
      if (opener && typeof opener.focus === 'function' && document.contains(opener)) opener.focus({ preventScroll: true });
    };
  }, [id]);

  const drawer = variant === 'drawer';
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={`fixed inset-0 flex ${drawer ? 'justify-end' : 'items-center justify-center p-4'} ${overlayClassName}`}
      style={{ zIndex: z }}
      variants={overlay}
      initial="hidden"
      animate="show"
      exit="exit"
      onMouseDown={(e) => { if (closeOnOverlay && e.target === e.currentTarget) onCloseRef.current?.(); }}
    >
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-label={labelledBy ? undefined : label}
        tabIndex={-1}
        variants={reduce ? fadeOnly : drawer ? drawerVariants : dialogVariants}
        className={className}
        // The panel only holds focus as a starting point; Tab moves on to its
        // controls, which keep their own focus rings.
        style={{ outline: 'none' }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
