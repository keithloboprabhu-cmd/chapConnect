import { useMemo, useSyncExternalStore } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { PosterArt, Sticker, JacketStripe } from './index';
import { Stagger, StaggerItem } from '../motion/Stagger';

// A media query as an external store, for useSyncExternalStore.
const media = (query) => [
  (cb) => {
    const mq = window.matchMedia(query);
    mq.addEventListener('change', cb);
    return () => mq.removeEventListener('change', cb);
  },
  () => window.matchMedia(query).matches,
];
// Parallax only where it reads as depth rather than wobble: wide screens with
// a mouse. Phones and tablets get a still poster.
const [subscribeParallax, wantsParallax] = media('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
const mostCommon = (values) => {
  const counts = new Map();
  for (const v of values) if (v) counts.set(v, (counts.get(v) || 0) + 1);
  let best = null;
  for (const [k, n] of counts) if (!best || n > best[1]) best = [k, n];
  return best;
};

// Names typed in all caps or all lowercase read as shouting or a typo.
const nameCase = (s) => (s === s.toUpperCase() || s === s.toLowerCase() ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : s);

/**
 * Home poster: Hill Country at sunset, the Austin skyline far off behind the
 * Pennybacker Bridge, limestone cliffs on both sides of Lake Austin, and brush
 * with bluebonnets and paintbrush in front. The headline is computed from
 * real matches.
 */
// Headline, subline and the two buttons for each group. Every number is
// computed from real matches; each line falls back to plain copy without them.
function heroCopy(segment, stats, me) {
  const school = stats.school && stats.school[1] > 1 ? stats.school : null;
  const field = stats.field && stats.field[1] > 1 ? stats.field : null;
  if (segment === 'student') {
    return {
      h1: school
        ? `${school[1]} Westlake grads went to ${school[0]}. Ask them what it's really like.`
        : "Ask Westlake alumni about the colleges and careers you're considering.",
      sub: 'Alumni answer your questions, and they only see your class year, not your name.',
      primary: { label: 'Ask a question', go: 'ask' },
      secondary: { label: 'Browse alumni', go: 'find' },
    };
  }
  if (segment === 'college') {
    return {
      h1: me.atMyCollege > 0
        ? `${me.atMyCollege} Chaps went to ${me.college} before you. Ask how they got their start.`
        : field
          ? `${field[1]} Chaps work in ${field[0].toLowerCase()}. Ask how they got their first job.`
          : 'Ask alumni how they got their first internship or job.',
      sub: null,
      primary: { label: 'Find Chaps in your field', go: 'find' },
      secondary: { label: 'Ask about internships', go: 'ask' },
    };
  }
  return {
    h1: me.inMyCity > 1
      ? `${me.inMyCity} Chaps live in ${me.city}. Say hello.`
      : stats.total > 0
        ? `${stats.total} Chaps are here. Find your classmates.`
        : 'Find your Westlake classmates.',
    sub: 'Reconnect with your class, find Chaps in your city or your field, and ask alumni about a job, a move or a school.',
    primary: { label: 'Ask a question', go: 'ask' },
    secondary: { label: 'Find other Chaps', go: 'find' },
  };
}

export default function HomeHero({ firstName, matches = [], segment = 'alum', me = {}, onGo }) {
  const stats = useMemo(() => {
    const cands = matches.map((m) => m.candidate);
    const school = mostCommon(cands.map((c) => c.primarySchool));
    const field = mostCommon(cands.map((c) => c.industry || c.primaryCareer));
    return { total: cands.length, school, field };
  }, [matches]);

  const copy = heroCopy(segment, stats, me);
  const sticker = firstName
    ? `Welcome back, ${nameCase(firstName)}`
    : 'Eanes ISD, Westlake High School';

  return (
    <>
      {/* From 1024px the poster is drawn to the hero's full width and sits on
          its bottom edge, and the hero is as tall as the words plus the
          poster's sky (see .home-hero in index.css), so the pale band in the
          sky always lands about 50px under the subline, whatever the headline
          length. Narrower screens stack the words over the poster. */}
      <section aria-labelledby="home-hero-title" className="home-hero relative overflow-hidden bg-[#F6E9CC]">
        {/* The poster's sky colour behind the words, dimmed with the poster in
            dark mode so the two meet without a seam. */}
        <div className="poster absolute inset-0 bg-[#F6E9CC]" aria-hidden="true" />
        <ParallaxLayer>
          <PosterArt
            name="hero"
            breeze="load"
            className="hawks-off absolute inset-0 w-full h-full"
            label="Illustrated Hill Country at sunset: the Austin skyline far off behind layered ridges, the Pennybacker Bridge spanning Lake Austin between limestone cliffs, and green brush with bluebonnets and paintbrush in front."
          />
        </ParallaxLayer>
        <div className="grain" aria-hidden="true" />
        {/* The words land first, top to bottom. From 1024px the buttons move into
            the open sky right of the headline, centred on the words. */}
        <Stagger step={0.07} className="hero-copy relative z-[1] max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 pt-9 sm:pt-11 flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-x-12">
          <StaggerItem className="lg:col-start-1">
            <Sticker className={`text-lg sm:text-[21px] ${firstName ? "" : "font-bold!"}`}>{sticker}</Sticker>
          </StaggerItem>
          <StaggerItem as="h1" id="home-hero-title" className="hero-h1 m-0 lg:col-start-1 max-w-[660px] text-[2.35rem] sm:text-5xl lg:text-[58px] leading-[1.04] text-[#102047]">
            {copy.h1}
          </StaggerItem>
          {copy.sub && (
            <StaggerItem as="p" className="m-0 lg:col-start-1 max-w-[520px] text-base sm:text-lg text-[#26304A]">
              {copy.sub}
            </StaggerItem>
          )}
          <StaggerItem className="flex flex-wrap gap-3.5 mt-1 lg:col-start-2 lg:row-start-1 lg:row-span-3 lg:mt-0 lg:self-center lg:justify-end">
            <button type="button" onClick={() => onGo?.(copy.primary.go)} className="btn btn-primary btn-lg">{copy.primary.label}</button>
            <button type="button" onClick={() => onGo?.(copy.secondary.go)} className="btn btn-navy btn-lg">{copy.secondary.label}</button>
          </StaggerItem>
        </Stagger>
      </section>
      <JacketStripe />
    </>
  );
}

// The poster drifts down a little as the page scrolls up past it, so the words
// seem to sit in front of the hills. Off under reduced motion and on small or
// touch screens.
function ParallaxLayer({ children }) {
  const reduce = useReducedMotion();
  const wide = useSyncExternalStore(subscribeParallax, wantsParallax, () => false);
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 680], [0, 90], { clamp: true });
  const box = 'hero-poster absolute inset-x-0 bottom-0 lg:top-0';
  if (reduce || !wide) return <div className={box}>{children}</div>;
  return <motion.div className={box} style={{ y }}>{children}</motion.div>;
}
