# ChapConnect design audit and redesign plan

Audited on the `alumni-platform` branch, November 2026. I ran the app at 375px (phone) and desktop widths, using five sample alumni and one sample student, and read the components and `src/index.css`. Nothing here has been built yet: I'm waiting for you to choose a direction.

---

## 1. Audit findings

### 1.1 The design system that actually exists

| Area | What's there | Problem |
|---|---|---|
| Color | Westlake Red `#C8102E`, Blue `#0032A0`, Navy `#001c58` plus the Eanes campus colors. Semantic tokens (`--action`, `--heritage`, `--ink`…) carry contrast ratios in comments. Light, dark, and a second "Ivy" scheme. | The tokens are solid. The roles aren't: red is used for buttons, links, the logo ring, pins and rules, so it means nothing in particular. Ivy doubles the combinations to maintain (light, dark, Ivy, Ivy dark). |
| Type | Montserrat (standing in for Gotham, which isn't loaded) for body and headings. Sanchez for the wordmark only. Ivy swaps in Newsreader and **Inter**. | Montserrat for everything gives a flat, template feel. Sanchez, the only distinctive face, is barely used. Inter is the default-font tell. |
| Type scale | Tokens for `display` and `title`, but the JSX uses 14 different sizes, including one-offs `text-[11px]`, `text-[8px]`, `text-[15px]` and `text-[2.75rem]`. | No real scale. Headings run from `text-lg` to `text-6xl` with no rule. |
| Radius | Tokens: 6px for controls, 10px for panels, full for avatars. | The JSX still mixes `rounded`, `rounded-xs`, `rounded-md`, `rounded-slight` and `rounded-full`. |
| Shadow | Almost none. | Fine. The only shadows (`shadow-2xl`/`-lg`) are on modals, and dialogs fade from blurred backdrops. |
| Hit targets | `.btn` 40px, `.btn-sm` 36px, `.chip` 36px, icon buttons 36px, inline text links about 20px. | **Below 44px everywhere on touch.** The phone home page alone has 14 undersized targets. |
| Dialogs | 15 native `alert()`/`confirm()` calls, including the Log Out confirmation. | Off-brand, blocking, and they read like debugging. |

### 1.2 Journeys: clicks and friction

**A. A student finding alumni by college, major, career or city.** Home → Directory tab (1) → type "Arkansas" or tap a college chip (2).
- On a phone, **the first result is about 1,440px down**, below 25 filter chips.
- Each filter group shows only its top 8 values, so a less common college can't be found by tapping.
- On the phone the tab bar shows about three of its six tabs. "Ask a Chap" is cut in half, and Groups and Alumni News need a sideways scroll.
- For students, "Chaps like you" says "You both went to University of Arkansas", which is wrong: the student only *plans* to go there.

**B. A student reaching out to an alum.** Card → Message (1) → Send (2). Few clicks, but:
- The dialog says the message "delivers directly to their personal inbox". **No email is sent**: the message is stored in a table or in localStorage.
- For guests, the "Reply-To" is a made-up `chap.xxxx@chapconnect.local` address, so the alum couldn't reply anyway.
- Every card shows a **partial email** ("s•@e•••••e.com"), which leaks initials and domain. Cards also show a LinkedIn link to any visitor, including guests.
- A developer button, **"Simulate Recipient Reply (Test Unlock)"**, is visible on cards.
- There are now two outreach paths (Message and Ask a Chap) with different privacy rules and no explanation of which to use.

**C. An alum creating or updating a profile.** Welcome → Continue (1) → name, year, city, Chap and activities (2) → undergrad (3) → beyond undergrad (4) → work and contact (5) → help Chaps find you (6). Six screens and about 20 fields.
- "Beyond undergrad" is a whole screen that most people skip.
- Contact uses a "-- Select Platform --" dropdown plus "Contact Username / Link / Email".
- Edit Profile is one long page in a different order from onboarding.

**D. An admin managing records.** Welcome → "Admin sign-in" (1) → **there is no sign-in**: the CRM opens for anyone → Contacts (2).
- The contacts table has 15 columns and isn't adapted for phones.
- Deletes use `window.confirm`.
- The header reads "Manage the network, track engagement, and grow donations, all in one place."

### 1.3 "Vibecoded" tells, with locations

| Tell | Where |
|---|---|
| Default font | `.ivy` uses **Inter** (`src/index.css`, Ivy block). Montserrat as the only face everywhere else. |
| Generic gradient and glow | `.gradient-brand` in `pages/Directory.jsx:99`, `pages/AdminCRM.jsx:431`, `components/ContactDrawer.jsx:63`; the radial glow on `.navy-field` (welcome, Home banner, match page) |
| Glass blur | `backdrop-blur` on the dashboard header and both modal overlays |
| Identical rounded cards in grids | "Chaps like you", Directory cards, Groups, Your circles, news tiles and admin stat cards all use the same bordered panel at the same weight |
| Empty hero copy | Admin: "Manage the network, track engagement, and grow donations, all in one place."; Home: "Welcome back, Jordan." banner with nothing else; loading: "Loading Networking Hub..."; relay dialog: "…so they can simply hit reply from their email account to message you back!" |
| Inconsistent styling | Upper-case tracked labels only in `SendMessageModal` and the admin forms (sentence case elsewhere); five radius classes; 14 text sizes |
| Decoration with no information | Theme and scheme toggles in the header *and* again in their own row on phones; the magnetic-hover buttons; the Home welcome banner (100px+ of navy before any content); the "85% Match" figure (false precision) |
| Flat hierarchy | Every Directory card has equal weight and is **449px tall on a phone** with 8 rows of details; nothing tells you who to talk to first |
| Navigation built around the data | Six tabs, four of them routes into the same list of alumni (Home's "Chaps like you", Directory, Groups, Your circles). "Edit Profile" is a top-level tab. The tab key is `matches`. Admin has a "Matching" tab. |
| Lazy states | A full-screen spinner for loading, no skeletons; errors are `alert()`. Directory and Ask a Chap empty states are fine. |
| Old screens still reachable | `/directory` and `/match` use the old gradient style; `BubbleCursor.jsx`, `ScrollMorphDemo.jsx` and `utils/mockData.js` are unused |

---

## 2. Brainstorm

Effort: **S** is under half a day, **M** is one to two days, **L** is three days or more.

### 2.1 Broad redesign

| Idea | What changes | Why | Screens | Effort |
|---|---|---|---|---|
| **Paths** as the main way to browse | Pick an outcome (a college, a field, a company or a city) and see the routes Chaps took from Westlake to it: Westlake → college → first job → now, with counts on each branch and people at the ends | Answers a student's real question ("how do people get to X?") instead of "browse a list"; nothing like LinkedIn | New Paths view, Home, profile | L |
| Yearbook directory | Directory organized by class year, with portraits, slab class numerals and a class page per year | The strongest Westlake-specific brand idea; great for alumni nostalgia | Directory, profile, Home for alumni | M |
| Map of where Chaps went | City clusters on a map, tap a city to list its Chaps | Visual and shareable, but weakest for students and the most privacy-sensitive (location) | New Map view | L |
| Four task-based tabs | **Find** (Directory, Groups and Paths combined), **Ask** (Ask a Chap and messages), **News**, **You** (profile, settings, sign out). Bottom bar on phones, top on desktop | Fixes the hidden tabs and the four duplicate routes into alumni | Every dashboard screen | M |
| Role-aware Home ("your next step") | Students: ask a question, paths to your target colleges, alumni who went there. Alumni: questions waiting for you, your class, new Chaps in your city | Turns Home from a mix of sections into one clear next step | Home | M |
| Alumni profile page | A tap opens a full profile (a sheet on phones) instead of cramming everything into the card | Lets cards get small and scannable | Directory, Groups, Home | M |

### 2.2 Brand system

| Idea | What changes | Why | Screens | Effort |
|---|---|---|---|---|
| Two-family type system | **Sanchez** (slab) for page titles, names on profiles and class numerals; **Montserrat** (the Eanes-approved Gotham stand-in) at 500/600 for UI and body, at 15–16px on phones. Remove Newsreader and Inter. Scale: 12 / 14 / 16 / 20 / 28 / 40, with tabular figures | Sanchez is the one distinctive face and already the wordmark. Two families and six sizes end the drift. | Global | S |
| Colors with jobs | **Navy** = structure (header, text, class lines). **Red** = the single primary action on a screen and markers for "you" (your class, your path). **Westlake Blue** = links, info and class patches. Neutrals tinted from navy (3%, 6%, 12% navy over white), not cool gray. Never red text on navy below AA (use the existing `--color-westlake-red-soft`). | Color starts to mean something, and red stays special | Global | S |
| One scheme | Retire Ivy and the scheme toggle; keep light and dark only | Half the maintenance, and one less unexplained control in the header | Header, `index.css` | S |
| Varsity class patch | Keep `’14` in slab inside a 1.5px outline, as a single element at 16, 20 and 28px. It becomes the identity mark next to every name. | Westlake-specific, information-bearing, legible at small sizes | Cards, profile, Ask answers | S |
| Yard-line rule | The only decorative motif: short tick marks (like yard lines) on the path timeline and as the class-year divider | Stadium reference that also does a job (it's the timeline axis) | Path timeline, Directory by class | S |
| No glows, no blur | Flat navy fields, solid header, plain dimmed modal backdrops | Removes the template look | Welcome, Home, header, modals | S |
| Photography | Real campus photos only (stadium, field, halls), printed in navy at full opacity on Welcome and News. No stock people. Alumni faces only with consent; mascot Chaps stay as default avatars. | Distinctive and honest; avoids consent problems | Welcome, News | S |
| Icons | Lucide at one stroke width (1.75), 20px in UI and 16px inline, always with a text label in navigation | Consistency; icons never stand alone | Global | S |
| Voice | Short and plain, second person. Use "Chap", "Class of", "then/now". No exclamation marks, no "seamlessly", no "connect with". For example: loading becomes "Finding Chaps…"; the relay note becomes "Arjun gets your message in ChapConnect. Your email stays hidden until you both agree to share." | Matches the people; less AI-sounding | All copy | S |

All of these work at 12px and pass AA. Red-soft on the dark field is 4.61:1; Westlake Blue on paper is 9.99:1.

### 2.3 High-impact components

| Idea | What changes | Why | Screens | Effort |
|---|---|---|---|---|
| Compact alumni card | About 120px on a phone: patch, name, one "now" line (role · company), one "path" line (Westlake → college → city), one shared reason, and a 44px action. No email fragment, no LinkedIn, no percentage. | Four or five cards per phone screen instead of one and a half; private by default | Directory, Groups, Home | M |
| Profile sheet | Header with portrait, name and patch. **Then**: Westlake activities. **Path**: a vertical timeline of college and jobs with years. **Now**: city and "happy to hear about". Then the actions. Contact never shown, only "Message" or "Ask". | Gives the detail somewhere to live; works as a full page on desktop | New | M |
| Search first, filters in a sheet | On phones: a sticky search bar, then results straight away. A "Filters (2)" button opens a bottom sheet with College, Field, Class and City, each with its own search box, so any value can be found. Active filters show as removable chips above the results. | First result moves from about 1,440px to about 200px | Directory | M |
| Smart search hints | Under the empty search, three tappable examples ("Arkansas grads in software", "Women in finance in NYC", "Class of 2015") | Makes plain-English search discoverable | Directory | S |
| One outreach composer | One sheet with two clear choices: **Ask a question** (anonymous, goes to several alumni) or **Message Arjun** (named, one person). An honest delivery note and a preview of exactly what the alum will see. | Ends the confusion between the two paths and the false email claim | Card, profile, Ask | M |
| Onboarding, 4 screens | 1 You (name, class, city, Chap) → 2 Westlake (activities) → 3 College (undergrad, with grad school as an "add" link) → 4 Work (job and earlier jobs, LinkedIn paste). Identity, LinkedIn and mailing address move to a dismissible "Help Chaps find you" card on Home after sign-up. | Six screens down to four; optional details asked when people already have a reason to give them | Onboarding, Home | M |
| Edit Profile in the same order | The same four sections as onboarding, each saving on its own | Recognition; no long form with one save bar | You tab | M |
| Admin table | A real sign-in check (`is_admin` from `supabase/admin_setup.sql`). Table with a sticky Name column, column picker (default 6 of 15), row-level menu with inline delete confirmation. A card list on phones. | Security, plus usable on a phone | Admin | M |
| Empty states with a next step | Every empty state names one action: "No Chaps at Rice yet. Invite one" and copy the link. | Better than generic "nothing here" | All lists | S |

### 2.4 Polish and delight

| Idea | What changes | Why | Screens | Effort |
|---|---|---|---|---|
| Skeletons | Card-shaped placeholders while alumni load, instead of a full-screen spinner | Feels faster and keeps the layout steady | Home, Directory, Groups | S |
| Toasts and inline confirms | Replace all 15 `alert`/`confirm` calls with a toast and an inline "Are you sure? Delete / Keep" | On-brand and non-blocking | Global | S |
| Path draw-in | The timeline line draws top to bottom in 300ms when a profile opens (off under reduced motion) | One meaningful animation in place of many decorative ones | Profile | S |
| Sheet transitions | Bottom sheets slide up 200ms; the card grows into the profile on desktop (shared layout) | Spatial continuity | Profile, filters, composer | M |
| Patch "stamp" | The class patch presses in once when you join or pick your class in onboarding | A small moment that's specifically Westlake | Onboarding | S |
| Remove magnetic buttons | Delete the `Magnetic` lean and tilt; keep the 2px press | Less "AI demo", more product | Global | S |

---

## 3. Directions

### Option 1: The Yearbook (brand-led)
**Idea:** ChapConnect *is* the yearbook that keeps going after graduation.
- **Home:** your class page. A big "Class of 2015" numeral, your classmates' portraits in a grid, then "New pages this week" (recent sign-ups and stories).
- **Profile:** a yearbook page. Square portrait, slab name and patch, "Then" (activities, senior year) beside "Now" (role, city), and a typewriter-style caption line.
- **Strength:** unmistakably Westlake, warm for alumni.
- **Weakness:** nostalgic rather than useful for a student deciding what to do next. You've already prototyped it on the `yearbook` branch.

### Option 2: Paths (task-led), recommended
**Idea:** every Chap is a route from Westlake to somewhere. You browse routes, not records.
- **Home (student):** "Where do you want to go?" with your target colleges and fields as path cards, for example "University of Arkansas: 14 Chaps, 6 in software now". Then Ask a Chap.
- **Home (alum):** "Questions for you" first, then your class line and "Chaps in Austin".
- **Profile:** a vertical timeline with yard-line ticks: Westlake (class patch and activities) → college → each job with years → now. Shared points are highlighted in red ("you're both here"). Actions are pinned at the bottom.
- **Brand:** the yearbook's slab type, class patches and navy-on-paper printing, used to label the paths rather than as nostalgia.
- **Strength:** answers the main student question, makes the new jobs data worth collecting, and doesn't resemble LinkedIn.
- **Weakness:** the Paths explorer is the largest single piece of work.

### Option 3: The Chap Map (place-led)
**Idea:** see where Chaps live and work, city by city.
- **Home:** a map of Texas and the US with class-colored clusters, and your city first.
- **Profile:** a city-first card ("Arjun · Mountain View · Software at Google").
- **Strength:** visual and shareable.
- **Weakness:** students care more about colleges and careers than cities; it shows location data, the most sensitive field; and a map library is heavy on phones.

**Recommendation: Paths.** It is the only direction built around what students come to do, it uses the data the app now collects (jobs, colleges, activities), and it can carry the Yearbook's brand language so the Westlake identity comes along. The Map can come later as one filter inside Find.

---

## 4. Ranked plan (impact relative to effort)

| # | Change | Effort | Data or functionality change? |
|---|---|---|---|
| 1 | Design tokens: type scale with Sanchez headings, color roles, 44px minimum targets, one radius, Ivy removed | M | No |
| 2 | Four task tabs (Find · Ask · News · You), with a bottom bar on phones | M | No |
| 3 | Directory on phones: search first, filters in a sheet with per-group search, smart-search hints | M | No |
| 4 | Compact, private alumni card (no email fragment, LinkedIn or percentage) | M | No |
| 5 | Profile sheet with the path timeline | M | Uses job start and end years (optional today). **Flag:** college graduation year isn't collected. |
| 6 | One honest outreach composer (Ask anonymously vs Message by name) | M | **Flag:** real email delivery needs a server function; until then the copy must say messages arrive in ChapConnect |
| 7 | Role-aware Home ("your next step") | M | No |
| 8 | Toasts and inline confirms instead of 15 alert and confirm dialogs; skeleton loaders | S | No |
| 9 | Onboarding cut to 4 screens; optional details become a Home prompt | M | No (same fields, new order) |
| 10 | Admin: access check, sticky-column table, card list on phones | M | **Flag:** needs `supabase/admin_setup.sql` run and `is_admin` set |
| next | Paths explorer view | L | No (computed from existing profiles) |

## 5. Fix regardless of direction

1. **Admin has no access control in the app.** Anyone who taps "Admin sign-in" sees contacts and donations. Gate it on `is_admin` and remove the public link (keep `/admin`).
2. **The message dialog claims email delivery that doesn't happen**, and gives guests a fake reply-to address. Rewrite the copy now; real delivery is a server task.
3. **The developer button "Simulate Recipient Reply (Test Unlock)" is visible** on alumni cards. Remove it or hide it behind a dev flag.
4. **Privacy on cards:** stop showing partial emails and LinkedIn to every visitor. Show contact details only after both sides agree.
5. **Wrong match reasons for students:** "You both went to X" should read "X, where you're thinking of going".
6. **The welcome page says "For Westlake graduates"** but students can now sign up.
7. **Phone tab bar** hides half its tabs.
8. **Touch targets** under 44px across buttons, chips, icon buttons and text links.
9. **Old screens** (`/directory`, `/match`) still reachable in the old style; unused `BubbleCursor`, `ScrollMorphDemo` and `mockData`.
10. **15 `alert`/`confirm` dialogs**, including a "Log out of ChapConnect?" confirmation nobody needs.
