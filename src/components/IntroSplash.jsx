import { useEffect } from 'react';
import ChapLogo from './ChapLogo';
import RunningChap from './RunningChap';
import { PosterArt } from './hills';

// Fallback only: RunningChap fades the splash and calls onDone when it has
// played (about 3s from the first frame). This catches an animation that never
// reports.
const FALLBACK_MS = 6000;

// Wordmark intro over the Hill Country poster. One authored moment: the name
// lands, then a Chap sprints in along the front ridge, stops under it and
// dashes off, and the overlay lifts. onDone fires when the fade has played, so
// the unmount is timed from the splash itself, not from when the app started
// loading.
export default function IntroSplash({ onDone }) {
  useEffect(() => {
    const t = setTimeout(() => onDone?.(), FALLBACK_MS);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div
      className="intro-splash fixed inset-0 z-[999] flex flex-col items-center justify-start pt-[14vh] overflow-hidden px-8 bg-[#F6E9CC]"
      aria-hidden="true"
    >
      <PosterArt name="hero" className="hawks-off absolute inset-0 w-full h-full" />
      <RunningChap onDone={onDone} />
      <ChapLogo onPaper className="intro-word relative mb-6 h-16 w-auto sm:h-20" title="" />
      <h1
        className="intro-word hero-h1 wordmark relative text-5xl sm:text-6xl lg:text-display text-center text-[#102047]"
      >
        ChapConnect
      </h1>

      <p
        className="intro-tag stk relative mt-6 text-lg font-bold! text-westlake-red"
      >
        Eanes ISD, Westlake High School
      </p>

    </div>
  );
}
