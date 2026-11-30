# Motion plan

The audit and plan for ChapConnect's motion pass. The results, measurements and judgment calls are in `MOTION_REPORT.md`.

## What's there today

- **Stack:** Vite 8, React 19.2, Tailwind v4 (`@theme` tokens in `src/index.css`), framer-motion 12, React Router 7. JavaScript, no TypeScript. No shadcn, so there's no `components.json`.
- **Routes:**
  - `/` is the welcome and sign-in page.
  - `/onboarding` is the onboarding flow.
  - `/match` is the match result.
  - `/dashboard` has six tabs: Home, Find (People and Paths views), Groups, Ask, News and You.
  - `/directory` is the old directory.
  - `/admin` is the CRM, with six tabs.
  - `IntroSplash` overlays the first load.
- **Motion already in place:**
  - **Route changes:** cross-fade and slide (`App.jsx`).
  - **Tab bars:** sliding marker using `layoutId` (`TabBar`).
  - **Onboarding:** direction-aware step slides.
  - **Welcome:** entrance choreography.
  - **Magnetic buttons:** on Welcome and Outreach.
  - **CSS keyframes:** `tab-in`, `stagger-in`, `chip-pop`, `overlay-in`, the hover `lift`, and the arrow nudge.
  - **Reduced motion:** a global `prefers-reduced-motion` rule in CSS.
- **Problems found:**
  1. **Dialog exits never play.** `SendMessageModal` returns `null` when closed, or its parent unmounts it, so its `AnimatePresence` goes away with it. The story dialog's backdrop is CSS-only and vanishes instantly.
  2. **Some charts animate layout properties.** CRM bars animate `width` and `height`, and so does the onboarding progress bar. They should use `scaleX` and `scaleY`.
  3. **The "Profile saved" banner doesn't animate.** It uses `animate-in fade-in`, utilities that don't exist in this Tailwind setup.
  4. **No reduced-motion setting at the motion root.** Framer only respects it where a component calls `useReducedMotion()` itself.
  5. **Touch hover sticks.** The custom `.lift:hover` isn't limited to devices with a mouse, so it sticks on touch. Tailwind v4's `hover:` utilities are already limited.
  6. **Timings vary.** Easings and durations are written per file: `[0.16,1,0.3,1]`, `'easeOut'`, 0.24–0.9s.
  7. **Shared `layoutId`.** Every `TabBar` uses the same `"tabbar-underline"`, so two bars on screen at once would fight over it.

## Principles

- **One shared timing system.** Fast 0.15s, base 0.3s, slow 0.6s. Ease-out `[0.22, 1, 0.36, 1]`. Exits are quicker than entrances. Springs with no bounce. `src/lib/motion.js` holds these, and `src/index.css` mirrors them as CSS variables.
- **Each screen gets one signature moment, and everything else stays quiet:**
  - **Home:** the trail lights up stop by stop: Westlake, then the college, then the city.
  - **Find:** results reflow when you filter.
  - **Paths:** routes draw from the chosen college to each field.
  - **CRM overview:** the figures count up and the bars grow.
  - **Welcome:** keeps its existing entrance.
- **Only `transform` and `opacity` animate.** The exceptions are SVG `pathLength` on the Paths map and the success check (paint only, and requested as chart draw-in), plus colour transitions that already exist.
- **Nothing hides content under reduced motion:**
  - `MotionConfig reducedMotion="user"` at the root stops transform and layout animation.
  - The wrappers skip their hidden starting state.
  - The CSS rule ends CSS animations instantly.
- **No layout shift:**
  - Counters reserve the width of their final value.
  - Insertions only follow user input.
  - The header never resizes.
- **Mouse-only effects stay off touch.** Hover effects apply only on devices with a mouse, and parallax only on wide screens with one.
- **Matches the brand.** Patterns are rebuilt in our own styles: limestone blocks, the navy sticker buttons with their hard offset shadow, the ridge markers. Nothing is installed from a registry.

## Sources reviewed (ideas only, nothing installed)

| Pattern | Source | Use here |
|---|---|---|
| Number ticker | https://magicui.design/docs/components/number-ticker | `AnimatedNumber` count-up |
| Count up (formatting, decimals) | https://reactbits.dev/text-animations/count-up | `AnimatedNumber` formatting with `Intl` |
| Blur fade | https://magicui.design/docs/components/blur-fade | `Reveal`. The blur is dropped, because filter isn't transform or opacity. |
| Animated list | https://magicui.design/docs/components/animated-list | New questions slide into "Your questions" |
| In view | https://21st.dev/@ibelick/components/in-view.md (Motion Primitives) | `Reveal` uses `whileInView` and plays once |
| Animated background / tabs | https://21st.dev/@ibelick/components/animated-background.md, https://21st.dev/@ibelick/components/animated-tabs.md | `SegmentedControl` sliding pill, plus the BottomNav ridge |
| Transition panel | https://21st.dev/@ibelick/components/transition-panel.md | Groups list ⇄ detail, and Ask inbox swap |
| Animated modal | https://ui.aceternity.com/components/animated-modal | `Dialog` shell: backdrop fade, panel spring, quicker exit |
| Animate UI principles | https://animate-ui.com/docs | Springs and short tweens, exits quicker than entrances, transforms rather than layout |
| Motion: accessibility | https://motion.dev/docs/react-accessibility | `MotionConfig reducedMotion="user"` |
| Motion: layout animations | https://motion.dev/docs/react-layout-animations | Find results reflow, segmented pills |
| Motion: AnimatePresence | https://motion.dev/docs/react-animate-presence | Dialogs, dropdown, list exits (`popLayout`) |
| Shimmer button | https://magicui.design/docs/components/shimmer-button | Reviewed, not used: a looping shimmer on the CTA fights the sticker buttons |
| Card spotlight | https://ui.aceternity.com/components/card-spotlight | Reviewed, not used: it's a cursor effect, which the brief rules out |
| Morphing dialog | https://21st.dev/@ibelick/components/morphing-dialog.md | Reviewed, not used: the clipped cards don't morph cleanly |

