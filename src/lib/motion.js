// Shared motion tokens. Every animation in ChapConnect draws its timing from
// here, so the whole app moves the same way: quick, eased out, never bouncy.
// The same values are mirrored as CSS variables (--dur-*, --ease-*) in
// src/index.css for the CSS keyframes and transitions.
//
// Rules of thumb:
// - Entrances use `ease.out`; exits are faster and use `ease.in`.
// - Indicators that follow a selection (tab markers, pills) use `spring.snappy`.
// - Panels, dialogs and layout reflow use `spring.soft`.
// - Nothing runs longer than `duration.slow` (0.6s), and count-ups cap at 0.8s.

export const duration = {
  fast: 0.15,
  base: 0.3,
  slow: 0.6,
  count: 0.8,
};

export const ease = {
  out: [0.22, 1, 0.36, 1],
  in: [0.55, 0, 1, 0.45],
  inOut: [0.65, 0, 0.35, 1],
};

export const spring = {
  // Tab markers, segmented pills: arrive fast, no overshoot.
  snappy: { type: 'spring', stiffness: 520, damping: 42, mass: 0.8 },
  // Dialogs, drawers and list reflow: a touch softer.
  soft: { type: 'spring', stiffness: 340, damping: 34, mass: 0.9 },
};

export const transition = {
  fast: { duration: duration.fast, ease: ease.out },
  base: { duration: duration.base, ease: ease.out },
  slow: { duration: duration.slow, ease: ease.out },
  exit: { duration: duration.fast, ease: ease.in },
};

// Siblings enter this far apart; items past STAGGER_CAP share the last delay,
// so a long list never makes anyone wait.
export const STAGGER = 0.05;
export const STAGGER_CAP = 8;
export const staggerDelay = (i, step = STAGGER) => Math.min(Math.max(i, 0), STAGGER_CAP) * step;

// ---- Variants --------------------------------------------------------------
// Every variant set uses the same three labels: initial="hidden",
// animate="show" (or whileInView="show") and exit="exit". `show` accepts an
// optional delay through `custom`.

const withDelay = (t, delay = 0) => (delay ? { ...t, delay } : t);

export const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: (delay = 0) => ({ opacity: 1, y: 0, transition: withDelay(transition.base, delay) }),
  exit: { opacity: 0, y: -6, transition: transition.exit },
};

export const fadeIn = {
  hidden: { opacity: 0 },
  show: (delay = 0) => ({ opacity: 1, transition: withDelay(transition.base, delay) }),
  exit: { opacity: 0, transition: transition.exit },
};

// The stand-in for panels that move (dialogs, drawers, sideways swaps) when
// someone has asked for reduced motion. MotionConfig would otherwise jump the
// panel to its exit offset before fading it, so these never carry a transform.
export const fadeOnly = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: transition.fast },
  exit: { opacity: 0, transition: transition.exit },
};

export const scaleIn = {
  hidden: { opacity: 0, scale: 0.94 },
  show: (delay = 0) => ({ opacity: 1, scale: 1, transition: withDelay(transition.base, delay) }),
  exit: { opacity: 0, scale: 0.97, transition: transition.exit },
};

// Container that staggers its children's `show`.
export const stagger = (step = STAGGER, delayChildren = 0) => ({
  hidden: {},
  show: { transition: { staggerChildren: step, delayChildren } },
});

// Items in a list that filters or reorders (pair with layout + popLayout).
export const listItem = {
  hidden: { opacity: 0, y: 10, scale: 0.98 },
  show: (delay = 0) => ({ opacity: 1, y: 0, scale: 1, transition: withDelay(transition.base, delay) }),
  exit: { opacity: 0, scale: 0.96, transition: transition.exit },
};

// Dialog backdrop and panel. The panel is a child of the backdrop, so both
// follow the same hidden/show/exit labels.
export const overlay = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: duration.fast, ease: ease.out } },
  exit: { opacity: 0, transition: { duration: duration.fast, ease: ease.in, delay: 0.03 } },
};

export const dialog = {
  hidden: { opacity: 0, y: 16, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: spring.soft },
  exit: { opacity: 0, y: 8, scale: 0.98, transition: transition.exit },
};

export const drawer = {
  hidden: { x: '100%' },
  show: { x: 0, transition: spring.soft },
  exit: { x: '100%', transition: { duration: 0.22, ease: ease.in } },
};

// A dropdown that grows from its trigger.
export const popover = {
  hidden: { opacity: 0, y: -4, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1, pointerEvents: 'auto', transition: transition.fast },
  exit: { opacity: 0, y: -4, scale: 0.98, pointerEvents: 'none', transition: { duration: 0.1, ease: ease.in } },
};

// Panels that swap in place (list ⇄ detail). `custom` is the direction:
// 1 moves forward (enter from the right), -1 moves back.
export const slide = {
  hidden: (dir = 1) => ({ opacity: 0, x: dir >= 0 ? 24 : -24 }),
  show: { opacity: 1, x: 0, transition: transition.base },
  exit: (dir = 1) => ({ opacity: 0, x: dir >= 0 ? -16 : 16, transition: transition.exit }),
};
