# Design pass: page polish

A refinement pass over every page, inside the Pride of the Hills system. Nothing was rebuilt. Routes, data flows and behaviour are unchanged except where this file says otherwise. No dependencies were added. Nothing is committed.

Screenshots are in `design-pass/screenshots/<page>/`:

- `before-390.png`, `before-1440.png`: before the pass.
- `after-390.png`, `after-1440.png`: after the pass.
- `tablet-768.png`, `tablet-1024.png`: after the pass only, for the tablet check (Welcome, Home, Find, Groups, Profile, Match, Directory, Admin).
- `after-*-dark.png`: dark mode spot checks (Home, Match, Directory).

All shots use reduced motion so they are deterministic. The people in them are the made-up demo alumni.

## Shared pieces

**Motif kit.** `src/components/hills/motifs.jsx` is new. Every piece is a flat screenprint SVG in the existing palette, reusable, with no images or fonts loaded:

- `Contours`
- `MileMarker`
- `Pennant`
- `Warbler`
- `Stamp`
- `PostageStamp`
- `BridgeMark`
- `RoadMap`
- `DuskSky`

Each page gets one motif, matched to what the page is for (listed per page below). "Greetings from" lettering appears once, on News.

**Footer.** `HillsFooter` now sets the bluebonnet ground under a Violet Crown dusk: flat bands of lavender, rose and peach, with a low sun that becomes the moon in dark mode. The footer now also closes Match and Directory, so every signed-in page ends the same way. A new `inner` prop lines the plaque row up with narrower pages.

**Plain verdicts.** The "why you match" lines on Find, Paths and Similar Chaps no longer say "You both went to Westlake" when that is all two Chaps share. Every Chap shares it, so the line is now left out (`trail.js`, `SimilarChaps.jsx`, `TrailsView.jsx`).

**CSS** (end of `index.css`):

- `.birds-clear` moves the hero birds clear of the headline at 1024px and up, and hides them below that.
- `.wall.grid` fixes Find's results. They were rendering as single full-width cards because the unlayered `.wall { display: flex }` beat Tailwind's `grid`.

## Welcome (`/`)

- **Layout:** The poster panel is taller on tablets (680px) and its type sits higher. At 768px the tagline was sitting on the dark ridges and was hard to read.
- **Style:**
  - The sign-in side has faint contour lines behind the form, like the back of a trail map, so it doesn't read as an empty form. They are 8% ink.
  - The phone header drops "Eanes ISD," so it fits on one line.
- **Copy:** The intro now names current students as well as alumni: "For Westlake alumni and current students. Find Chaps by class, college, city or line of work, and message them."
- **Motif:** Contour lines. This is the trailhead, where people get their bearings before setting out.

## Onboarding (`/onboarding`)

- **Layout:** The progress bar is now a road with mile markers, one per step:
  - a marker is navy once its step is done, red for the current step, and cream for steps still ahead;
  - the road between markers fills in as you go, with a dashed centre line;
  - the ChapConnect mark sits at the end of the road.
  - It keeps `role="progressbar"` and its aria values. The fill doesn't animate under reduced motion.
- **Copy:**
  - The heading greets the person by first name once it's typed ("Hi, Joe."); before that it reads "Who's joining?"
  - Placeholders that read like real people ("Katherine", "Taylor") are now "e.g. Kate" and "e.g. 2019".
- **Motif:** Mile markers. Signing up is a short trip with a known length.

## Home (`/dashboard`; also checked as student and as alum)

- **Layout:**
  - At 1024px and up the page is two columns.
    - **Main column:** the banner, colleges, alum circles, Similar Chaps and companies.
    - **Side column:** Most Walked Trail, college circles, the magazine card and the official links.
  - News now runs full width underneath, three across.
  - On phones the side column's items join the single column in reading order, and the official links go last.
  - On phones and tablets (below 1024px) the hero no longer shows the trail signs. The crop cut them off at the right edge.
- **Style:** The college circles use a two-up grid in the side column.
- **Copy:** The magazine card now reads "Alumni magazine" / "The fall issue of The Chaparral Review is out".
- **Motif:** Unchanged: the bridge poster hero, plus the new dusk footer.

## Find (`/dashboard?tab=matches`)

- **Layout:**
  - Results are three across again (see the `.wall.grid` fix).
  - The separate "Recommended alumni" heading block is merged into the page header.
  - Refresh moved into the results count row as a small ghost button.
  - Facet chips show four per group, with an "N more" / "Fewer" toggle (`aria-expanded`). A chip that is in use always stays visible.
- **Style:**
  - Cards no longer show "% match". The trail and the plain reasons already say why someone is listed, and the percentage implied a precision it doesn't have.
  - Card headings are h3, or h4 under a class-year group, so the heading order holds.
- **Copy:** "Sorted by what you have in common: college, field, city and class."
- **Motif:** Contour lines behind the header, faint. Find is where you survey the ground.

## Paths (Find, Paths view)

- **Layout:** The "Closest to you" note only renders when there is something to say.
- **Motif:** Its own trail map, unchanged.

## Groups (`/dashboard?tab=groups`)

- **Layout:** One flat list is now three sections, each with an h3, a pennant and a count:
  - your groups (red pennant);
  - fields and cities (oak green);
  - colleges (navy).
- **Style:** College cards drop the repeated "Chaps at " from their titles; the detail view keeps the full name. Each college card gets a fact computed from its members: "Classes of 2009 to 2021. Most common field: Technology." When everyone shares a field, it reads "All work in …".
- **Copy:** "Join Chaps who share your college, your city or your line of work."
- **Motif:** Pennants. Groups are teams and clubs, and pennants are what teams hang.

## Ask (`/dashboard?tab=ask`)

- **Layout:** When questions are waiting for you, your inbox comes before the ask form. When nothing is waiting, the form comes first.
- **Copy:**
  - The sticker reads "Answers from alumni".
  - The empty inbox explains itself: "Nothing yet. When a student asks about your college or your field, the question lands here."