The Motion Primitives docs site refused automated fetches (HTTP 403), so those rows cite its 21st.dev listing.

## Opportunities

P0 is the foundations and the most visible fixes. P1 adds the screen-level moments and feedback. P2 is polish.

| # | Where | Effect | Source | Priority |
|---|---|---|---|---|
| 1 | `src/lib/motion.js`, `src/index.css` | Shared tokens: durations, easings, springs and variants (`fadeUp`, `fadeIn`, `scaleIn`, `stagger`, `listItem`, `dialog`, `drawer`), with matching CSS variables | Custom with Motion | P0 |
| 2 | `src/components/motion/*` | Wrappers: `Reveal`, `Stagger` and `StaggerItem`, `AnimatedNumber`, `Presence` | Magic UI, Motion Primitives (above) | P0 |
| 3 | `App.jsx` | `MotionConfig reducedMotion="user"` at the root. Route transition moved onto tokens. No animation on first load, since the splash covers it and this helps LCP. | Motion docs | P0 |
| 4 | `ui/Dialog.jsx` used by `SendMessageModal`, News story, `DonationModal`, `ContactDrawer` | Dialog shell: backdrop fade, panel spring and scale, drawer slide, quicker exit, Escape to close, focus returns to the trigger. Callers keep it mounted so the exit plays. | Aceternity Animated Modal | P0 |
| 5 | `TabBar` | Each instance gets its own marker `layoutId` | Custom with Motion | P0 |
| 6 | `BottomNav` (phones) | Ridge marker slides between tabs (`layoutId`) | Motion Primitives Animated Background | P0 |
| 7 | `ui/SegmentedControl.jsx`: Find People/Paths, News topics | Sliding navy pill (`layoutId`) | Motion Primitives Animated Tabs | P0 |
| 8 | Find results grid (`Dashboard`) | Filter and reorder animation: `layout="position"`, `AnimatePresence mode="popLayout"`, stagger capped at 8 | Motion layout docs | P0 |
| 9 | CRM bars and onboarding progress | `width`/`height` become `scaleX`/`scaleY` from a set origin | Custom with Motion | P0 |
| 10 | CRM overview figures, Home circles counts, Find result count | Count-up with reserved width; the result count tweens when filters change | Magic UI Number Ticker, React Bits Count Up | P0 |
| 11 | `HomeHero` | Signature moment: sticker, headline, subline and buttons stagger up, then the three trail tags pop in order along the trail | Custom with Motion | P1 |
| 12 | `ui/Skeleton.jsx`: Find loading, Directory loading, CRM loading | Shimmer skeletons (transform-only sweep) instead of spinners or pulse | Custom (CSS keyframes) | P1 |
| 13 | Profile save, message sent, question sent | Success feedback: the Save button turns into "Saved" with a check that draws itself; the sent states draw the check; the banner animates in and out | Custom with Motion | P1 |
| 14 | `Autocomplete` | Dropdown enter and exit, scaling from the top | Animate UI principles | P1 |
| 15 | Home sections below the hero, News cards | Reveal on scroll, played once | Motion Primitives In View | P1 |
| 16 | Dashboard header | A hairline shadow fades in once you scroll. The header doesn't shrink, because it's sticky in the page flow and shrinking would shift content. | Custom with Motion | P1 |
| 17 | `GroupsView` | List ⇄ detail slides with direction (forward right, back left) | Motion Primitives Transition Panel | P1 |
| 18 | `AskChap` | A new question slides in at the top; the answer form swaps to "You answered" with a cross-fade | Magic UI Animated List | P1 |
| 19 | `TrailsView` and `RankList` | Routes draw (`pathLength`) when a college is chosen; count bars grow (`scaleX`) | Custom with Motion | P1 |
| 20 | `.lift`, `Circles`, `RankList` | Card hover lift only on devices with a mouse; press settles; row bars nudge on hover | Custom (CSS) | P1 |
| 21 | `ChapEmpty` | Empty state settles in: the Chap rises, then the text | Custom with Motion | P2 |
| 22 | News story dialog | Reading progress bar along the top of the dialog (`scaleX` from scroll) | Custom with Motion (`useScroll`) | P2 |
| 23 | `HomeHero` art | Light parallax on the poster, only on wide screens with a mouse | Custom with Motion | P2 |
| 24 | Smart search chips (Find) | Chips pop in and out as the search is understood | Motion AnimatePresence | P2 |
| 25 | Text links that carry an underline | Underline colour deepens on hover (colour only) | Custom (CSS) | P2 |

## Out of scope, and why

- **Marquee, testimonials, cursor effects, ambient backgrounds:** this is a signed-in app, and the user asked to skip them. The hand-drawn poster already carries the atmosphere.
- **Accordions and a toast system:** the app has neither. I won't invent new structure. Existing confirmations animate in place.
- **Route code-splitting:** not a motion change. Only worth doing if the Lighthouse score drops.
- **Migrating to the `motion` package:** stays on `framer-motion`, per the user.
