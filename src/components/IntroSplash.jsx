import ChapLogo from './ChapLogo';
import RunningChap from './RunningChap';
import { PosterArt } from './hills';


// Wordmark intro over the Hill Country poster. One authored moment: the name
// lands while a Chap sprints across the front ridge, then the overlay lifts.
export default function IntroSplash() {
  return (
    <div
      className="intro-splash fixed inset-0 z-[999] flex flex-col items-center justify-start pt-[14vh] overflow-hidden px-8 bg-[#F6E9CC]"
      aria-hidden="true"
    >
      <PosterArt name="hero" className="hawks-off absolute inset-0 w-full h-full">
        <RunningChap />
      </PosterArt>
      <ChapLogo className="intro-word relative mb-6 h-16 w-auto sm:h-20" title="" />
      <h1
        className="intro-word hero-h1 wordmark relative text-5xl sm:text-6xl lg:text-display text-center text-[#102047]"
      >
        ChapConnect
      </h1>

      <p
        className="intro-tag stk relative mt-6 text-lg text-westlake-red [text-shadow:1.5px_1.5px_0_#102047]"
      >
        Pride of the Hills
      </p>

    </div>
  );
}