- **Motif:** A golden-cheeked warbler on a juniper spray, in the empty inbox. It's the songbird that nests in the cedar around West Lake Hills, waiting for something to land.

## News (`/dashboard?tab=board`)

- **Layout:** The header is now one row: a postage stamp, the sticker, the "Alumni News" heading and the description.
- **Copy:** The sticker reads "Greetings from West Lake Hills". This is the only "Greetings from" on the site.
- **Motif:** A perforated postage stamp with a live oak, "West Lake Hills, Tex." and a postmark. News from home is a postcard.

## Profile (You, `/dashboard?tab=profile`)

- **Layout:**
  - The "Your profile" heading now comes first, and the card preview follows it.
  - On phones, the floating theme switches above the page are gone. They now live in an "Appearance" section at the bottom of You.
- **Style:** Alumni whose college, city and class year are all filled in get a passport stamp: "Westlake Chaps / Profile complete", with the class year. It's hidden below 420px, and students don't get it.
- **Copy:** "This is how Chaps find you. Keep your college, job and city current so the right people can reach you."
- **Motif:** Passport stamp. A complete profile is a stamped passport.

## Match (`/match`)

- **Layout:**
  - The navy header now holds a figure on the right: your Chap and your match's Chap on either side of a bridge, with names and class years. On phones it sits under the description.
  - The footer now closes the page.
  - On phones the page no longer scrolls sideways. The two-card grid was 161px wider than the screen before this pass (see `before-390.png`); `grid-cols-1` fixes it.
  - The no-match screen has a "Browse Find" button, since its message tells people to browse Find. "Back to dashboard" moved to the top, where it sits on the match screen.
  - The waiting, paused and no-match screens now have an h1. Before, they had only an h2.
- **Style:**
  - The monospace "Email obscured for privacy until reply" line is now plain text with a lock icon.
  - The LinkedIn logo on the link is now an external-link icon, with "(opens in a new tab)" for screen readers.
  - "Reach out" is an h2, so the two cards sit side by side in the outline.
- **Copy:**
  - "Why you match" lines are rewritten into plain sentences on the card. For example, "Field alignment: you and Priya both sit in Finance / Business (24% of the match)." now reads "Same field as you: business and finance."
  - The caveats about how much of a profile the matcher could read ("Assessed on 55% of the matching model…") are pulled out into a note with an "Edit your profile" link.
  - The matcher itself is untouched. See judgment calls.
  - Buttons: "Send via Email Relay" is now "Message Priya", matching the dialog it opens. "Copy message body" is now "Copy message", and it no longer wraps.
  - The header line now reads "A Chap whose path runs close to yours. The first message is drafted below for you to edit and send."
  - The fallback note now reads "The AI matcher didn't answer / This match comes from the directory's own ranking instead."
- **Motif:** The Pennybacker's arch, drawn plain, between two people. A match is a bridge. `BridgeMark` gained `deck` and `hangers` colours so it holds up on navy.

## Directory (`/directory`)

- **Layout:**
  - The boxed gradient header is now a full-width navy masthead with the jacket stripe under it, the same pattern as Match. Back link, theme switches and logo sit in it.
  - The list is grouped A to Z, with a letter heading (h2) for each run of names.
  - On desktop each row has three columns: name and role, college and city, then the action.
  - Paging only shows when there is more than one page, as "1–15 of 74"; otherwise the page shows a count.
  - The footer now closes the page.
- **Style:**
  - The row "Message" action is now a quiet red text button (`btn-ghost`). Fifteen sticker buttons stacked in a column outweighed the names.
  - The search box uses the system `.input` and gets a visible "Search by name" label.
  - The green "Unlocked" pill was off palette. It's now "Replied" in the `good` colour.
  - Class years use a proper apostrophe and read "Class of 1993" to screen readers.
  - Rows no longer join their details with middle dots.
  - Back link and phone buttons are at least 44px tall.
- **Copy:**
  - "Every Chap on ChapConnect, A to Z. Find someone by name and message them. Their email stays hidden until they reply."
  - The no-results message gives a next step: No Chaps named “x”. Check the spelling, or try just a first or last name.
  - The default message no longer opens with "ChapConnect — Greeting from…".
- **Motif:** The survey map of the roads around the school: Lake Austin, Loop 360 at the bridge, Bee Cave Rd, Westbank Dr, a plain "360" shield, a red diamond for Westlake High and a north arrow. Labels are typewriter caps.
  - On wide screens it sits in the band's bottom-right corner, clear of the title. Below 1024px it runs as a strip under the title.
  - The directory is the network's gazetteer, so it gets the map.

## Admin (`/admin`)

Kept calm. Copy only.

- **Copy:**
  - "Manage the network, track engagement, and grow donations, all in one place." is now "Records, gifts and matching for the Westlake alumni office."
  - Six panel subtitles and one panel title had a lowercase word after a full stop (for example "on record. not hand-written copy"). They are now proper sentences.
  - Headings and labels are sentence case: "Giving by year", "Giving by campaign", "Top donors", "Admin access", "Exit admin".
  - "Create Alumni News Post" is now "Post to Alumni News".
- **Style:** "Exit admin" has a 44px tap target.
- **Motif:** None, on purpose. It's a working tool.

## Judgment calls to review

