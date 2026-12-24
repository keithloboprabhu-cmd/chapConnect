import ChapAvatar from './ChapAvatar';
import AnimatedNumber from './motion/AnimatedNumber';
import { Stagger, StaggerItem } from './motion/Stagger';

import { CIRCLES, inCircle } from '../utils/circles';

// `listClassName` sets the grid, so a narrow side column can ask for two
// columns at every width.
export default function Circles({ matches = [], me = {}, onOpen, className = '', listClassName = 'grid gap-4 grid-cols-2 xl:grid-cols-4' }) {
  const circles = CIRCLES
    .map(circle => ({ ...circle, members: matches.filter(m => inCircle(m, circle.key)) }))
    .filter(circle => circle.members.length > 0);
  if (circles.length === 0) return null;

  return (
    <section aria-labelledby="circles-title" className={className}>
      <h2 id="circles-title" className="font-heading text-2xl text-ink mb-4">
        Your Chaps Nest
      </h2>
      <Stagger as="ul" inView className={listClassName}>
        {circles.map(({ key, label, note, members }) => (
          <StaggerItem as="li" key={key}>
            <button
              type="button"
              onClick={() => onOpen(key)}
              className="lift group flex h-full w-full flex-col items-start gap-3 blk cut p-4 text-left cursor-pointer"
            >
              <span className="flex items-baseline gap-2">
                <span className="wordmark text-3xl leading-none text-heritage tabular"><AnimatedNumber value={members.length} /></span>
                <span className="text-sm text-ink-muted">{members.length === 1 ? 'Chap' : 'Chaps'}</span>
              </span>
              <span className="min-w-0 max-w-full">
                <span className="block truncate font-semibold text-ink group-hover:text-action-text transition-colors">
                  {label(members[0].candidate, me)}
                </span>
                <span className="block text-sm text-ink-muted">{note}</span>
              </span>
              <span className="avatar-stack mt-auto flex -space-x-2" aria-hidden="true">
                {members.slice(0, 5).map((m, i) => (
                  <ChapAvatar key={m.candidate.id || i} avatar={m.candidate.avatar} seed={m.candidate.id || m.candidate.name} size={28} className="border-2 border-surface" />
                ))}
              </span>
            </button>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}
