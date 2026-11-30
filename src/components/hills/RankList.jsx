import { ArrowRight } from 'lucide-react';
import GrowBar from '../motion/GrowBar';
import Reveal from '../motion/Reveal';

/**
 * A short ranked list with bars: "Colleges Westlake grads chose", "Where
 * Chaps work". Each row opens Find filtered to that value. The bar length is
 * the count relative to the top row, so the list reads at a glance.
 */
export default function RankList({ id, title, intro, rows = [], unit = 'Chap', onPick, onMore, moreLabel }) {
  if (rows.length === 0) return null;
  const max = rows[0][1];
  return (
    <Reveal as="section" aria-labelledby={id} className="blk cut p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id={id} className="font-heading text-[24px] leading-tight text-ink m-0">{title}</h2>
          {intro && <p className="m-0 mt-1 text-ink-muted">{intro}</p>}
        </div>
        {onMore && (
          <button type="button" onClick={onMore} className="shrink-0 flex items-center gap-1.5 min-h-11 font-bold text-ink underline underline-offset-4 cursor-pointer">
            <span>{moreLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
      <ol className="m-0 mt-4 p-0 list-none grid gap-x-8 sm:grid-cols-2">
        {rows.map(([label, n], i) => (
          <li key={label} className="border-t border-rule first:border-t-0 sm:[&:nth-child(2)]:border-t-0">
            <button
              type="button"
              onClick={() => onPick(label)}
              className="group w-full min-h-12 py-2.5 text-left cursor-pointer"
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="font-bold text-ink truncate group-hover:underline underline-offset-4">{label}</span>
                <span className="sign shrink-0 text-[15px] text-ink-muted">{n} {n === 1 ? unit : `${unit}s`}</span>
              </span>
              <span className="mt-1.5 block h-[5px] bg-sunken" aria-hidden="true">
                <GrowBar as="span" index={i} fraction={Math.max(0.08, n / max)} className="block h-full bg-westlake-red" />
              </span>
            </button>
          </li>
        ))}
      </ol>
    </Reveal>
  );
}
