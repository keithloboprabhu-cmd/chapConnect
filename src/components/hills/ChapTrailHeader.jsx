import { PosterArt, ClassPatch, Diamond } from './index';
import { trailStops, sharedStops } from './trail';

/**
 * Top of a Chap card. Name and role, then three short facts side by side:
 * Westlake, college, and what they do now. When `threads` are given, the
 * college and work you share are red with a red diamond (Westlake is shared
 * by everyone, so it isn't marked). Without threads, or on your own card,
 * nothing is marked. With `onOpen`, the name is a button that opens their
 * full profile.
 */
export default function ChapTrailHeader({ candidate: c, threads, headingLevel = 3, extra, self = false, onOpen }) {
  const compare = Array.isArray(threads) && !self;
  const stops = trailStops(c, compare ? sharedStops(threads) : null);
  const H = `h${headingLevel}`;
  const role = [c.primaryCareer, c.company].filter(Boolean).join(' at ');

  return (
    <>
      <div className="relative">
        <PosterArt name="divider" className="w-full h-[46px]" />
        {c.gradYear && <div className="trail-patch absolute right-4 -bottom-[34px]"><ClassPatch year={c.gradYear} size={56} /></div>}
      </div>
      <div className="px-5 pt-3 pr-[84px]">
        <H className="m-0 text-[21px] leading-tight text-ink break-words">
          {onOpen
            ? <button type="button" onClick={onOpen} aria-haspopup="dialog" className="cursor-pointer text-left underline-offset-4 decoration-2 hover:underline break-words">{c.name}</button>
            : c.name}
        </H>
        {(role || c.location) && <p className="m-0 mt-0.5 text-[15px] text-ink-muted">{role || c.location}</p>}
        {extra}
      </div>

      <ol className="m-0 mt-4 mx-4 p-0 list-none grid" style={{ gridTemplateColumns: `repeat(${stops.length}, minmax(0, 1fr))` }}>
        {stops.map((s, i) => {
          const same = compare && s.shared && i > 0;
          return (
            <li key={i} className="min-w-0 px-2 first:pl-1 border-l border-rule first:border-l-0">
              <span className="sign block text-[12px] font-semibold text-ink-muted">{s.kind}</span>
              <span className={`flex items-start gap-1.5 text-[14px] font-bold leading-tight ${same ? 'text-action-text' : 'text-ink'}`} title={s.full || s.label}>
                {same && <span className="trail-stop shrink-0 mt-[2px]" style={{ '--i': i }}><Diamond className="trail-diamond" /></span>}
                <span className="min-w-0 line-clamp-2 hyphens-auto break-words">{s.label}</span>
              </span>
              {same && <span className="sr-only">Shared with you.</span>}
              {/* Columns are narrow, so long single words (Astrophysics) hyphenate rather than clip. */}
              {s.sub && <span className="block text-[12.5px] leading-snug text-ink-muted line-clamp-2 hyphens-auto break-words">{s.sub}</span>}
            </li>
          );
        })}
      </ol>
    </>
  );
}