1. **Match reasons are rewritten on the card, not in the matcher.** `MatchCard.jsx` maps the matcher's known phrasings to plain sentences. It drops the percentages, since the matcher already lists the strongest reason first. Lines it doesn't recognise, such as the AI pass's, show as they are. If the matcher's wording changes, those lines fall back to the raw text. The cleaner long-term fix is for `explainMatch` to return structured reasons.
2. **Percentages are gone from Find cards and Match reasons.** The ranking is unchanged. Say if you want a strength cue back, such as one to three blazes.
3. **The hero birds** show only from 1024px up, so they never cross the headline. Since the hero redesign they are placed in the art itself rather than moved by CSS (see Hero art redesign below).
4. **"You both went to Westlake" is hidden** when it's the only thing two Chaps share.
5. **Home layout:** news is a full-width row; college circles moved to the side column; Most Walked Trail now shows for every segment, not just some; official links go last on phones (done with `display: contents`, so the `<aside>` stays in the markup).
6. **Theme switches on phones** moved from a floating row into You → Appearance.
7. **The profile stamp** shows only when the profile is complete, and not to students.
8. **Groups:** reordered into three sections, and "Chaps at " is stripped from college card titles.
9. **Ask:** the order of inbox and form depends on whether anything is waiting.
10. **Dusk colours:** four lavender-to-peach tints were added for the Violet Crown footer. They're the one addition to the palette, and they appear nowhere else.
11. **Typewriter labels** on the road map use the system Courier, so no font is loaded.
12. **Contour lines appear on two pages**, Welcome and Find. Both are bearings pages, but it does bend the rotate-motifs rule. Swapping Welcome's for the road map strip is an easy change.
13. **Directory "Message"** became a quiet text button. If you'd rather keep sticker buttons there, it's one class.

## Verification

- **Build:** `vite build` passes. It was built into the session scratchpad, not `dist/`, because another session uses `dist/`.
  - JavaScript: 1,297 kB raw, 391.8 kB gzipped. That's +28 kB (+9 kB gzipped) since the motion report; some of it is the other session's work.
  - CSS: 85.4 kB raw, 17.5 kB gzipped.
  - Vite's "chunk larger than 500 kB" warning was there before this pass.
- **Lint:** `eslint .` shows 51 errors and 2 warnings, the same set as before this pass. Nothing new.
- **Layout:** No page scrolls sideways at 390, 768, 1024 or 1440 (checked with `scrollWidth`). Match at 390 did before this pass and is fixed.
- **Dark mode:** Home, Match and Directory checked.
- **Not checked:**
  - Real Supabase data. All checks ran on the offline demo data.
  - A screen-reader pass. Heading order, labels and landmarks were checked in the markup only.
  - Match's loading screen in a screenshot. Offline matching finishes before a frame can be captured, so the duplicate `match-loading` shots were removed. That screen's only change is its h1.

## Seen but not changed

These change behaviour, so they were left alone:

- **Directory paging** doesn't scroll back to the top of the list. After "Next" at the bottom, you land at the bottom of the new page.
- **The outreach message's** `isMajorMatch` / `isUniMatch` / `isCareerMatch` checks in `OutreachMessage.jsx` look for prefixes ("Academic Synergy:", "Target University:"…) that the matcher no longer writes. The tailored variants never trigger, so every message uses the default wording.
- **Paths:** the map column starts about 100px lower than the sidebar.
- **The bundle** would benefit from route code-splitting more than from anything visual.

## Hero art redesign

A follow-up on the Home hero poster (`ART.hero`, which Welcome and the intro splash also use). The aim was a calmer, more solid poster: no wall, flowers that read as single plants, and a bridge that sits in the land instead of on top of it. The art is generated by `hero()` in `scripts/hills_art/build.py`; run `python3 scripts/hills_art/build.py` to rebuild `src/art/hillsArt.js`.

**The poster**

- The stone wall, the stadium light towers and the windmill are gone from the hero. The windmill stays in the footer strip.
- The Pennybacker Bridge spans a canyon now. Lake Austin runs through a gap in the hills under it, between two stair-step limestone bluffs: the west one lit, the east one in shadow, each with ledges, bedding lines, joints and cedars on the rim. The deck runs out onto the hilltops at both ends, and the water carries a halftone reflection of the sky.
- The sky is three flat bands and the halftone sun. The only other thing in it is a pair of hawks on wide screens, so the headline has a clean field.
- New flower drawings. A bluebonnet is a spike of paired florets in two blues with a white tip. A paintbrush is a short leafy stem with red-orange bracts. They are spaced by Poisson-disk sampling: no two closer than a minimum gap, which grows with flower size and opens up between drifts. The hero has 146 flowers, down from 182, and about 1 in 20 is paintbrush.
- The far bluebonnet fields on the slopes are single fringed shapes, not hundreds of tiny flowers.
- The trail climbs the east slope from the meadow to the far ridge. The Westlake sign hangs over its blaze, clear of the bridge.

