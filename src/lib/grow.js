import { ease } from './motion';

// Opening a Chap card into their full profile: the panel starts as the card,
// in the card's place, and grows to its own size; closing shrinks it back.
// It moves by transform and clip-path only, so nothing inside is squashed and
// the page never re-lays out.

const OPEN_MS = 380;
const CLOSE_MS = 240;
const CARD = '.chap-card, [data-chap-card]';
const bez = (e) => `cubic-bezier(${e.join(',')})`;

// The card whose button was pressed last. Listening in the capture phase means
// this is set before the click handler that opens the profile runs, and Enter
// on a button counts as a click too. (document.activeElement won't do: Safari
// doesn't focus a button when it's clicked.)
let pressed = null;
if (typeof window !== 'undefined') {
  window.addEventListener('click', (e) => { pressed = e.target instanceof Element ? e.target.closest(CARD) : null; }, true);
}
export const pressedCard = () => (pressed?.isConnected ? pressed : null);

const onScreen = (r) => r.width > 0 && r.bottom > 60 && r.top < window.innerHeight - 20;

function frames(panel, card) {
  const to = panel.getBoundingClientRect();
  const from = card.getBoundingClientRect();
  if (!onScreen(from)) return null;
  return [
    { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)`, clipPath: `inset(0 ${to.width - from.width}px ${to.height - from.height}px 0 round 8px)` },
    { transform: 'translate(0, 0)', clipPath: 'inset(0 0 0 0 round 12px)' },
  ];
}

/** Grow `panel` out of `card`. Returns the animation, or null if it can't. */
export function growFrom(panel, card) {
  const f = frames(panel, card);
  return f && panel.animate(f, { duration: OPEN_MS, easing: bez(ease.out), fill: 'backwards' });
}

/** Shrink `panel` back into `card`, or null when the card has scrolled away. */
export function shrinkInto(panel, card) {
  const f = card?.isConnected && frames(panel, card);
  return f ? panel.animate(f.reverse(), { duration: CLOSE_MS, easing: bez(ease.inOut), fill: 'forwards' }) : null;
}
