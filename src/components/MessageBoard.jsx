import { useState, useEffect, useRef } from 'react';
import { Sticker } from './hills';
import { PostageStamp } from './hills/motifs';
import { AnimatePresence, motion, useReducedMotion, useScroll } from 'framer-motion';
import { fadeUp, listItem, spring, staggerDelay } from '../lib/motion';
import { ArrowRight, Pin, ExternalLink, X } from 'lucide-react';
import { getBoardPosts, initMessageBoard } from '../utils/messageBoardStore';
import { artFor } from '../utils/newsArt';
import ChapEmpty from './ChapEmpty';
import Dialog from './ui/Dialog';
import SegmentedControl from './ui/SegmentedControl';

const CATEGORIES = ['All', 'Alumni Magazine', 'Spotlight', 'Events', 'Campus News'];
// How each filter reads in its empty state: "No events yet", not "No events stories yet".
const EMPTY_NAME = { All: 'stories', 'Alumni Magazine': 'magazine issues', Spotlight: 'spotlights', Events: 'events', 'Campus News': 'campus news' };


// Category and date on one line, above a headline.
function Kicker({ post }) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      <span className="font-semibold text-heritage">{post.category}</span>
      <span className="text-ink-faint">{post.date}</span>
      {post.pinned && (
        <span className="flex items-center gap-1 font-medium text-ink-muted">
          <Pin className="w-3 h-3 fill-current text-action-text" /> Pinned
        </span>
      )}
    </p>
  );
}

export default function MessageBoard() {
  const reduce = useReducedMotion();
  const [posts, setPosts] = useState([]);
  const [ready, setReady] = useState(false);
  const [selectedCat, setSelectedCat] = useState('All');
  const [activeStory, setActiveStory] = useState(null);

  useEffect(() => {
    initMessageBoard().then(() => {
      setPosts(getBoardPosts());
      setReady(true);
    });
  }, []);

  // The dialog finishes animating out after activeStory is cleared, so keep the
  // last story to draw during that exit. (Escape is handled by the Dialog.)
  const [shownStory, setShownStory] = useState(null);
  if (activeStory && activeStory !== shownStory) setShownStory(activeStory);

  const filtered = selectedCat === 'All'
    ? posts
    : posts.filter(p => p.category === selectedCat);

  // The pinned story leads; otherwise the newest one does.
  const lead = filtered.find(p => p.pinned) || filtered[0];
  const rest = filtered.filter(p => p !== lead);

  const enter = (i) => ({
    variants: fadeUp,
    custom: staggerDelay(i),
    initial: reduce ? false : 'hidden',
    animate: 'show',
  });

  return (
    <div className="space-y-6 tab-in">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        {/* The site's one "Greetings from" postcard moment. */}
        <div className="flex items-center gap-4 sm:gap-5">
          <PostageStamp className="w-[72px] sm:w-[96px] text-ink" />
          <div>
            <Sticker tone="flat" className="block text-[15px] text-heritage!">Greetings from West Lake Hills</Sticker>
            <h2 className="mt-1 font-heading text-3xl sm:text-4xl text-ink">
              Alumni News
            </h2>
            <p className="mt-2 text-ink-muted">Magazine issues, alumni spotlights, events and campus news.</p>
          </div>
        </div>

{/* Topics are only worth filtering once there's more than one. */}
        {new Set(posts.map(p => p.category)).size > 1 && <SegmentedControl
          look="chips"
          label="Filter by topic"
          value={selectedCat}
          onChange={setSelectedCat}
          options={CATEGORIES.map(cat => ({ value: cat, label: cat }))}
        />}
      </div>

      {lead && (
        <motion.article
          key={lead.id}
          {...enter(0)}
          className="stripe-hover group relative grid overflow-hidden blk cut md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"
        >
          <div className="aspect-[16/10] md:aspect-auto md:min-h-80 overflow-hidden bg-sunken">
            <img
              src={artFor(lead)}
              alt=""
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          </div>
          <div className="flex flex-col justify-center gap-4 p-6 sm:p-8">
            <Kicker post={lead} />
            <h3 className="font-heading text-2xl sm:text-3xl text-ink leading-tight">
              <button
                type="button"
                onClick={() => setActiveStory(lead)}
                className="text-left cursor-pointer after:absolute after:inset-0 focus-visible:outline-none"
              >
                {lead.title}
              </button>
            </h3>
            <p className="text-ink-muted leading-relaxed line-clamp-3">{lead.summary || lead.content}</p>
            <div className="flex items-center justify-between gap-4 pt-1">
              <span className="text-sm text-ink-faint">{lead.author}</span>
              <span className="flex items-center gap-1.5 text-sm font-medium text-ink group-hover:text-action-text transition-colors">
                Read full story <ArrowRight className="w-4 h-4" />
              </span>
            </div>
          </div>
        </motion.article>
      )}

      {rest.length > 0 && (
        // Switching topics reflows the grid: stories that stay glide over,
        // ones that leave fade out of the flow, new ones rise in.
        <div className="relative grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
          {rest.map((post, idx) => (
            <motion.article
              key={post.id}
              layout="position"
              transition={{ layout: spring.soft }}
              variants={listItem}
              custom={staggerDelay(idx + 1)}
              initial={reduce ? false : 'hidden'}
              animate="show"
              exit="exit"
              className="stripe-hover group relative flex flex-col overflow-hidden blk cut"
            >
              <div className="aspect-[16/9] overflow-hidden bg-sunken">
                <img
                  src={artFor(post)}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex flex-1 flex-col gap-2 p-5">
                <Kicker post={post} />
                <h3 className="font-heading text-lg text-ink leading-snug line-clamp-2">
                  <button
                    type="button"
                    onClick={() => setActiveStory(post)}
                    className="text-left cursor-pointer after:absolute after:inset-0 focus-visible:outline-none"
                  >
                    {post.title}
                  </button>
                </h3>
                <p className="text-sm text-ink-muted leading-relaxed line-clamp-2">{post.summary || post.content}</p>
                <p className="mt-auto pt-2 text-xs text-ink-faint">{post.author}</p>
              </div>
            </motion.article>
          ))}
          </AnimatePresence>
        </div>
      )}

      {ready && filtered.length === 0 && (
        <ChapEmpty
          avatar="red:scholar"
          title={`No ${EMPTY_NAME[selectedCat] || 'stories'} yet`}
          action={selectedCat === 'All' ? <a href="https://eaneseducationfoundation.org/alumni/" target="_blank" rel="noreferrer" className="btn btn-secondary">Alumni Association site <ExternalLink className="w-4 h-4" aria-hidden="true" /><span className="sr-only">(opens in a new tab)</span></a> : <button type="button" onClick={() => setSelectedCat('All')} className="btn btn-secondary">Show all stories</button>}
        >
          {selectedCat === 'All' ? 'Alumni news will be here once the first story is posted. For now, the Westlake Alumni Association has reunions and class news.' : 'New ones show up here as they\'re posted. See all stories in the meantime.'}
        </ChapEmpty>
      )}

      {/* Full story. The dialog stays mounted so it can animate out. */}
      <Dialog
        open={Boolean(activeStory)}
        onClose={() => setActiveStory(null)}
        labelledBy="story-title"
        overlayClassName="bg-navy-950/70 backdrop-blur-xs"
        className="blk cut w-full max-w-2xl shadow-2xl relative"
      >
        {shownStory && <Story story={shownStory} onClose={() => setActiveStory(null)} />}
      </Dialog>
    </div>
  );
}

