import { memo, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { BODY, FRAMES } from '../../art/chapBird';
import { afterIntro } from '../../lib/intro';
import InitialsAvatar from '../InitialsAvatar';
import { scopeIds } from '../../lib/scopeIds';
import { BENCH, DECK, LEFT, RIGHT, THEM, YOU, crop, ledge, postHeight, posterMarkup } from './bridge';

const DRAW = [{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }];
const OUT = 'cubic-bezier(.22,1,.36,1)';

// 180 KB of poster that never changes: only its viewBox does.
const Poster = memo(function Poster({ markup }) {
  return <g dangerouslySetInnerHTML={{ __html: markup }} />;
});

/**
 * The poster's bridge with you on one bluff, someone else on the other, and
 * what you share on signs between you. It draws itself when a new person
 * appears; `crossed` sends the roadrunner over with your message. Decoration
 * only: the page says all of it in words. Under reduced motion everything is
 * simply where it ends up.
 *
 * `me` and `them` are { id, name, year }; leave `them` out for an empty bank.
 * `bare` leaves the bridge out too, while we're still finding someone.
 */
export default function BridgeScene({ me, them, signs = [], crossed = false, active = true, bare = false }) {
  const ids = `b${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const markup = useMemo(() => scopeIds(posterMarkup(), ids), [ids]);
  const box = useRef(null);
  const legs = useRef(null);
  const reduce = useReducedMotion();
  const [size, setSize] = useState({ W: 0, H: 0 });
  const [widest, setWidest] = useState(0);
  // Under the intro splash the bridge waits undrawn, so it can be seen growing.
  const [lifted, setLifted] = useState(false);
  useEffect(() => afterIntro(() => setLifted(true)), []);

  const { W, H } = size;
  const small = W < 640;
  const v = W && H ? crop(W, H) : null;
  const face = small ? (H < 150 ? 36 : 42) : H < 240 ? 56 : 76;
  // Three fit side by side only while each stays on one line.
  const shown = signs.slice(0, W < 1000 || signs.some((t) => t.length > 18) ? 2 : 3);
  const spots = shown.length === 1 ? [[720, 'only']] : shown.length === 2 ? [[LEFT, 'deck'], [RIGHT, 'deck']] : [[LEFT, 'deck'], [720, 'arch'], [RIGHT, 'deck']];
  const at = (x, y) => ({ left: (x - v.x) * v.s, top: (y - v.y) * v.s });
  // A sign never runs into the person beside it.
  const room = v ? Math.min(small ? 132 : 170, 2 * ((THEM - RIGHT) * v.s - face / 2 - 5)) : 0;

  useLayoutEffect(() => {
    const el = box.current;
    const measure = () => setSize((s) => {
      const next = { W: el.clientWidth, H: el.clientHeight };
      // Hidden behind another tab it measures nothing; keep the last size.
      return !next.W || (s.W === next.W && s.H === next.H) ? s : next;
    });
    measure();
    const seen = new ResizeObserver(measure);
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  // Sign widths depend on the font and the words, so they're read back.
  const words = shown.join('|');
  useLayoutEffect(() => {
    let live = true;
    const read = () => {
      const plates = [...(box.current?.querySelectorAll('[data-up=deck] .plate') || [])];
      if (live) setWidest(Math.max(0, ...plates.map((p) => p.offsetWidth)));
    };
    read();
    document.fonts?.ready.then(read);
    return () => { live = false; };
  }, [words, room, W]);

  // The bridge grows from both bluffs, what it carries goes up, then the other
  // person arrives. Cancelling shows the finished drawing, so pressing on
  // quickly never leaves half a bridge.
  const who = them?.id;
  useEffect(() => {
    const el = box.current;
    if (!lifted || !active || reduce || !el) return undefined;
    const anims = [];
    const move = (node, frames, delay, ms) => node && anims.push(node.animate(frames, { delay, duration: ms, fill: 'backwards', easing: OUT }));
    el.querySelectorAll('.grow').forEach((n) => move(n, DRAW, 0, 400));
    move(el.querySelector('.hang'), [{ opacity: 0 }, { opacity: 1 }], 220, 200);
    el.querySelectorAll('.sign > div').forEach((n, i) => move(n, [{ transform: 'scaleY(0)', opacity: 0 }, { transform: 'none', opacity: 1 }], 380 + i * 70, 220));
    move(el.querySelector('.them > div'), [{ transform: 'translateY(10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 620, 240);
    return () => anims.forEach((x) => x.cancel());
  }, [who, lifted, active, reduce]);

  // 1.3 seconds, once: the roadrunner takes the message across, painting the
  // deck red behind it, then waits on their side.
  const ran = useRef(crossed ? who : null); // someone already written to isn't run to again
  useEffect(() => {
    const el = box.current;
    const pose = (i) => legs.current?.setAttribute('d', FRAMES[i % FRAMES.length].legs);
    if (!crossed) { if (ran.current === who) ran.current = null; return undefined; }
    if (ran.current === who || reduce || !el) return undefined;
    ran.current = who;
    const go = (node, frames) => node.animate(frames, { duration: 1300, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'backwards' });
    const anims = [...el.querySelectorAll('.run')].map((n) => go(n, DRAW));
    let i = 0;
    const steps = setInterval(() => pose(++i), 75);
    const stop = () => { clearInterval(steps); pose(0); };
    const bird = go(el.querySelector('.runner'), [{ transform: 'translateX(-440px)' }, { transform: 'none' }]);
    bird.onfinish = stop;
    return () => {
      if (bird.playState !== 'finished') ran.current = null; // cut short, so it may run again
      stop();
      [...anims, bird].forEach((x) => x.cancel());
    };
  }, [crossed, who, reduce]);

  const person = (p, x, side) => (
    <div className={`stand mark ${side}`} style={at(x, BENCH)}>
      <div>
        <InitialsAvatar name={p.name} seed={p.id || p.name} size={face} className="face" />
        <i className="post" />
        {p.year && <span className="tag">’{String(p.year).slice(-2)}</span>}
      </div>
    </div>
  );
  const view = v ? `${v.x} ${v.y} ${v.w} ${v.h}` : '100 330 1240 330';

  return (
    <div ref={box} className={`scene ${!bare && (lifted || reduce) ? '' : 'waiting'} ${crossed ? 'crossed' : ''}`} aria-hidden="true">
      <svg className="art poster hawks-off" viewBox={view} preserveAspectRatio="xMidYMax slice" focusable="false"><Poster markup={markup} /></svg>
      {v && (
        <>
          <svg className="ledge" viewBox={`0 0 ${W} ${v.rim + 1}`} style={{ height: v.rim + 1 }} focusable="false" dangerouslySetInnerHTML={{ __html: ledge(W, v.rim, ids) }} />
          {me?.name && person(me, YOU, 'you')}
          {shown.map((text, i) => (
            <div
              key={text}
              className={`stand sign ${spots[i][1] === 'deck' ? '' : 'mid'} ${shown.length === 1 ? 'only' : ''}`}
              data-up={spots[i][1]}
              style={{ ...at(spots[i][0], DECK), '--post': `${postHeight(W, v.s, spots[i][1], widest)}px` }}
            >
              <div>
                <span className="plate" style={spots[i][1] === 'deck' ? { maxWidth: room } : undefined}>{text}</span>
                <i className="post" />
              </div>
            </div>
          ))}
          {them && person(them, THEM, 'them')}
        </>
      )}
      <svg className="art carry" viewBox={view} preserveAspectRatio="xMidYMax slice" focusable="false">
        <g className="runner">
          <svg x="902" y="508.5" width="62" height="34.5" viewBox="4 0 246 137" overflow="visible">
            <path ref={legs} d={FRAMES[0].legs} fill="none" stroke="#102047" strokeWidth="9" strokeLinecap="round" />
            <path d={BODY} fill="#C8102E" stroke="#F4EEE1" strokeWidth="9" paintOrder="stroke" />
          </svg>
        </g>
      </svg>
    </div>
  );
}
