import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { AnimatePresence, motion, usePresence, useReducedMotion } from 'framer-motion';
import { growFrom, pressedCard, shrinkInto } from '../../lib/grow';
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
 * variant="grow" opens a Chap card into its profile: the panel grows out of
 * the card that was pressed and shrinks back into it on close (lib/grow.js).
 * Opened from anywhere else, it rises like the others.
 *
 * Also handles what every dialog should: Escape closes the topmost one, Tab
 * stays inside it, focus
 * moves into the panel on open and returns to whatever opened it on close.
 *
 * <Dialog open={!!x} onClose={close} labelledBy="title-id" className="…panel classes…">…</Dialog>
 */
export default function Dialog({ open, ...props }) {
  return <AnimatePresence>{open && <DialogFrame key="dialog" {...props} />}</AnimatePresence>;
}

// The backdrop behind a growing panel, fading at about the panel's pace.
const backdrop = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.25 } },
  exit: { opacity: 0, transition: { duration: 0.24 } },
};

// Plays the grow and shrink. The card is hidden while its panel is open, so
// the person looks like they moved rather than doubled.
function useGrow(on, panel) {
  const [present, leave] = usePresence();
  const card = useRef(null);

  useLayoutEffect(() => {
    if (!on) return undefined;
    const el = panel.current;
    card.current = pressedCard();
    const played = card.current && growFrom(el, card.current);
    if (played) card.current.style.visibility = 'hidden';
    else el.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' });
    const from = card.current;
    return () => { played?.cancel(); if (from) from.style.visibility = ''; };
  }, [on, panel]);

  useEffect(() => {
    if (present) return;
    if (!on) { leave(); return; }
    const el = panel.current;
    const back = shrinkInto(el, card.current)
      || el.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(8px)' }], { duration: 160, fill: 'forwards' });
    back.finished.then(leave, leave);
  }, [present, on, panel, leave]);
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
  const reduce = useReducedMotion();
  const grow = variant === 'grow' && !reduce;
  useGrow(grow, panel);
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
      // Tab goes round inside the window instead of onto the page behind it.
      if (e.key === 'Tab' && stack[stack.length - 1] === id && panel.current) {
        const stops = [...panel.current.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')]
          .filter((x) => !x.disabled && x.tabIndex >= 0 && x.getClientRects().length);
        const at = document.activeElement;
        const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
        if (!stops.length) e.preventDefault();
        else if (at === edge || !panel.current.contains(at) || (e.shiftKey && at === panel.current)) {
          e.preventDefault();
          (e.shiftKey ? stops[stops.length - 1] : stops[0]).focus();
        }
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
  return (
    <motion.div
      className={`fixed inset-0 flex ${drawer ? 'justify-end' : 'items-center justify-center p-4'} ${grow ? '' : overlayClassName}`}
      style={{ zIndex: z }}
      // Growing, only the backdrop fades: the panel has to stay solid.
      variants={grow ? undefined : overlay}
      initial="hidden"
      animate="show"
      exit="exit"
      onMouseDown={(e) => { if (closeOnOverlay && e.target === e.currentTarget) onCloseRef.current?.(); }}
    >
      {grow && <motion.div variants={backdrop} aria-hidden="true" className={`pointer-events-none absolute inset-0 ${overlayClassName}`} />}
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-label={labelledBy ? undefined : label}
        tabIndex={-1}
        variants={grow ? undefined : reduce ? fadeOnly : drawer ? drawerVariants : dialogVariants}
        className={`${grow ? 'relative' : ''} ${className}`}
        // The panel only holds focus as a starting point; Tab moves on to its
        // controls, which keep their own focus rings.
        style={{ outline: 'none' }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