**Headline shadow.** The pink offset (#F2B8BF) is now the far-ridge blue-grey #B3BCCD, so it reads as a second screenprint ink that ties the words to the hills. It also applies to the Welcome and intro wordmarks. A lighter blue, a sand and a gold were tried side by side first: the sand disappeared on the cream and the gold fought the sun.

**Other changes**

- **Footer strip:** no wall, the same new flowers (191, 7% paintbrush), and its junipers are cones instead of rounded thumbs. The juniper shape is shared, so ridge cedars in every poster changed with it.
- **Paths map:** the same flowers with only 4% paintbrush, because red on that map means your path and the college blazes. The ground is kept clear where the trails meet the school marker.
- **Phones:** the bottom nav covered the footer meadow. `HillsFooter` has a new `navClear` prop that adds a navy strip under the meadow as tall as the nav, and Dashboard uses it. Main's phone bottom padding went from `pb-28` to `pb-10`, since the footer now clears the nav.
- **Dark mode:** the hero sky stays light in dark mode (it's only dimmed), but its eyebrow ("Welcome back, …" on Home, "Pride of the Hills" on Welcome) took the dark theme's soft pink, which measured 1.6:1 on that sky. A `.hero-copy` class keeps it red: #C8102E in light (4.6:1) and #9E0C24 in dark (4.7:1). Ivy keeps its navy.
- **Intro splash:** the hawks are left out (class `hawks-off`). At desktop width the centred wordmark ran into them.
- **Alt text** on the Home and Welcome posters now mentions the limestone bluffs.

**Judgment calls**

1. **The windmill and stadium lights left the hero.** They were Westlake details, but they added to the clutter. The bridge, the bluebonnets and the red blazes carry the place now, and the windmill is still in the footer.
2. **Flowers are never mirrored with a negative scale.** The breeze rotates each flower about its foot inside a wrapper, and a mirrored flower would sway against the gust. Variety comes from size and spacing instead.
3. **The hawks are filled silhouettes placed in the art,** with a `hawk` class. The CSS translate that used to move them is gone. They show from 1024px on Home and Welcome and never on the intro.
4. **The meadow's drifts are stronger** (denser patches, more open ground between them). It's one shared function, so the footer and the Paths map changed too.
5. **`scatter_flora` and `drifts` were removed** from the art scripts. Nothing else used them.

**Verification**

- **Screenshots:** `hero-390.png` and `hero-1440.png` in `design-pass/screenshots/home/`, `welcome/` and `paths/` show the new poster, and `home/hero-overview.png` puts the desktop hero beside three phone views (Home, the intro splash, the footer). The older `after-*` shots there still show the hero from before this redesign.
- **Art contracts**, checked in node after the last rebuild: the hiker's trail and its three blazes are found, the three sign anchors are set, `run` covers the meadow every 5px, and every hero and footer flower matches the breeze pattern (146 of 146, 191 of 191).
- **Screens:**
  - Home at 390, 768, 1024, 1440 and 1920.
  - Welcome at 390 and 1440.
  - Dark mode on Home and Welcome.
  - The intro splash at 390 and 1440.
  - The footer at 390 and 1440, scrolled to the bottom of the page.
  - Paths and Onboarding.
- **Motion:** with motion on, the three trail signs reach full opacity after the intro lifts and the hiker finishes its walk (checked in the DOM).
- **Size:** `hillsArt.js` went from 299 kB to 312 kB (84 kB to 86 kB gzipped).
- **Build:** `vite build` passes, built into the scratchpad. JavaScript is 1,310 kB, 394 kB gzipped.
- **Lint:** 51 errors and 2 warnings, the same set as before.
- **Not checked:** real devices, and the breeze frame by frame (only that the markup matches its pattern).

## Skyline, limestone cliffs and removing Paths

A second follow-up on the Home hero poster (`ART.hero`, also used by Welcome and the intro splash), plus removing Paths. Rebuild the art with `python3 scripts/hills_art/build.py`.

**The poster**

- **Austin skyline.** Downtown stands far off behind the bridge, between the two farthest ridges, in two flat blue-greys (#97A2BA, with #C3CADA for lit edges). Its bases run down behind the fourth ridge.
  - It shows from 1024px up on Home and Welcome; narrower crops leave no room for it. The intro splash always shows it.
  - It's drawn a little taller than it stands and squeezed onto its base line (`scale(1 0.88)`), which keeps the towers clear of the sign photo.
- **Skyline audit.** Each building was compared with photos of the real one and redrawn where its outline didn't read:
  - **UT Tower:** the spire is gone. It now has the clock stage with corner urns, the open colonnade with sky between the columns, a flat top, and the Main Building's hipped roof.
  - **Capitol:** long wings with low-domed end pavilions, the pedimented centre, a tall drum with its colonnade, a dome taller than a half-sphere, the lantern and the Goddess of Liberty. It stands over the bridge's arch.
  - **Waterline:** still the tallest. It narrows twice and ends in a tilted top; the mast is gone.
  - **Frost Bank Tower:** notched shoulders, the pyramid crown with its two "ears" and spire, and the round logos that make the owl's eyes.
  - **Sixth and Guadalupe:** the screened box of its crown, drawn with fins.
  - **The Austonian:** rounded edges (it's an ellipse in plan), a crown that dips, and a spire.
  - **One Congress Plaza (111 Congress):** nesting setbacks up to a flat top.
  - **360 Condominiums:** a stepped glass crown and an antenna spire.
  - **The Independent ("Jenga"):** equal blocks slid alternately off the core.
  - **Block 185:** the sail, flipped to match the view from the west: sheer on its north side, swelling down toward the lake.
  - **Moonlight tower:** a thin mast with its ring of lamps, against the sun.
  - **Order:** left to right as they line up from the Pennybacker Bridge looking south-east: UT, Capitol, Waterline, Frost, Sixth and Guadalupe, Austonian, One Congress Plaza, 360, Independent, Block 185.
- **Limestone cliffs.** The darkest blue ridge is gone. Limestone escarpments cover it on both sides of the lake, with benches stepping up from the poster's edges and stairs down to the water.
  - **Stone, not boards.** The first version read as planks: unbroken ledge lines, shadow bands of one width, evenly spaced joints and tan colours. Now each bed breaks into blocks along joints that wander and never line up from one bed to the next, and some blocks are lighter or darker than others. Ledge shadows come and go where the lip has broken off, with ragged lower edges. There are V-notches where joints meet a ledge, a few rain streaks, and sparse pits.
  - **Colour:** warm grey instead of tan. The sunlit west side is #E6DECE and the shaded east side #CEC4B1, each with a lighter and a darker block tone and a grey shadow.
  - **Edges:** the stairs' risers are chipped instead of ruler-straight, and a few fallen blocks lie where the stairs meet the water.
- **Brush.** The round bushes are gone. A green brush fringe (#3E5638, lit #5E7D55) runs along the benches, with single bluebonnets and paintbrush in the open stretches and on the lower ledges.
- **Sign photo.** A faded photo of the Westlake High School sign fills the sky right of the headline. It's printed as one translucent sepia ink and placed in the poster's own units, so it keeps its spot above the bridge at every width.
  - File: `public/art/westlake-sign.webp`, 37 kB, made by `scripts/hills_art/photo.py`.
  - It loads only between 1024px and 2800px wide. Narrower screens have no open sky beside the headline, and past 2800px the hero stops growing, so the top of the sign would be cut off.
  - Home hides the hawks (`hawks-off`), so the photo has the sky to itself.

**Paths removed**

- Gone: the Paths view, its toggle in the Find header, the trail on the hero with its blazes and signs, and the Paths map art.
- Kept for reference in `design-pass/retired-paths/`: the view (`TrailsView.jsx`) and the art script from before the removal (`build.py.before-paths-removal`).
- The art scripts lost `trail_map`, `trails_teaser` and `card_lands`. `hillsArt.js` now holds `hero`, `ground`, `divider`, `wide` and `ticket`.
- Earlier notes in this file about Paths, the hero trail, its blazes and its signs no longer apply. `design-pass/screenshots/paths/` shows a page that no longer exists.

**Other changes**

- **Hero height.** From 1024px the hero is `min(1000px, max(680px, 400px + 16.667vw, 35.8vw))` tall. Before, the poster's hills rose into the subline at 1920px (3.6:1 in light, 2.7:1 in dark). From 1680px the height now grows with the width, so the subline stays in open sky, and from about 2100px it also keeps the whole sign photo in view.
- **Poster ids.** `PosterArt` now prefixes every id in the art with one from `useId`. The intro splash draws the hero over the Home page's own copy, and with shared ids the Home copy's clip paths pointed at the splash's. In the 0.2s between the splash fading to `visibility: hidden` and unmounting, those clips were empty and the cliffs lost their texture.
- **Card trail headers.** Long single words such as "Astrophysics" hyphenate instead of breaking mid-word (`hyphens-auto`, `break-words`), and the columns' padding went from `px-2.5` to `px-2`.

**Judgment calls**

1. **"Triangle Congress building" is read as One Congress Plaza** (111 Congress), the stepped triangle on Congress Avenue. No Austin tower goes by "the triangle", and this is the stepped one.
2. **The skyline follows the real view.** The buildings are in the order they line up from the bridge rather than spread out for show. The Capitol is kept centred over the arch.
3. **The cliffs have their own colours.** The poster's tan `bluff` ink is unchanged, since other art uses it.
4. **The skyline is hidden below 1024px** on Home and Welcome, and always shown on the intro.
5. **The sign photo needs replacing before launch.** It comes from a real-estate listing photo. Its corner watermark is cropped out, but the photo isn't licensed for this site. To swap in a photo the school owns, run `python3 scripts/hills_art/photo.py <photo>`; it needs a similar framing of the sign.
6. **"Welcome back, …" eyebrow contrast.** It measures 4.61:1 at the median over the grain, but 4.48:1 against its lightest 2% of pixels. That predates this pass. Darkening the red one step, or the grain under it, would clear 4.5:1 everywhere.

**Verification**

- **Screenshots** in `design-pass/screenshots/`:
  - `home/skyline-1024.png`, `home/skyline-1440.png`, `home/skyline-1920.png` and `home/skyline-1440-dark.png`;
  - `home/skyline-detail.png` and `home/cliffs-detail.png`, close-ups of the art;
  - `home/skyline-before-after.png` and `home/cliffs-before-after.png`, the same close-ups before this follow-up's audit (top) and after (bottom);
  - `welcome/skyline-390.png` and `welcome/skyline-1440.png`.
  - The older `hero-*` shots show the poster before this follow-up.
- **Contrast**, measured line by line against the pixels behind it: the headline is 8.3:1 or more and the subline 6.2:1 or more at 1024, 1440 and 1920. The new hero height was also checked at 1728, 1920 and 2560 in both themes.
- **Screens:** Home at 1024, 1440 and 1920, and in dark mode at 1440. Welcome at 390 and 1440. The intro hand-off at 1.2s, 2.65s and 3.2s.
- **Pages:** no errors and no sideways scroll on Welcome, Home (alum and student), Find and Match at 390 and 1440.
- **Size:** `hillsArt.js` went from 312 kB to 259 kB (86 kB to 59 kB gzipped). Removing Paths and its art brought it to 229 kB; the stone texture added 30 kB back.
- **Build:** `vite build` passes, built into the scratchpad. JavaScript is 1,235 kB, 359 kB gzipped, down from 1,310 kB and 394 kB after the hero redesign. The Paths view and its art account for most of that.
- **Lint:** 51 errors and 2 warnings, the same set as before.
- **Not checked:**
  - Real devices.
  - Hyphenation in a screenshot. Headless Chrome has no hyphenation dictionary, so a few long words still break mid-word there; desktop browsers hyphenate them.

## Hero skyline on every screen, the Waterline, and Groups

**Hero**

- **Skyline at every width.** Below 1024px the words now come first and the poster sits under them, with its sky running up behind the words. The skyline's tallest tower tops out 20px under the buttons. At these widths the poster is `max(380px, 50vw)` tall, so the whole skyline fits from 390px up (`.home-hero` in `index.css`). From 1024px nothing changed.
- **Sign photo on narrower screens.** Below 1024px the faded photo of the Westlake sign sits top right, behind the words, at 45% opacity. At 1000px it sits beside the headline; on phones and tablets it sits behind the headline's right side. On wide screens it stays in the poster's sky as before.
- **No seam in dark mode.** A layer in the poster's sky colour sits behind the words and dims along with the poster in dark mode, so the words' background and the poster meet without an edge.
- **The Waterline, redrawn from the photo:** a lower block whose west side slopes in, a narrow waist where V struts carry the upper block, a pixelated upper block (a loose checker of light squares), and a crown of V fins under a flat cap that overhangs it. It is still the tallest tower. Two filler blocks on its west side are gone so the slope reads.
- **Alum buttons.** "Answer a student (N)" is now "Ask a question" and "Find Chaps near you" is now "Find other Chaps".
- **Sublines.** The alum subline is now "Reconnect with your class, find Chaps in your city or your field, and ask alumni about a job, a move or a school." The college subline no longer promises "help a current student"; it now reads "Find alumni in the field you want and ask how they landed their internships and first jobs."
- **"Find other Chaps" opens everyone.** Before, the button opened Find filtered to your own city.

**Groups**

- **Catalog.** 104 groups in five kinds, plus one for every school that two or more Chaps went to (17 in the demo data):
  - **Cities and regions (24):** 17 metros, from Austin, Dallas–Fort Worth, Houston and San Antonio to Nashville, Atlanta, San Diego, Phoenix and Miami. Then six regions (Elsewhere in Texas, the South, the Northeast, the Midwest, the Mountain West, the West Coast) and Living abroad.
  - **Colleges (13 groups of schools):** the Ivy League, Texas private colleges, SEC schools outside Texas, the Big Ten, engineering and tech schools, liberal arts colleges, art, music and design schools, service academies, college abroad, community college, law school, medical school and MBA programs.
  - **Careers (28):** 20 fields, among them energy, science and research, government and policy, and founders and owners. Then 8 fields in one city, such as Tech in Austin, Energy in Houston, Medicine in Houston and Finance in New York.
  - **Westlake teams and clubs (33):** the big sports on their own, small ones in sensible pairs or fours, and the arts, debate, STEM, service, business, HOSA, FFA, cultural, faith and GSA groups.
  - **Class years (6):** one group per decade from the 1970s.
- **Size.** Each group aims to be big enough to be worth joining and specific enough to mean something. The 16 club sports used to be one catch-all; they are now five groups, such as Rugby and ultimate, and Rowing and sailing. A group with no members stays out of the list unless you have joined it.
- **Plain copy.** Group blurbs say who's in the group. "The legally curious", "Chaps who stayed, or came back" and "Started something? This is your table." are gone.
- **Memberships carry over.** The seven old ids (`sf-software`, `nyc-finance`, `healthcare`, `law`, `consulting`, `austin`, `founders`) are kept, so groups people already joined still work.
- **Finding a group:**
  - **Controls:** a search box, a "Show" dropdown (All groups, Your groups, Cities and regions, Colleges, Careers, Westlake teams and clubs, Class years, each with a count) and "Sort by" (Most members, or Name A to Z).
  - **Default view:** Your groups, then Groups that fit you (matched from your own city, college, work, activities and class year), then six of each kind with "See all N …" for the rest. No group shows twice.
- **Inside a group:**
  - **Members:** the default tab. Each member shows name, class year, work and city, with a Message button. Groups with more than six members get a member search.
  - **Posts:** the second tab, a simple board. Anyone can read it. Members who have joined can post, and can delete their own posts after a confirm. Students can read but not post, the same as with joining.
  - **Focus:** opening a group moves focus to its name, and going back returns focus to its card.
- **Where posts are saved.** Posts go to a `group_posts` table in Supabase once `supabase/group_posts_setup.sql` has been run. Until then they stay in the browser's localStorage (`cc_group_posts_v1`), like the app's other offline stores. That means posts are only on the device that wrote them for now.

**Judgment calls**

1. **"Find other Chaps" opens Find with no filters,** to match its new label. Your city is still one tap away in Find's filters.
2. **The waiting-question count left the hero button.** "Ask a question (3)" would read as a count of your own questions. The Ask tab still shows the count.
3. **Groups that fit you can include empty groups,** so someone in a city with no other Chaps yet can start its group. The main list still hides empty groups.
4. **Students don't see Groups that fit you,** because they can't join.
5. **A field in one city is listed under Careers,** not Cities. Search finds it from either word.
6. **Group posts are readable by every signed-in user,** and the post box says so. The SQL limits writes: you can only post as yourself and delete your own posts.
7. **The photo is held to 45% on narrow screens,** where it sits behind text. The headline still measures 10:1 or more over it.
8. **Decades start at the 1970s.** Westlake opened in 1969.
9. **The sign photo still needs replacing before launch.** It comes from a real-estate listing and isn't licensed for this site (see the previous section).

**Verification**

- **Screenshots** in `design-pass/screenshots/`:
  - `home/stacked-390.png`, `home/stacked-768.png`, `home/stacked-1000.png` and `home/stacked-1440.png`;
  - `home-alum/stacked-390.png`, `home-alum/stacked-1000.png` and `home-alum/stacked-1000-dark.png`, the new alum buttons and subline;
  - `home/waterline-detail.png` and `home/waterline-before-after.png` (old above, new below);
  - `groups/catalog-1440.png`, `groups/catalog-1440-dark.png`, `groups/catalog-390.png` and `groups/group-posts-1280.png`.
- **Contrast**, measured line by line against the pixels behind the text, using the lightest 2%:
  - The headline is 10:1 or more and the subline 7.7:1 or more at 390, 768, 1000 and 1440, and 8.8:1 and 7.2:1 in dark mode at 1000.
  - The "Welcome back" eyebrow is unchanged at 4.48:1 (4.61:1 median). See judgment call 6 in the previous section.
- **Groups flow,** run headless:
  - **Finding:** the Colleges filter, a search for "houston" (three groups), the no-results message, "See all 22 careers" and A to Z sort.
  - **Inside a group:** opening one, focus on its name, posting (the count updates and the post is saved with your name and class year), and delete with its confirm (Keep, then Delete).
  - **Rules and focus:** focus back on the card, posting blocked until you join, and member search. No console errors.
- **Pages:** Welcome, Home (all three audiences), Find, Match, Groups and Ask were each loaded at 390, 768, 1024 and 1440. None had console errors or horizontal scroll. On Find at 390, a decorative sticker svg extends past its card, but it's clipped and the page doesn't scroll sideways.
- **Build:** `vite build` passes, built into the scratchpad.
- **Lint:** 51 errors and 2 warnings, the same set as before.
- **Size:** `hillsArt.js` is 261 kB, up from 259 kB, for the Waterline's detail.
- **Not checked:**
  - Real devices.
  - The Supabase table: it hasn't been created, so posts were tested in local mode only.

## Ask a Chap: easier to ask, more to read

**What changed**

- **Three tabs:** Ask, Answers, and (for alumni) For you, with the count of questions waiting. It opens on For you when something is waiting, otherwise on Ask. The choice is made once, so answering your last question doesn't switch tabs on you.
- **Asking:**
  - Six topic chips (Applying to college, Picking a major, Internships and first jobs, What a job is like, Moving to a city, Changing careers), each with two example questions you can start from.
  - The question's own words are read for a college, field, company or city ("From your question: Texas A&M University · Software"). Each one can be dismissed. The four manual fields moved into a closed "Aim it at…" section.
  - Before you send, "Goes to 5 Chaps" lists who will get it and why ("Went to Texas A&M University", "Works in software"). With no close match it says so and suggests naming a college, field or city.
  - "Already answered" shows up to three shared questions that look like yours, linked to their answers.
  - "Let other Chaps read the answers" (on by default; your name is never shown).
- **Your questions:** who it went to, "2 of 5 answered", and a "This helped" toggle on each answer, next to Connect.
- **Answers tab:** every answered question whose asker shared it, with search, a topic filter, the best answer previewed, and the rest on expand. Alumni can add their own answer to a shared question. With no match: "Ask this question", which carries the search into the Ask box.
- **For you:** each question says why it reached you ("You went to McGill University"), how many others answered, and whether your answer will be public. "Pass to another Chap" hands it to the next best match who hasn't seen it. You see when an asker marks your answer helpful.

**Judgment calls**

1. **No schema change.** Topic, sharing, the "why" reasons and who passed are stored inside the existing `tags` column, so `chap_questions` works as it is.
2. **Shared by default.** Most of the value is in answers other people can read. The asker can untick it; askers stay anonymous either way, and alumni are told under the answer box when their answer will be public.
3. **A named college or company counts slightly more** (4) than a field or city (3) in routing. A student asking about Texas A&M now reaches A&M grads first.
4. **The college field no longer prefills** from a student's target colleges. It was hidden behind the new disclosure, and it skewed every question (including ones about cities) toward that college.
5. **Example answers in the offline demo.** Six example Q&As, built only from demo alumni (ids starting `demo-`), only in offline mode, never saved, and labelled "Example". Real profiles never get answers they didn't write.
6. **Grads who ask are labelled "Class of 2022 grad",** not "student", which was a bug.
7. **Tabs say "Answers", not "Read answers",** so all three fit on one line at 390.

**Verification**

- **Screenshots** in `design-pass/screenshots/ask/`: `compose-1280.png`, `compose-390-dark.png`, `answers-1280.png`, `answers-390.png`, `for-you-1280.png`.
- **Flow, run headless at 1280 and 390, light and dark:** opening on For you, why-you lines, passing (re-routed to a new Chap, never back to you), answering, topic chips and examples, detection and dismissing, the recipient list, Already answered opening the right answer with focus on it, sending (stored with topic, sharing and reasons), searching, topic filter, and "Ask this question". No console errors.
- **Build** passes. **Lint:** 52 errors and 2 warnings. The one new error is irregular whitespace in `src/utils/jobs.js`, which this pass didn't touch.

## Welcome page: tagline removed

- Removed "Whatever you're about to do, a Chap has already done it. Go find them." from the signed-out welcome hero, at your request. The wordmark and red rule now end the hero copy, with open sky above the skyline.
- Deleted the `.hero-lede` rule in `src/index.css`; nothing else used it.
- The faded Westlake sign photo stays on the signed-in Home hero only, as asked.
- Checked at 390, 1024 and 1440: no overflow, no console errors.

## Ivy scheme switch removed

- `ThemeControls` now holds only the light/dark switch, so the Ivy button is gone everywhere it appeared: welcome, onboarding, the dashboard masthead, the phone Appearance card, Directory, Match and Admin.
- `index.html` no longer applies a saved Ivy choice and clears `cc_scheme`, so anyone who had picked Ivy returns to Pride of the Hills on their next load.
- The phone Appearance card now reads "Light or dark mode."
- Judgment call: `SchemeToggle.jsx` and the `.ivy` CSS are left in place but unused, since nothing can turn them on. Deleting them is a safe cleanup for later.
- Checked with a saved Ivy choice at 390, 1280 and 1440: no `.ivy` class, no scheme button, no console errors. The build passes, and lint has nothing new from this change.

## Onboarding: one screen per step, and a sunset behind it

**Fits without scrolling.** Every step (alum and student) now fits with no vertical or horizontal scroll at 1440×900, 1366×768, 1280×720, 768×1024 and 390×844. Before, four steps scrolled on laptops (up to 204px at 1280×720) and the name step ran 570px past a phone screen.
- The light/dark button moved into the progress row next to the logo, so it no longer takes its own row above the card.
- Tighter card, page and heading spacing (`cardClass` in OnboardingFlow.jsx), slightly smaller step titles on phones.
- Name step: first/last name and class/city sit side by side even on phones. Continue sits under the details on desktop, beside the picker. The "Leave blank to use your first name" helper is gone; the label already says "(optional)". "High school graduating class" is now "Westlake class of".
- Chap picker has a new `layout="compact"`: a smaller preview, a 4×4 grid on desktop, 8 across on tablets, and one sideways-scrolling row on phones. The profile page still uses the old `panel` layout.
- Westlake steps: "Type one and press Enter." is said once in the intro instead of under each list (`WestlakeHighlights dense`). The profile page is unchanged.
- Staying in touch: less space between its three groups, and a two-line address box.
- Student questions: two columns from tablet width up.

**Sunset backdrop.** A new full-screen scene, `sunset` in `scripts/hills_art/build.py`, replaces the thin strip of hills at the bottom. The sky is banded from dusk blue down through cream and gold to orange, with halftone rows between bands and a few long flat clouds. A big striped sun is half set behind the far mesa on the right, in a soft glow, with pale rays that fade out overhead. It lays a gold path across Lake Austin, and five ridges step down to a row of single bluebonnets. Inks come from the poster palette; no pink. The scene is drawn to its bottom edge, so tall screens show more sky.

Judgment calls:
- The sun sits right of centre so it shows beside the 672px step card on laptops. On phones the card covers most of the scene and only the sky and meadow show.
- On real phones the browser's own bars take 100–180px. At 390×750 the Westlake, Staying in touch and student name steps run about 24px over; at 360×740 up to 69px. Every desktop and tablet size fits.
- The art file grew by about 17 KB gzipped. Rebuilding with build.py leaves the other scenes byte-for-byte unchanged (checked).
- Dark mode dims the scene with the existing `.dark .poster` filter.

Checked: every step at the sizes above in light and dark, with no console errors. The build passes, and lint has nothing new from this change. Screenshots are in design-pass/screenshots/onboarding-sunset/.

## Groups: click a member to see their whole profile

- New `src/components/MemberProfile.jsx`: a drawer from the right showing everything a Chap has shared. It covers name and class, current job, city, and a Message button; what they're happy to hear about; every job, with the current one marked "Now" when there are several; education (undergrad and major, plus further study with degree and year); and At Westlake (highlight, activities, favourite classes). For students it also shows the cities they might live in after college. Sections with nothing in them are left out, and an empty profile says so in one line.
- In a group's member list, the avatar, name and job are now one button that opens the drawer. The Message button beside it still works as before. The name underlines on hover.
- `extractAlumProfile` gains two fields, `undergrad` and `gradPrograms` (built from `meta.education`, falling back to the older one-line `firstGrad`/`secondGrad`). Nothing else reads them, so matching is unchanged.
- Judgment calls:
  - Email and other contact details are not shown. Reaching someone stays with the Message button, which keeps their address hidden as before.
  - The drawer is portalled into `<body>`. The group panels slide with a transform, which boxed the fixed overlay into the panel.
  - "Message {first}" closes the drawer and opens the same message window the list's button opens.
- Checked at 1440×900 and 390×844, light and dark. The drawer is full height (full width on phones), focus moves into it, Escape closes it and returns focus to the row, there's no horizontal scroll and no console errors. Build passes, and lint matches the baseline apart from the jobs.js error that isn't from this pass.

## Profile drawer in Find, Home and Ask

- The same `MemberProfile` drawer now opens from:
  - Find: the name on each result card.
  - Home: the name on each "Alumni like you" card.
  - Ask: the names in "Goes to N Chaps" while writing a question, and the names of alumni who answered.
- `ChapTrailHeader` takes an optional `onOpen`. When it's given, the name inside the heading becomes a button that underlines on hover; otherwise nothing changes, so your own card on the You tab is untouched. `SimilarChaps` passes `onView` through to it.
- Dashboard mounts a single drawer for Find, Home and Ask. Groups keeps its own drawer from the last pass. "Message {first}" in the drawer opens the same draft as the card's Message button, and from Ask it looks up the match so the draft still gets the shared threads.
- Judgment calls:
  - In Ask, a name only becomes a button when that alum is in the list of Chaps; anyone else stays plain text. The folded one-line answer previews ("Yara: …") stay plain text.
  - Askers are never linked, because questions are anonymous.
- Checked at 1440×900 and 390×844. Every entry point opens a full-height drawer, Escape returns focus to the clicked name, there's no horizontal scroll and no console errors. Build passes, and lint matches the baseline apart from the jobs.js error that isn't from this pass.

## Copy pass: descriptive lines that overpromised or read as filler

Went through every page's helper text, headings and drafted messages. Most copy was already plain; these lines changed.

| Where | Before | After |
|---|---|---|
| Home, college students | "Pick one to meet the Chaps who went there." | "Pick one to see the Chaps who went there." |
| Home, college students | "Pick a company to find the alumni inside it." | "Pick a company to see the Chaps who work there." |
| Home, alumni (Ask card) | "Students are asking about the path you took." / "A few sentences from you can change how a student picks a college or a career." | "Students ask alumni about college and careers." / "Questions about your college, field or city come to you in Ask. Most answers take a few sentences." |
| Home news heading | "Latest from the hill" | "Alumni news" |
| Home hero, students (fallback) | "Wondering where Westlake can take you? Ask the Chaps who have been there." | "Ask Westlake alumni about the colleges and careers you're considering." |
| Home hero, students (sub) | "Ask about colleges, majors and careers. Alumni answer, and they only see your class year." | "Alumni answer your questions, and they only see your class year, not your name." |
| Home hero, college (fallback) | "Your first internship might be one message away." | "Ask alumni how they got their first internship or job." |
| Home hero, alumni | "N Chaps are here. Catch up with yours." / "Catch up with your Westlake people." | "N Chaps are here. Find your classmates." / "Find your Westlake classmates." |
| Groups | "Find your people" | "By city, college, work and more" |
| Groups intro | "Find Chaps who share…" | "Each group is the Chaps who share…" |
| Student onboarding | "Alumni who did the same things are often the easiest to talk to." | "These help match you with alumni who did the same things." |
| Student onboarding | "These help us pick which alumni you meet…" | "These decide which alumni you see first and who gets your questions." |
| Ask, no results | "Ask it, and a few alumni whose paths fit will answer." | "Ask it, and we'll send it to a few alumni whose paths fit." |
| Match page | "…every two weeks, so each one gets real attention." | "…every two weeks." |
| Match card | "The mentor" | "Your match" |
| Message window, empty subject | "Connecting via ChapConnect — Westlake Alumni" | "Hello from a fellow Chap" |
| Find loading (screen readers) | "Running algorithmic match across alumni network…" | "Finding alumni like you…" |
| Remove match confirm | "Are you sure you want to remove this match from your dashboard?" | "Remove this match from your dashboard?" |
| You tab | "Reset Account" button | "Reset account" |

The first message drafted on the match page (`generateOutreachMessage` in matchingEngine.js, plus the fallback in OutreachMessage.jsx) is rewritten:
- Dropped "I hope your week is going well!", "virtual coffee chat", "Warmly" and "incredibly inspiring".
- It now says only what the profile has. It used to fill gaps with made-up stand-ins such as "involved in clubs and extracurriculars", "studying Business" and "Hi Alumni,".
- The subject is now "A Westlake student with a question about {college}".
- The AI matcher's prompt now asks for plain sentences with no praise words, and its example line is rewritten to match.

Judgment calls:
- "Pride of the Hills" stays everywhere (user's call), including the magazine line in Staying in touch.
- The News postcard "Greetings from West Lake Hills" stays: it's a real place name on a deliberate postcard design, not a claim.
- The unused draft variants inside OutreachMessage.jsx (casual, formal and coffee) were left alone: nothing renders them.

Build passes, and lint matches the baseline apart from the jobs.js error that isn't from this pass. The changed lines render on Home and Groups with no console errors. Lines that only show for the alumni or student home view were checked in code, not in the browser.
