# Motion report

What the two motion passes built, how they were checked, and the calls I made without asking. The first pass laid down the motion system and the everyday animations. The second added themed moments and hover details; it has [its own section](#second-pass-themed-motion) below. The audit, principles and sources are in `MOTION_PLAN.md`.

Nothing is committed and no branch was created. Nothing was installed: every pattern was rebuilt with framer-motion and the app's own styles. The working tree also holds the earlier, uncommitted per-group Home work, so some files below carry both.

## Summary

- **Build:** `npm run build` passes.
- **Lint:** neither pass added a problem. Lint was already failing before this work: 58 errors then, 51 now. The first pass removed six (unused imports and an effect in files it rewrote); another session's edit removed one more.
- **Lighthouse:** no regression from either pass. See [Lighthouse](#lighthouse) for the first pass and [Lighthouse and bundle](#lighthouse-and-bundle) for the second. CLS stayed at or below 0.002 on every run.
- **Reduced motion:** nothing starts hidden and nothing moves. The second pass was checked by reading the code; see [How it was checked](#how-it-was-checked).
- **Phones:** no sideways scroll on any tab at 375px; parallax is off.

## Second pass: themed motion

You asked for more motion that feels made for Westlake. Each new piece comes from something already in the design: the trail from Westlake to college to now, the letterman jacket stripe and class patch, the red diamonds that mark shared threads, and the bluebonnets in the poster art. Hover effects run only on devices with a mouse, and everything in this pass is off under reduced motion.

### What's new, by screen

**Home**
- A hiker walks the dashed trail on the hero poster, from Westlake to college to now. It pauses at each red blaze, and each trail sign lights up as the hiker reaches it. A short cream trail follows it, and it fades out at the end. It plays once, after the intro splash lifts, on screens 1024px and wider. On narrower screens the signs light in order as before.
- A breeze runs through the bluebonnets from left to right once the splash has lifted, on screens 768px and wider. Welcome gets the same breeze.
- The jacket stripe knits in band by band, cream, red, cream, the first time it comes into view.

**Chap cards** (Home suggestions and Find results)
- Pointing at a card walks its trail: each stop hops in turn, a shared diamond turns a quarter as it hops, and the class patch tips up as if tapped.

**Across the app**
- Sticker buttons rise off their edge on hover, then sink onto it when pressed. The navy button's edge is red.
- Cards that open something (Groups, Circles, News and the Ask a Chap tile) draw a red varsity stripe along their bottom edge on hover.
- Avatar stacks in Circles and Groups fan out and lift in a wave, so you can see who's in them.
- Icons move the way their meaning moves. Send lifts off up and to the right. Plus and close turn a quarter. Refresh turns half a circle. A back arrow nudges back, search tilts, a map pin hops and a star turns one point.
- The theme toggle sets the sun behind a small ridge and brings the moon up, and the reverse when switching back. On hover the sun's rays turn and the moon rocks.
- Empty states: the Chap tilts its head once as it arrives.

**Celebrations.** A burst of ten red diamonds, under 0.6s, that ignores the pointer:
- joining a group (from the Join button);
- sending a message (around the check);
- answering a question in Ask a Chap (around the check);
- arriving at "Your match".

**Find**
- The result count rolls digit by digit, like the stadium scoreboard. Only the digits that change move, the ones place first. It rolls up when the count rises and down when it falls.
- Paths: the trails out to each field draw one after another and their end dots pop in. The ranked gold trails draw in rank order, then their rank badges pop in. Choosing a field raises its flag.

**Match**
- The spinner is now a short climb with one blaze for each of the four steps. As each step begins, the walker moves up to the next blaze and the trail behind it turns red. While it waits it bobs gently, so a slow answer never looks frozen. The four status lines moved into one list, so the loader and the text can't disagree about the step count.

**Footer:** the bluebonnet ground gets a gust when it scrolls into view and again when a mouse moves onto it. The cast-stone plaque catches the light once as the pointer arrives.

### New pieces

| Piece | What it does | Used in |
|---|---|---|
| `src/lib/trailPath.js` | Measures an SVG path with plain math, no DOM reads, so something can move along it at an even pace | Hero hiker, match loader |
| `src/lib/intro.js` | `afterIntro(cb)` waits for the intro splash to finish lifting. It reads the splash's own CSS animation instead of copying its timing, so it keeps up if the splash changes. | Hero hiker and signs, breeze on load |
| `motion/DiamondBurst.jsx` | The red-diamond burst. Renders nothing under reduced motion. | Groups, message dialog, Ask a Chap, Match |
| `motion/TrailLoader.jsx` | The match loader. Decorative; the status line beside it says the same thing in words. | Match |
| `hills/breeze.js` | Wraps each flower in the poster art so it can sway around the base of its stem, then plays a gust with the Web Animations API. Nothing is left on the elements afterwards. The wrapping only happens where a gust can play. | Welcome and Home posters, footer |
| `motion/RollingNumber.jsx` | Rewritten to roll per digit. Screen readers get the plain number once. | Find result count |

The hover details are plain CSS at the end of `src/index.css`, under "Themed hover and celebration motion", so each component only needed a class name.

### A fix to the first pass

On the first page you opened, entrances never played. `AnimatePresence initial={false}` in `App.jsx` tells the first page to skip its opening animation, and framer-motion passes that on to every animated element mounted inside that page later, not only the page itself. So scroll reveals showed their content with no reveal, and one-shot entrances jumped to their end. The Dashboard's tabs all live on one page, so opening the app straight to the Dashboard skipped them on every tab until you moved to another page. Animations inside their own `AnimatePresence`, such as dialogs and Find results, were not affected. No content was ever hidden, which is why the first pass's checks didn't catch it.

Now only the route wrapper skips its animation on the first page. The splash still covers that page's arrival, and everything inside it animates as designed.

So the first pass's own Lighthouse runs played less motion on load than the site does now. The second-pass runs below are the first with every entrance playing.

### Judgment calls

- **Two moments run longer than 0.8s.** The hiker walks for 1.3s, and a breeze takes about 1.5s to cross the poster and settle. Both play once, never block anything and count as ambient moments under the brief's exception. Bursts, hovers and loader steps all stay under 0.8s.
- **Screen-size limits.** The hiker needs 1024px or wider. Below that the poster is cropped and the trail is too small to follow. The breeze on load needs 768px or wider, because on phones the flowers are tiny and the gust isn't worth the battery.
- **One more paint exception.** The button lift changes the offset shadow along with a 1px move, the same way the press already did. Everything else moves with transform and opacity.
- **Skipped:**
  - Slapping the stickers on: they're plain text with no sticker shape to animate.
  - Swinging the hero trail signs on hover: the hero text sits over the poster and takes the pointer, so the signs can't be hovered.
  - A breeze on the Paths map: the map is something you read closely, and moving flowers would get in the way.
  - Avatars sliding into the stack when you join, an arrow nudge on the ranked lists, dimming the other CRM bars on hover and a flip on the Chap picker: each added motion without telling you anything new.
- **Copy:** the Match intro read "Reach out. the message on the right is yours to send." On phones the message isn't on the right, and the sentence had a typo. It now reads "Reach out: the first message is written for you to edit and send."

### How it was checked

- **Build** passes. **Lint:** nothing new, checked message by message against the end of the first pass. It's at 51 errors, down from 52; the one that went away was an unused import in `IntroSplash.jsx`, removed by the other session.
- **In the browser** (dev server):
  - full load of Home: the splash lifts, then the breeze, then the hiker walks while the signs light in step;
  - the flowers sway around the base of the stem (checked by measuring their bounding boxes mid-gust);
  - both jacket stripes knit, on load and on scroll;
  - card hover, with forced hover states: the stops hop in order and the patch tips;
  - the avatar wave's per-avatar delays;
  - the Join burst and the message burst;
  - the result count rolling from 73 to 16 with the plain number for screen readers;
  - the Paths flag and gold trails, the match loader at every step, and the theme toggle both ways.
- **Every new CSS selector** parses in the browser.
- **Test data:** joining a group and sending a message wrote to local storage, and both were rolled back.

Not checked:
- **The answer burst in Ask a Chap:** the test profile has no questions to answer. It's the same component as the Join and message bursts, which were checked.
- **The match loader in the real flow:** matchmaking returned "No match right now" for the test profile, so the loader was checked on its own, step by step.
- **Reduced motion at runtime:** checked by reading the code only. The first pass faked the setting by editing `main.jsx`, but another session was working in the same files during this pass and that edit would have reloaded its pages. Every new piece checks `useReducedMotion()` or sits inside a `prefers-reduced-motion: no-preference` query, and the breeze checks the setting before it starts.
- **Full frame rate:** as in the first pass, the browser pane throttles animation while hidden.

### Lighthouse and bundle

Another session rebuilt `dist/` twice during my first set of runs, so those runs measured three different bundles. I threw them out. Instead, I built fixed snapshots of the working tree into scratch folders, served each with `vite preview` on its own port and alternated the runs, so machine load hit each build equally. Three runs each:

- **A:** the working tree as it stands, including the other session's work.
- **B:** the same tree with this pass's load-time motion off: the presence fix reverted, no breeze, no hiker.
- **C:** A without the intro splash's second copy of the hero art and the running Chap inside it (the other session's work). Mobile only.

| Page | Preset | A: now | B: second pass off | C: no splash poster |
|---|---|---|---|---|
| `/` Welcome | Mobile | 80 / 68 / 75, **75** (TBT 136 ms) | 76 / 71 / 82, **76** (TBT 114 ms) | 73 / 71 / 81, **73** (TBT 70 ms) |
| `/` Welcome | Desktop | 96 / 95 / 96, **96** | 95 / 96 / 95, **95** | |
| `/dashboard` | Desktop | 94 / 94 / 94, **94** | 91 / 95 / 94, **94** | |

CLS stayed at or below 0.002 in every run.

- **This pass has no measurable effect on the score.** A and B are within a point of each other on every row.
- **Mobile Welcome does a little more work.** A's median main-thread time was 2.6s against B's 2.0s, for about 20 ms more blocking time. One part of that could go at no cost: the bluebonnet wrappers in the hero art, which phones never use. The art is now wrapped only where a gust can play (768px and wider, motion allowed), so phones get the plain markup again. I didn't re-run Lighthouse after that change.
- **The splash's second poster (C) costs more than this pass:** about 1s of main-thread work and 66 ms of blocking time on mobile, though the score stays within noise. Worth a look by whoever owns the splash.
- **Mobile Welcome is below the first pass's 83 in all three builds,** so the drop isn't from this pass. The other session's changes are in all three, and machine load differed between the two sets of runs, so I can't pin it down further.

**Bundle,** as built now: JavaScript is 1,269 kB before compression and 382.8 kB compressed; CSS is 82.6 kB (16.9 kB compressed). Since the first pass, that's +13 kB of JavaScript (+10.7 kB compressed) and +4 kB of CSS. Some of it is the other session's work.

### Another session in the same files

Another session was editing this checkout during this pass. Its changes touched `App.jsx`, `IntroSplash.jsx`, `RunningChap.jsx` (new), `SchemeToggle.jsx`, `WelcomeScreen.jsx`, `hills/index.jsx`, `index.css`, the art build script and `src/art/hillsArt.js`. In the shared files I made only targeted edits and reverted none of its work. Its changes are in the build, lint and Lighthouse numbers too.

## Components added

| Component | What it does | Pattern source | Used in |
|---|---|---|---|
| `src/lib/motion.js` | Shared tokens: durations (0.15 / 0.3 / 0.6s, 0.8s for counts), ease-out `[0.22, 1, 0.36, 1]`, two no-bounce springs, transitions, a capped stagger, and variants (`fadeUp`, `fadeIn`, `fadeOnly`, `scaleIn`, `stagger`, `listItem`, `overlay`, `dialog`, `drawer`, `popover`, `slide`). `src/index.css` mirrors the timings as `--dur-*` and `--ease-*` variables for CSS transitions. | Animate UI principles, https://animate-ui.com/docs | Every animated component |
| `motion/Reveal.jsx` | Fades and lifts content in once, when it scrolls into view | Magic UI Blur Fade, https://magicui.design/docs/components/blur-fade (without the blur); Motion Primitives In View, https://21st.dev/@ibelick/components/in-view.md | Home: college and company lists, "Most common path" card |
| `motion/Stagger.jsx` | `Stagger` and `StaggerItem`: children enter one after another, on mount or in view | Motion Primitives In View (above) | Home hero text, Circles, empty states |
| `motion/AnimatedNumber.jsx` | Counts up to a value once in view. Reserves the final width so nothing shifts, and screen readers get the final value. | Magic UI Number Ticker, https://magicui.design/docs/components/number-ticker; React Bits Count Up, https://reactbits.dev/text-animations/count-up | CRM overview figures, Circles member counts |
| `motion/RollingNumber.jsx` | A count that rolls when it changes. The second pass split it per digit, like a scoreboard: see below. | Motion Primitives Sliding Number, https://21st.dev/@ibelick/components/sliding-number.md | Find result count |
| `motion/SuccessCheck.jsx` | The ring settles, then the tick draws itself | Custom (SVG `pathLength`) | Message sent, question sent, "You answered", profile saved (banner and button) |
| `motion/GrowBar.jsx` | A chart bar laid out at its final size that grows from its baseline with `scaleX` or `scaleY` the first time it's seen | Custom | CRM charts (by year, by month, campaigns, top donors), Home lists, Paths builder bars |
| `motion/SwapLabel.jsx` | Swaps a button's label (Save → Saving… → Saved) without changing the button's width | Custom | Save profile, Send question |
| `ui/Dialog.jsx` | The one dialog shell: backdrop fades, panel rises on a spring or slides in as a drawer, exits faster. Escape closes the topmost dialog; focus moves in and goes back to the opener. | Aceternity Animated Modal, https://ui.aceternity.com/components/animated-modal | Message dialog, News story, Log donation, CRM contact drawer |
| `ui/SegmentedControl.jsx` | Tabs or toggle chips with a sliding pill (`layoutId`), arrow-key support for tabs | Motion Primitives Animated Background and Animated Tabs, https://21st.dev/@ibelick/components/animated-background.md, https://21st.dev/@ibelick/components/animated-tabs.md | Find People/Paths, News topic filter |
| `ui/Skeleton.jsx` | `Skeleton`, `ChapCardSkeleton`, `RowSkeleton`: placeholders with a transform-only shimmer | Custom (CSS) | Find, CRM overview and matching, Directory, Ask a Chap |

Motion docs used throughout: accessibility (https://motion.dev/docs/react-accessibility), layout animations (https://motion.dev/docs/react-layout-animations) and AnimatePresence (https://motion.dev/docs/react-animate-presence).

## Custom animations, by screen

**Across the app**
- Route changes fade and rise in, then fade out faster. The first route doesn't animate, because the splash covers it.
- `MotionConfig reducedMotion="user"` at the root.
- Each tab bar's marker has its own `layoutId`. They all shared one before, so two bars on screen would have fought over it.
- The phone bottom nav's ridge marker slides between tabs.
- The Dashboard header gains a hairline shadow once the page scrolls under it.
- Card hover lifts only on devices with a mouse. Underlined text links deepen in colour on hover.
- Form fields ease their focus ring in over 150ms instead of snapping.
- Dialog exits now play. Before, every dialog unmounted along with its exit animation.

**Home**
- The hero (the signature moment): the sticker, headline, line and buttons stagger up, then the three trail tags light up in order along the trail: Westlake, college, now. The poster has a light parallax on wide screens with a mouse.
- "Colleges Westlake grads chose" and "Where Chaps work" rise in on scroll, and their red bars grow from the left.
- Alumni cards and the action tiles beside them rise in row by row as they come into view.
- Circles stagger in and their counts tick up. News cards rise in. The "Most common path" card fades up.

**Find**
- Results animate when you filter: cards that stay glide to their new spots, leaving cards shrink and fade, new cards rise in. The stagger is capped at eight cards.
- The result count rolls to the new number.
- Smart search chips pop in as the query is read, and pop out when removed while the rest close the gap.
- The People/Paths switch slides its pill.
- Loading shows card-shaped skeletons instead of a spinner.
- Empty states: the Chap rises in first, then the message and the button.
- Paths: picking a college draws its red trail from the trailhead, then draws the trails on to each field. The count bars in the builder grow in.

**Groups:** opening a group slides forward; "All groups" slides back.

**Ask a Chap**
- Skeletons while the questions load. Before, "No questions yet" flashed briefly for people who had questions.
- "Sent to 5 Chaps whose paths fit" fades in with a check.
- Your new question drops in at the top and the others make room.
- Answering swaps the form for "You answered" with a check.
- The Send button changes its label without resizing.

**News:** the topic chips slide their pill and the grid reflows on filter. The story dialog has a reading-progress bar along its top edge.

**You (profile):** the Save button goes Save profile → Saving… → Saved with a drawn check, at a constant width, and returns after three seconds. The "Profile saved" banner now fades in and out. It used Tailwind classes that don't exist in this setup, so it never animated before.

**Message dialog:** the compose form cross-fades to the sent state with a drawn check, and Done takes focus.

**Onboarding:** the progress bar grows with `scaleX` (it animated `width`). Step transitions use the tokens.

**Welcome and Match:** the existing entrances stay, moved onto the tokens. The bottom stripe's fade went from 0.9s to 0.6s to respect the 0.8s cap.

**Admin CRM:** figures count up, bars grow with scale (they animated `width` and `height`), tiles stagger in, and loading shows overview-shaped and row skeletons.

**Directory:** row skeletons instead of a spinner. Rows enter on the tokens.

**Autocomplete** (onboarding, profile, Ask): the suggestion list scales in from the top and out again, and a closing list ignores clicks.

## Lighthouse

Run against `npm run build` and `npm run preview` on port 4173, Lighthouse 13.6.0 CLI, Performance only, headless Chrome. Each row is three runs; the median is in bold. `/` is the Welcome page. `/dashboard` was run on desktop only, before and after.

| Page | Preset | Performance before | Performance after | LCP | TBT | CLS (median) |
|---|---|---|---|---|---|---|
| `/` Welcome | Mobile | 78 / 62 / 77, **77** | 83 / 83 / 84, **83** | 4,198 → 3,451 ms | 120 → 27 ms | 0.000 → 0.001 |
| `/` Welcome | Desktop | 96 / 78 / 93, **93** | 96 / 97 / 97, **97** | 1,211 → 1,032 ms | 32 → 0 ms | 0.000 → 0.001 |
| `/dashboard` | Desktop | 88 / 90 / 66, **88** | 96 / 96 / 96, **96** | 1,493 → 1,116 ms | 35 → 0 ms | 0.000 → 0.001 |

The scores went up, but don't credit the motion work for that. The baseline ran while the machine was short on memory and disk, and single runs swung widely (66 to 90 on the same page). The after-runs were much steadier. The motion layer adds about 9 kB of compressed JavaScript and can't make the pages faster. What the numbers do show is that nothing regressed.

CLS stayed at or below 0.0012 on every run, against a limit of 0.1. The only element Lighthouse flags is the hero headline on Welcome and Home, and it shows up in one baseline run too. The entrances move only with transforms, which don't count as layout shifts, so the likeliest cause is the web fonts swapping in.

**Bundle**, as served by the preview: JavaScript went from 1,229 kB to 1,256 kB before compression (+27 kB, 2.2%), or 362.9 kB to 372.1 kB compressed (+9.2 kB). CSS went from 76.3 kB to 78.6 kB (+0.5 kB compressed).

## How it was checked

- **Build** passes. **Lint** was compared message by message against a baseline taken before the pass: nothing new.
- **Click-through on the dev server:**
  - Dashboard: Home; Find (smart search chips added and removed, filters, People and Paths, picking a college); Groups list and detail and back; Ask (sending a question); News (topic filter, story dialog, Escape); You (saving).
  - Admin: all six tabs, including the contact drawer with the gift dialog stacked on top. Escape closed only the top dialog and focus went back to the Gift button.
  - Directory, Welcome and Onboarding.
- **Console:** no new errors. The only errors were the offline "Error loading mentors" lines from Directory, which come from its existing mentors query with no offline fallback.
- **Test data:** the test question and the profile save wrote to local storage, and both were rolled back afterwards.
- **Reduced motion:** Chrome's emulation isn't available in this environment, so I faked the setting with a temporary dev-only switch, then removed it. Every route rendered with no content at opacity 0 and no element offset. CSS animations already stop under the global reduced-motion rule in `index.css`.
- **Phones:** at 375px no tab scrolls sideways, and the hero parallax doesn't run.
- **Caveat:** the in-app browser pane was hidden while I tested, which throttles animation frames. The checks confirm end states (with framer-motion's skip switch on in the test page) and the reduced-motion behaviour. I did not watch the animations play at full frame rate, so a look in a visible browser before merging is worthwhile.

## Skipped, and why

- **Marquee, testimonials, cursor effects, ambient backgrounds:** skipped per your call. This is a signed-in app, and the poster art already carries the atmosphere.
- **Toasts and accordions:** the app has neither, and adding them would be new structure rather than motion. Existing confirmations animate where they are.
- **Shimmer button:** a looping shine on the main button competes with the sticker-style buttons.
- **Card spotlight:** a cursor effect, which you ruled out.
- **Morphing dialog:** the cards' clipped corners don't morph cleanly into a dialog.
- **Header shrink on scroll:** the header is sticky in the page flow, so shrinking it shifts the content. It gets a shadow instead.
- **Scale on press (0.97):** the buttons already sink onto their offset shadow when pressed, which is the brand's look. A scale on top of that would double the effect.
- **Hover nudge on the Home list bars:** the rows already underline on hover, and moving the bar added motion without telling you anything.
- **`React.lazy` for heavy effects:** none of the new motion is heavy. There is no canvas, WebGL or particle work, so nothing qualified. Performance didn't drop, so the fallback of code-splitting routes wasn't needed either.
- **A `Presence` wrapper** (listed in the plan): `AnimatePresence` used directly was simpler, so the wrapper would have added nothing.
- **The Motion Primitives docs site** refused automated fetches (HTTP 403), so its patterns are cited from their 21st.dev listings.

## Judgment calls

- **Reduced motion:**
  - Scroll and load entrances are off entirely, and content renders in place.
  - Transforms never animate. Dialogs, the drawer and the Groups swap become plain fades.
  - Short fades stay for things that change because of something you did, like a new question or a sent message. Fades don't move anything, and they show what changed.
  - A few small elements (a chip shrinking 10%, a label 4–6px) still jump to their exit position during a 150ms fade. That's framer-motion's default, and at that size it isn't worth more code.
- **No backdrop close on the message dialog:** clicking the backdrop no longer closes it, so a half-written message can't be lost by a stray click. Escape and Cancel still close it. Other dialogs close on a backdrop click.
- **No scroll lock:** dialogs don't lock page scroll, as before. Locking would remove the scrollbar and shift the page under the dialog.
- **A "Saved" state on the Save button:** the "Profile saved" banner sits at the top of a long form, out of view when you press the sticky Save button at the bottom. The button is where you're looking.
- **No sideways scroll from panels:** `main` got `overflow-x: clip` so the Groups slide can't open a horizontal scrollbar. It also fixes an existing 4px sideways scroll on the Profile tab on phones, caused by the save bar's negative margin.
- **Paint-only exceptions** to "transform and opacity only," as planned: SVG `pathLength` for the Paths trails and the check marks, and colour and focus-ring transitions.
- **AnimatedNumber width:** it reserves the width of the final value. When a number counts down from a wider value, an in-between figure can overflow that space for a moment. Counts in the app only go up today.
- **Unrelated lint errors** were left alone. The remaining 52 errors were there before this pass.
- **Disk space:** it was nearly full during the baseline (about 140–180 MB free). Nothing was deleted to make room; Lighthouse ran from a partial install already on disk.

## Files the passes touched

**First pass**
- **New:**
  - `src/lib/motion.js`
  - `src/components/motion/` (7 files)
  - `src/components/ui/Dialog.jsx`, `SegmentedControl.jsx`, `Skeleton.jsx`
  - `MOTION_PLAN.md`, this report
- **Changed:**
  - `src/index.css`, `src/App.jsx`
  - `src/pages/Dashboard.jsx`, `AdminCRM.jsx`, `Directory.jsx`, `MatchPage.jsx`
  - `src/components/AskChap.jsx`, `Autocomplete.jsx`, `ChapEmpty.jsx`, `Circles.jsx`, `ContactDrawer.jsx`, `DonationModal.jsx`, `GroupsView.jsx`, `MessageBoard.jsx`, `OnboardingFlow.jsx`, `SendMessageModal.jsx`, `SimilarChaps.jsx`, `WelcomeScreen.jsx`, `ui/TabBar.jsx`
  - `src/components/hills/HomeHero.jsx`, `RankList.jsx`, `TrailsView.jsx`
- **Ignored by git:** `.claude/launch.json` gained a `preview-4173` entry for the Lighthouse runs.

**Second pass**
- **New:**
  - `src/lib/trailPath.js`, `src/lib/intro.js`
  - `src/components/motion/DiamondBurst.jsx`, `TrailLoader.jsx`
  - `src/components/hills/breeze.js`
- **Changed:**
  - `src/index.css` (the hover block at the end), `src/App.jsx` (the route wrapper only)
  - `src/pages/Dashboard.jsx`, `MatchPage.jsx`
  - `src/components/AskChap.jsx`, `ChapEmpty.jsx`, `Circles.jsx`, `GroupsView.jsx`, `MessageBoard.jsx`, `SendMessageModal.jsx`, `SimilarChaps.jsx`, `ThemeToggle.jsx`, `WelcomeScreen.jsx`, `motion/RollingNumber.jsx`
  - `src/components/hills/ChapTrailHeader.jsx`, `HomeHero.jsx`, `TrailsView.jsx`, `index.jsx`

## Worth doing next (not done)

- **Code-split the routes.** The JS bundle is about 1.26 MB before compression, and Vite warns past 500 kB. This predates the pass, and it would help mobile load time more than anything motion-related.
- **Offline mentors fallback:** give Directory's mentors query an offline fallback so it stops logging an error without Supabase.
- **Full-frame-rate check:** watch the animations in a visible browser before merging. The hero hiker and the breeze are the two to look at first, because they're the longest.
- **Two second-pass checks:** turn on reduced motion in the OS and click through once, and answer a question in Ask a Chap with a profile that has one, to see the answer burst live.
