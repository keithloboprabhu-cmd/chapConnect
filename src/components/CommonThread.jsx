import { motion, useReducedMotion } from 'framer-motion';
import InitialsAvatar from './InitialsAvatar';
import { commonPoints } from './hills/trail';
import { ease } from '../lib/motion';

const DRAW = 0.7; // seconds for the thread to cross

/**
 * A red thread from you to another Chap, running through what you have in
 * common: the class you shared, the college, the city. It draws left to right
 * and each point lands as the thread reaches it. Give it a `key` per person so
 * a new one draws afresh. `onOpen` makes their end a button.
 *
 * Points are placed in percentages over a 0-100 drawing that stretches to
 * fit, so it works at any width. It is revealed by unclipping rather than by
 * dashes, which don't measure right on a stretched path.
 */
export default function CommonThread({ candidate, threads = [], points: given, onOpen, className = '' }) {
  const reduce = useReducedMotion();
  const points = given || commonPoints(threads);
  const first = String(candidate.name || '').split(' ')[0] || 'this Chap';
  const at = points.map((label, i) => ({
    label,
    x: 14 + ((i + 1) * 72) / (points.length + 1),
    up: i % 2 === 0,
  }));
  const stops = [{ x: 0, y: 50 }, ...at.map((p) => ({ x: p.x, y: points.length === 1 ? 50 : p.up ? 36 : 64 })), { x: 100, y: 50 }];
  const d = stops.slice(1).reduce((path, b, i) => {
    const a = stops[i];
    const m = (a.x + b.x) / 2;
    return `${path} C${m} ${a.y} ${m} ${b.y} ${b.x} ${b.y}`;
  }, `M${stops[0].x} ${stops[0].y}`);
  const land = (x) => (reduce ? { initial: false } : {
    initial: { opacity: 0, scale: 0.6 }, animate: { opacity: 1, scale: 1 },
    transition: { duration: 0.22, ease: ease.out, delay: 0.1 + (x / 100) * DRAW * 0.85 },
  });
  const face = 'grid h-12 w-12 place-items-center rounded-full ring-2 ring-[var(--surface)]';

  return (
    <figure className={`m-0 ${className}`}>
      <figcaption className="sr-only">You and {first} have in common: {points.join(', ')}.</figcaption>
      <div className="flex items-center" aria-hidden={onOpen ? undefined : true}>
        <span aria-hidden="true" className={`${face} z-[1] shrink-0 bg-westlake-red text-sm font-semibold text-white`}>You</span>
        <div aria-hidden="true" className={`relative -mx-1 min-w-0 flex-1 ${points.length === 1 ? 'h-[84px]' : 'h-[118px]'}`}>
          <motion.svg
            viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full text-action-text"
            {...(reduce ? {} : { initial: { clipPath: 'inset(0 100% 0 0)' }, animate: { clipPath: 'inset(0 0% 0 0)' }, transition: { duration: DRAW, ease: ease.inOut } })}
          >
            <path d={d} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </motion.svg>
          {at.map((p, i) => (
            <motion.span
              key={p.label}
              className={`absolute flex items-center gap-1.5 text-center text-[13px] font-semibold leading-tight text-ink sm:text-sm ${p.up ? 'flex-col-reverse' : 'flex-col'}`}
              style={{ left: `${p.x}%`, width: `${Math.min(46, 150 / (points.length + 1))}%`, x: '-50%', [p.up ? 'bottom' : 'top']: `calc(${points.length === 1 ? 50 : 64}% - 7px)` }}
              {...land(p.x)}
              data-point={i}
            >
              <span className="block h-3.5 w-3.5 shrink-0 rounded-full border-2 border-[var(--surface)] bg-westlake-red" />
              <span className="line-clamp-2">{p.label}</span>
            </motion.span>
          ))}
        </div>
        <motion.span {...land(100)} className="z-[1] shrink-0">
          {onOpen ? (
            <button type="button" onClick={onOpen} aria-haspopup="dialog" aria-label={`Open ${candidate.name}'s profile`} className="block cursor-pointer rounded-full outline-offset-4">
              <InitialsAvatar name={candidate.name} seed={candidate.id || candidate.name} size={48} className="ring-2 ring-[var(--surface)]" />
            </button>
          ) : <InitialsAvatar name={candidate.name} seed={candidate.id || candidate.name} size={48} className="ring-2 ring-[var(--surface)]" />}
        </motion.span>
      </div>
    </figure>
  );
}
