import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { fadeUp, staggerDelay } from '../lib/motion';
import { ArrowRight, Check, FolderHeart, Link2, Mail, UserPen } from 'lucide-react';
import ChapTrailHeader from './hills/ChapTrailHeader';
import { Diamond } from './hills';
import { trailVerdict } from './hills/trail';

// The Home tab's main column: alumni most like you, so the
// network reads as alum-to-alum as much as student-to-alum. Fed by the same
// findAlumniMatches results the Directory tab shows.

// The grid always shows at least two rows (6 cells at three columns). Real
// matches come first; open cells take action tiles, and the last tile spans
// to the end of its row so the grid never has a hole.
const MIN_CELLS = 6;
const XL_SPAN = { 1: '', 2: 'xl:col-span-2', 3: 'xl:col-span-3' };
const SM_SPAN = { 1: '', 2: 'sm:col-span-2' };

export default function SimilarChaps({ matches = [], onMessage, onView, onSeeAll, onEditProfile, limit = 6, title = 'Alumni like you', intro = 'Each card shows high school, college and job. A red diamond marks something you have in common.' }) {
  const reduce = useReducedMotion();
  const [copied, setCopied] = useState(false);
  const shown = matches.slice(0, limit);

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked (permissions, non-secure origin): show the link to copy by hand.
      window.prompt('Copy this link to invite a classmate:', window.location.origin);
    }
  };

  const tiles = [
    { key: 'profile', Icon: UserPen, title: 'Find more Chaps', body: 'Your college, major, field and city drive who shows up here.', cta: 'Update your profile', onClick: onEditProfile },
    { key: 'invite', Icon: copied ? Check : Link2, title: 'Invite a classmate', body: "Know a Chap who isn't here yet? Send them the link.", cta: copied ? 'Link copied' : 'Copy invite link', onClick: copyInvite },
    { key: 'directory', Icon: FolderHeart, title: 'Browse the directory', body: 'Search every Chap by college, company, class or city.', cta: 'Open the directory', onClick: onSeeAll },
  ].slice(0, Math.max(0, MIN_CELLS - shown.length));
  const total = shown.length + tiles.length;
  const xlRem = total % 3 === 0 ? 0 : 3 - (total % 3);
  const smRem = total % 2;

  return (
    <section aria-labelledby="similar-chaps-title">
      <div className="flex flex-wrap items-end justify-between gap-4 px-1 pb-3.5">
        <div>
          <h2 id="similar-chaps-title" className="font-heading text-[30px] leading-tight text-ink">
            {title}
          </h2>
          <p className="mt-1 text-ink-muted"><Diamond className="mr-1.5 -mt-0.5 align-middle" />{intro}</p>
        </div>
        {matches.length > 0 && (
          <button
            type="button"
            onClick={onSeeAll}
            className="shrink-0 flex items-center gap-1.5 min-h-11 font-bold text-ink underline underline-offset-4 cursor-pointer"
          >
            <span>See all {matches.length} in Find</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {(
        <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((m, idx) => {
            const c = m.candidate;
            const verdict = trailVerdict(m.threads || []);
            return (
              <motion.li
                key={c.id || idx}
                variants={fadeUp}
                custom={staggerDelay(idx % 3)}
                initial={reduce ? false : 'hidden'}
                whileInView="show"
                viewport={{ once: true, amount: 0.2 }}
                className="chap-card blk cut flex flex-col overflow-hidden pb-5"
              >
                <ChapTrailHeader candidate={c} threads={m.threads || []} onOpen={onView ? () => onView(m) : undefined} />
                <div className="px-5 mt-3 flex flex-1 flex-col gap-3">
                  {verdict && (
                    <p className="cross-note m-0 flex items-start gap-2.5 px-3 py-2.5 text-[15px] text-ink">
                      <Diamond className="mt-1.5" />
                      <span className="min-w-0">{verdict}</span>
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => onMessage(m)}
                    className="btn btn-secondary mt-auto self-start"
                  >
                    <Mail className="w-4 h-4" strokeWidth={1.75} />
                    <span>Message {c.name.split(' ')[0]}</span>
                  </button>
                </div>
              </motion.li>
            );
          })}
          {tiles.map((t, i) => {
            const last = i === tiles.length - 1;
            return (
              <motion.li
                key={t.key}
                variants={fadeUp}
                custom={staggerDelay((shown.length + i) % 3)}
                initial={reduce ? false : 'hidden'}
                whileInView="show"
                viewport={{ once: true, amount: 0.2 }}
                className={`blk flex flex-col p-5 ${last ? `${XL_SPAN[1 + xlRem]} ${SM_SPAN[1 + smRem]}` : ''}`}
              >
                <t.Icon className="w-5 h-5 text-heritage" strokeWidth={1.75} aria-hidden="true" />
                <p className="mt-3 font-semibold text-ink">{t.title}</p>
                <p className="mt-1 text-sm text-ink-muted">{t.body}</p>
                <button
                  type="button"
                  onClick={t.onClick}
                  aria-live={t.key === 'invite' ? 'polite' : undefined}
                  className="mt-auto pt-3 self-start text-sm font-medium text-action-text hover:underline cursor-pointer"
                >
                  {t.cta}
                </button>
              </motion.li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