// The open story. Its own scroll area, so the reading bar along the top can
// follow how far down you are (pattern: a scroll-linked progress bar).
function Story({ story, onClose }) {
  const scroller = useRef(null);
  const { scrollYProgress } = useScroll({ container: scroller });
  return (
    <>
      <motion.div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 z-10 h-1 origin-left bg-westlake-red"
        style={{ scaleX: scrollYProgress }}
      />
      <div ref={scroller} className="max-h-[85vh] overflow-y-auto">
        <div className="aspect-[16/7] overflow-hidden bg-sunken">
          <img src={artFor(story)} alt="" className="h-full w-full object-cover" />
        </div>
        <button
          onClick={() => onClose()}
          aria-label="Close story"
          className="btn btn-secondary btn-sm btn-icon absolute top-3 right-3"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6 sm:p-8">
          <Kicker post={story} />
          <h2 id="story-title" className="font-heading text-2xl sm:text-3xl text-ink tracking-tight mt-2 leading-tight">
            {story.title}
          </h2>
          <p className="mt-2 text-sm text-ink-faint">By {story.author}</p>

          <div className="mt-6 space-y-4 text-base text-ink leading-relaxed whitespace-pre-line">
            {story.content}
          </div>

          {story.linkUrl && (
            <div className="mt-6 pt-4 border-t border-rule flex items-center justify-between gap-4">
              <span className="text-sm text-ink-faint">Linked resource available:</span>
              <a
                href={story.linkUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-action-text hover:underline"
              >
                <span>Read the full story</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
