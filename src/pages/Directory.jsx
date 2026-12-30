import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { fadeUp, staggerDelay } from '../lib/motion';
import { RowSkeleton } from '../components/ui/Skeleton';
import { directoryProfiles, selectAll, supabase } from '../utils/supabaseClient';
import { isStudentProfile } from '../utils/studentPrivacy';
import { Search, ArrowLeft, ArrowRight, Mail, CheckCircle2 } from 'lucide-react';
import SendMessageModal from '../components/SendMessageModal';
import { isContactUnlocked } from '../utils/messageRelayStore';
import ChapLogo from '../components/ChapLogo';
import ThemeControls from '../components/ui/ThemeControls';
import { HillsFooter, JacketStripe } from '../components/hills';
import { RoadMap } from '../components/hills/motifs';

const PAGE_SIZE = 15;

export default function Directory({ session }) {
  const navigate = useNavigate();
  const [rows, setRows] = useState(null);
  const [loading, setLoading] = useState(true);
  const reduceMotion = useReducedMotion();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [messagingTarget, setMessagingTarget] = useState(null);
  // Students ask on the Ask page rather than writing to someone directly.
  const [asStudent, setAsStudent] = useState(false);
  const myId = session?.user?.id;
  useEffect(() => {
    if (!myId) return;
    supabase.from('user_profiles').select('flow_type, grad_year, post_grad_program').eq('user_id', myId).limit(1).maybeSingle()
      .then(({ data }) => setAsStudent(isStudentProfile(data)));
  }, [myId]);

  useEffect(() => {
    async function fetchDirectory() {
      setLoading(true);
      const [alumniRes, mentorsRes] = await Promise.all([
        directoryProfiles('id, user_id, name, grad_year, college, major, career, company, location, post_grad_school'),
        selectAll('mentors', 'id, name, grad_year, college, current_position, location, role, company'),
      ]);

      if (alumniRes.error) console.error('Error loading alumni:', alumniRes.error);
      if (mentorsRes.error) console.error('Error loading mentors:', mentorsRes.error);

      const merged = [
        ...(alumniRes.data || []).map(r => ({
          key: `a-${r.id || r.user_id}`,
          id: `a-${r.id || r.user_id}`,
          name: r.name,
          gradYear: r.grad_year,
          college: r.college,
          career: r.career || 'Westlake Alum',
          company: r.company,
          location: r.location,
        })),
        ...(mentorsRes.data || []).map(r => ({
          key: `m-${r.id}`,
          id: `m-${r.id}`,
          name: r.name,
          gradYear: r.grad_year,
          college: r.college,
          career: r.current_position || r.role || 'Established Alumni',
          company: r.company,
          location: r.location,
        }))
      ].filter(r => r.name).sort((a, b) => a.name.localeCompare(b.name));

      setRows(merged);
      setLoading(false);
    }
    fetchDirectory();
  }, []);

  const handleSearch = (e) => {
    setSearch(e.target.value);
    setPage(0); // jump back to the first page whenever the query changes
  };

  const q = search.trim().toLowerCase();
  const filtered = (rows || []).filter(r => !q || r.name.toLowerCase().includes(q));
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const start = safePage * PAGE_SIZE;
  const current = filtered.slice(start, start + PAGE_SIZE);

  // The current page, cut into runs by first letter like a printed register.
  // Accents are folded so Émile files under E.
  const groups = [];
  for (const r of current) {
    const first = r.name.trim().normalize('NFD').charAt(0).toUpperCase();
    const letter = /[A-Z]/.test(first) ? first : '#';
    const last = groups[groups.length - 1];
    if (last && last.letter === letter) last.rows.push(r);
    else groups.push({ letter, rows: [r] });
  }
  return (
    <div className="min-h-[100dvh] bg-canvas flex flex-col">
      {/* Masthead. The directory is the network's gazetteer, so its band
          carries the survey map of the roads round the school: tucked into
          the bottom-right corner on wide screens, clear of the title, and as
          a strip under the title on narrower ones. */}
      <header className="navy-field relative isolate overflow-hidden">
        <RoadMap ground="#102047" fit="xMaxYMax meet" className="absolute bottom-0 right-0 -z-10 hidden h-[130px] xl:h-[180px] w-full text-[#F4EEE1] opacity-50 lg:block" />
        <div className="mx-auto box-content max-w-3xl px-4 sm:px-6 lg:px-8 pt-6 pb-10 sm:pb-14">
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-on-navy-muted hover:text-on-navy transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to dashboard</span>
            </button>
            <div className="flex items-center gap-3">
              <ThemeControls />
              <ChapLogo onNavy className="h-8 w-auto" />
            </div>
          </div>
          <h1 className="mt-10 sm:mt-14 font-heading text-5xl sm:text-6xl font-semibold text-on-navy">Chap Directory</h1>
          <p className="mt-4 max-w-md text-base sm:text-lg leading-relaxed text-on-navy-muted">
            Westlake alumni, A to Z. Find someone by name and message them.
            Their email stays hidden until they reply.
          </p>
        </div>
        <RoadMap ground="#102047" className="-mt-4 block h-[104px] w-full text-[#F4EEE1] opacity-50 lg:hidden" />
      </header>
      <JacketStripe />

      <main className="w-full px-4 sm:px-6 lg:px-8 pt-10 pb-16">
        <div className="mx-auto max-w-3xl">
          <div className="mb-8">
            <label htmlFor="dir-search" className="mb-2 block text-sm font-medium text-ink-muted">Search by name</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 w-5 h-5 -translate-y-1/2 text-ink-faint" aria-hidden="true" />
              <input
                id="dir-search"
                type="search"
                value={search}
                onChange={handleSearch}
                placeholder="e.g. Priya Shah"
                autoComplete="off"
                className="input pl-11"
              />
            </div>
          </div>

          {loading ? (
            <div className="bg-surface border border-rule overflow-hidden divide-y divide-rule panel" aria-busy="true" aria-label="Loading the directory">
              {[0, 1, 2, 3, 4, 5].map(i => <RowSkeleton key={i} />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-surface border border-rule px-6 py-10 text-center panel">
              {rows && rows.length === 0 ? (
                <p className="text-ink-muted">The directory is empty for now. Chaps appear here once they finish signing up.</p>
              ) : (
                <p className="text-ink-muted">
                  No Chaps named “{search.trim()}”. Check the spelling, or try just a first or last name.
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="bg-surface border border-rule overflow-hidden panel">
                {groups.map((g, gi) => (
                  <section key={`${g.letter}-${gi}`} aria-labelledby={`dir-letter-${gi}`} className={gi ? 'border-t border-rule' : ''}>
                    <h2 id={`dir-letter-${gi}`} className="bg-sunken px-4 sm:px-6 py-1.5 font-heading text-lg font-semibold leading-tight text-ink">
                      {g.letter}
                    </h2>
                    <ul className="divide-y divide-rule">
                      {g.rows.map((r) => {
                        const currentUserId = session?.user?.id || 'local_user';
                        const unlocked = isContactUnlocked(currentUserId, r.id);
                        const place = [r.college, r.location].filter(Boolean);

                        return (
                          <motion.li
                            key={r.key}
                            variants={fadeUp}
                            custom={staggerDelay(current.indexOf(r), 0.03)}
                            initial={reduceMotion ? false : 'hidden'}
                            animate="show"
                            className="grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_auto] items-center gap-x-4 px-4 sm:px-6 py-3.5"
                          >
                            <div className="min-w-0">
                              <p className="flex flex-wrap items-baseline gap-x-2">
                                <span className="font-semibold text-ink">{r.name}</span>
                                {r.gradYear && (
                                  <span className="text-xs font-medium text-heritage tabular">
                                    <span aria-hidden="true">’{String(r.gradYear).slice(-2)}</span>
                                    <span className="sr-only">Class of {r.gradYear}</span>
                                  </span>
                                )}
                                {unlocked && (
                                  <span className="inline-flex items-center gap-1 text-xs font-medium text-good">
                                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Replied
                                  </span>
                                )}
                              </p>
                              <p className="mt-0.5 text-sm text-ink-muted">{r.career}</p>
                              {place.length > 0 && <p className="mt-0.5 text-sm text-ink-muted sm:hidden">{place.join(', ')}</p>}
                            </div>
                            <div className="hidden min-w-0 text-sm sm:block">
                              {r.college && <p className="truncate text-ink">{r.college}</p>}
                              {r.location && <p className="truncate text-ink-muted">{r.location}</p>}
                            </div>
                            <button
                              type="button"
                              onClick={() => setMessagingTarget(r)}
                              aria-label={`Message ${r.name}`}
                              className="btn btn-ghost btn-sm max-sm:h-11 text-action-text hover:bg-sunken hover:text-action-hover"
                            >
                              <Mail className="w-4 h-4" aria-hidden="true" />
                              <span>Message</span>
                            </button>
                          </motion.li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
              </div>

              {pageCount > 1 ? (
                <nav aria-label="Directory pages" className="mt-6 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setPage(p => Math.max(0, p - 1))}
                    disabled={safePage === 0}
                    className="btn btn-secondary max-sm:h-11"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Previous</span>
                  </button>
                  <p className="text-sm text-ink-muted tabular">
                    {start + 1}–{Math.min(start + PAGE_SIZE, filtered.length)} of {filtered.length}
                  </p>
                  <button
                    type="button"
                    onClick={() => setPage(p => Math.min(pageCount - 1, p + 1))}
                    disabled={safePage >= pageCount - 1}
                    className="btn btn-primary max-sm:h-11"
                  >
                    <span>Next</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </nav>
              ) : (
                <p className="mt-4 text-sm text-ink-muted">{filtered.length === 1 ? '1 Chap' : `${filtered.length} Chaps`}</p>
              )}

              {/* Always mounted so the dialog can animate out after it's closed. */}
              <SendMessageModal
                isOpen={Boolean(messagingTarget)}
                onClose={() => setMessagingTarget(null)}
                recipient={messagingTarget}
                asStudent={asStudent}
                currentUser={session}
                defaultSubject={`Hello from ${session?.user?.user_metadata?.full_name || 'a fellow Chap'}`}
                defaultBody={`Hi ${messagingTarget?.name ? messagingTarget.name.split(' ')[0] : 'there'},\n\nI found you in the ChapConnect directory and wanted to say hello. I'd love to hear what you've been up to since Westlake.`}
              />
            </>
          )}
        </div>
      </main>
      <HillsFooter inner="max-w-3xl box-content px-4 sm:px-6 lg:px-8" />
    </div>
  );
}
