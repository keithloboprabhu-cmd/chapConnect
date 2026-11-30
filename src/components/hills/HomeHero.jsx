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
// On wide screens the photo sits in the open sky right of the headline. Past
// 2800px the hero stops growing (see the section's height below), so the top
// of the sign would be cut off; those screens skip it.
const [subscribeWide, wantsWide] = media('(min-width: 1024px) and (max-width: 2800px)');
// Below 1024px the words come first and the poster sits under them (see
// .home-hero in index.css), so the photo moves up behind the words.
const [subscribeNarrow, wantsNarrow] = media('(max-width: 1023.98px)');

// The Westlake High School sign, faded into the sky beside the headline. It is
// one translucent ink, so the poster's sky shows through (made by
// scripts/hills_art/photo.py), and it is placed in the poster's own units, so
// it keeps its spot above the bridge and the skyline at every width.
function WestlakeSign() {
  return <image href="/art/westlake-sign.webp" x="561" y="-20" width="615.6" height="410.4" preserveAspectRatio="none" />;
}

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
      sub: 'Find alumni in the field you want and ask how they landed their internships and first jobs.',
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
  const wide = useSyncExternalStore(subscribeWide, wantsWide, () => false);
  const narrow = useSyncExternalStore(subscribeNarrow, wantsNarrow, () => false);
  const sticker = firstName
    ? `Welcome back, ${nameCase(firstName)}`
    : 'Pride of the Hills';
  const photoNote = wide
    ? ' A faded photo of the Westlake High School sign fills the sky beside the headline.'
    : narrow ? ' A faded photo of the Westlake High School sign sits behind the headline.' : '';

  return (
    <>
      {/* From 1024px the poster fills the hero, so it scales up and its hills
          rise toward the words. From 1680px the hero grows with the width
          (calc term), which keeps the subline in open sky, and from about 2100px
          (vw term) it also keeps the whole sign photo in view. Capped at 1000px.
          Narrower screens stack the words over the poster: see .home-hero. */}
      <section aria-labelledby="home-hero-title" className="home-hero relative overflow-hidden bg-[#F6E9CC] lg:h-[min(1000px,max(680px,calc(400px_+_16.667vw),35.8vw))]">
        {/* The poster's sky colour behind the words, dimmed with the poster in
            dark mode so the two meet without a seam. */}
        <div className="poster absolute inset-0 bg-[#F6E9CC]" aria-hidden="true" />
        <ParallaxLayer>
          <PosterArt
            name="hero"
            breeze="load"
            className="hawks-off absolute inset-0 w-full h-full"
            label={`Illustrated Hill Country at sunset: the Austin skyline far off behind layered ridges, the Pennybacker Bridge spanning Lake Austin between limestone cliffs, and green brush with bluebonnets and paintbrush in front.${photoNote}`}
            between={wide ? <WestlakeSign /> : null}
          />
        </ParallaxLayer>
        {narrow && <img src="/art/westlake-sign.webp" alt="" width="840" height="560" decoding="async" className="hero-photo poster" />}
        <div className="grain" aria-hidden="true" />
        {/* The words land first, top to bottom. */}
        <Stagger step={0.07} className="hero-copy relative z-[1] max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 pt-9 sm:pt-11 flex flex-col gap-4">
          <StaggerItem>
            <Sticker className="text-lg sm:text-[21px]">{sticker}</Sticker>
          </StaggerItem>
          <StaggerItem as="h1" id="home-hero-title" className="hero-h1 m-0 max-w-[660px] text-[2.35rem] sm:text-5xl lg:text-[58px] leading-[1.04] text-[#102047]">
            {copy.h1}
          </StaggerItem>
          <StaggerItem as="p" className="m-0 max-w-[520px] text-base sm:text-lg text-[#26304A]">
            {copy.sub}
          </StaggerItem>
          <StaggerItem className="flex flex-wrap gap-3.5 mt-1">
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
