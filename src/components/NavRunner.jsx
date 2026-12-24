import { useLayoutEffect, useRef } from 'react';
import { animate, useReducedMotion } from 'framer-motion';
import { BODY, FRAMES } from '../art/chapBird';
import { ease } from '../lib/motion';

const W = 36;
const H = 20;
const STRIDE = 60; // ms per leg frame

/**
 * The roadrunner that marks the current section. Pick another and it runs
 * there along the nav's edge, facing the way it's going, then stops under
 * (or, on the phone's bottom bar, above) the new one. Put it inside a
 * positioned nav whose buttons carry data-nav; `className` sets which edge it
 * runs on. Decoration only: aria-selected / aria-current say what's current.
 */
export default function NavRunner({ active, className = '' }) {
  const box = useRef(null);
  const legs = useRef(null);
  const at = useRef(null); // x now, null until first placed
  const reduce = useReducedMotion();

  useLayoutEffect(() => {
    const el = box.current;
    const nav = el.parentElement;
    let run;
    const target = () => {
      const tab = nav.querySelector(`[data-nav="${active}"]`);
      return tab ? tab.offsetLeft + tab.offsetWidth / 2 - W / 2 : null;
    };
    const pose = (x, frame, facing) => {
      at.current = x;
      el.style.transform = `translate3d(${x}px, ${FRAMES[frame].dy / 4}px, 0) scaleX(${facing})`;
      legs.current.setAttribute('d', FRAMES[frame].legs);
    };

    const to = target();
    const from = at.current;
    el.style.visibility = to === null ? 'hidden' : 'visible';
    if (to !== null) {
      if (from === null || reduce || Math.abs(to - from) < 2) pose(to, 0, 1);
      else {
        const facing = to < from ? -1 : 1;
        run = animate(from, to, {
          duration: Math.min(0.6, 0.26 + Math.abs(to - from) / 1500),
          ease: ease.inOut,
          onUpdate: (x) => pose(x, Math.floor(performance.now() / STRIDE) % FRAMES.length, facing),
          onComplete: () => pose(target() ?? to, 0, facing),
        });
      }
    }
    // A label changing width ("Ask" to "Ask (2)") or a resize moves the spot.
    // offsetWidth is 0 while the nav is hidden at this screen size.
    const seen = new ResizeObserver(() => {
      if (run && run.time < run.duration) return;
      const x = target();
      if (x !== null) pose(x, 0, 1);
    });
    seen.observe(nav);
    nav.querySelectorAll('[data-nav]').forEach((t) => seen.observe(t));
    return () => { run?.stop(); seen.disconnect(); };
  }, [active, reduce]);

  return (
    <span ref={box} aria-hidden="true" className={`pointer-events-none absolute left-0 block ${className}`} style={{ width: W, height: H }}>
      <svg viewBox="4 0 246 137" width={W} height={H} className="block overflow-visible">
        <path ref={legs} d={FRAMES[0].legs} fill="none" stroke="var(--runner-legs, #F4EEE1)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <path d={BODY} fill="#C8102E" stroke="#F4EEE1" strokeWidth="7" strokeLinejoin="round" paintOrder="stroke" />
      </svg>
    </span>
  );
}
