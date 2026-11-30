import { useId } from 'react';

/**
 * Hill Country motifs for the design pass: small flat screenprint marks in
 * the poster palette, drawn inline so they stay sharp, cost no requests and
 * carry no outside artwork. Each has one job:
 *   Contours       quiet topographic lines behind a section
 *   MileMarker     a numbered step (onboarding)
 *   Pennant        a kind of group (Groups)
 *   Warbler        a golden-cheeked warbler on Ashe juniper, for a small moment of delight (Ask)
 *   Stamp          a passport stamp for something finished (profile)
 *   PostageStamp   the one "Greetings from" moment (News)
 *   BridgeMark     an arch bridge for connecting two people (Match)
 *   RoadMap        survey-map linework of the roads around the school (Directory)
 *   DuskSky        Violet Crown bands behind the footer hills
 * Colours come from the poster palette in scripts/hills_art; the dusk tints
 * are the only additions, for the Violet Crown.
 */

const INK = {
  navy: '#102047', red: '#C8102E', paper: '#F4EEE1', card: '#FFFDF8',
  r2: '#24365E', r3: '#46597F', r4: '#7C8BA8',
  sky1: '#F6E9CC', sky2: '#F3DDA8', gold: '#F0A81E',
  oak: '#3E5638', bluff: '#E6DAC0', strata: '#BFA97C', lake: '#6F86B1',
  rust: '#8A4527', bark: '#4E2615',
};
const SIGN = "'Barlow Semi Condensed', 'Libre Franklin', sans-serif";
const SERIF = 'Besley, Georgia, serif';
// A typewriter face from the system, for map labels only, so nothing loads.
const TYPE = "'Courier New', Courier, monospace";

// useId gives characters that are awkward in url(#…) references; keep it plain.
const useSvgId = () => `m${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

const RINGS = [
  'M668 320C670 326 657 335 650 340C642 344 630 343 622 346C614 350 609 358 600 360C591 362 577 361 568 358C559 355 547 348 546 342C544 335 557 326 559 320C561 314 555 307 559 304C563 301 578 305 585 302C592 300 593 290 600 288C607 286 620 286 627 288C633 291 632 299 639 304C646 310 666 314 668 320Z',
  'M698 320C702 331 700 347 691 356C683 366 664 374 649 378C634 383 616 382 600 382C584 382 566 383 551 378C536 374 516 365 511 356C505 346 513 330 518 320C523 310 532 302 541 296C549 290 560 289 570 284C580 279 589 270 600 268C611 267 625 272 637 276C649 280 662 284 673 291C683 298 695 309 698 320Z',
  'M737 320C738 335 729 354 716 366C704 379 682 389 663 395C643 402 621 406 600 405C579 405 559 399 539 393C519 386 492 379 481 367C471 355 472 334 477 320C481 306 496 293 509 284C521 274 536 268 551 262C567 256 584 250 600 249C616 249 631 256 650 260C669 265 697 266 712 276C726 285 736 305 737 320Z',
  'M782 320C786 340 776 367 759 383C742 400 709 411 683 419C656 427 628 429 600 430C572 430 538 432 513 423C489 415 462 396 451 379C441 362 446 337 452 320C458 303 473 287 487 275C502 263 521 255 539 248C558 240 578 234 600 232C622 231 646 232 669 237C692 243 719 251 738 265C757 279 779 300 782 320Z',
  'M815 320C818 344 806 374 787 394C768 415 734 433 702 442C671 452 634 450 600 450C566 450 530 451 498 442C467 433 423 416 410 395C398 375 413 341 422 320C431 299 449 281 467 267C484 252 505 241 527 233C550 225 573 221 600 218C627 215 659 209 688 215C716 221 749 235 770 252C791 270 812 296 815 320Z',
  'M870 320C875 350 864 392 838 415C812 438 756 448 717 459C677 470 640 479 600 480C560 481 516 476 479 464C442 452 395 432 379 408C363 384 373 345 383 320C394 295 420 275 441 257C462 239 483 222 510 212C536 202 568 197 600 195C632 193 667 191 702 198C736 206 779 217 807 238C835 258 865 290 870 320Z',
  'M905 320C910 354 897 400 869 427C841 454 780 469 735 481C690 493 646 498 600 499C554 501 500 502 459 489C417 475 369 447 351 419C333 391 342 349 352 320C362 291 386 264 411 245C436 225 470 215 502 203C533 190 565 171 600 167C635 164 674 174 714 184C754 193 806 203 838 225C870 248 900 286 905 320Z',
  'M943 320C950 358 938 411 907 442C876 473 806 492 755 505C704 518 652 521 600 521C548 521 492 520 445 505C397 491 336 465 314 434C293 403 305 353 317 320C330 287 359 258 388 236C416 213 453 200 489 187C524 174 560 159 600 155C640 152 687 154 731 164C775 173 830 188 865 214C900 241 936 282 943 320Z',
  'M994 320C1002 363 979 421 943 456C906 492 834 516 777 531C720 546 658 548 600 548C542 547 480 545 426 528C372 512 301 483 277 449C252 414 263 357 279 320C294 283 336 253 368 228C400 202 433 183 471 166C510 150 554 135 600 131C646 127 699 131 749 142C798 154 858 171 899 201C940 231 987 277 994 320Z',
  'M1027 320C1034 366 1006 427 967 466C929 505 857 537 796 554C735 572 666 571 600 572C534 572 458 577 401 557C344 538 283 496 258 456C234 416 243 360 257 320C271 280 309 246 341 217C374 188 411 163 454 146C497 128 548 116 600 112C652 108 711 109 766 122C820 135 883 157 926 190C970 223 1020 274 1027 320Z',
  'M1075 320C1085 371 1058 443 1014 485C969 526 877 551 808 568C739 586 671 588 600 590C529 592 447 599 382 580C318 561 242 517 213 474C184 431 193 364 210 320C228 276 277 237 317 207C356 177 402 160 449 140C496 119 544 92 600 85C656 79 725 84 784 100C844 115 906 142 954 179C1003 216 1065 269 1075 320Z',
  'M1106 320C1114 376 1094 453 1048 498C1001 543 902 572 827 591C753 611 678 612 600 614C522 616 430 627 361 606C292 584 215 532 186 485C157 437 169 367 188 320C207 273 260 235 300 201C340 166 377 135 427 113C477 91 538 74 600 69C662 65 730 70 796 85C863 101 947 122 998 161C1050 201 1097 264 1106 320Z',
  'M1147 320C1156 380 1126 460 1077 510C1027 560 930 597 851 620C771 642 684 646 600 647C516 648 420 649 345 625C269 601 178 552 146 501C113 450 129 371 151 320C174 269 235 229 279 192C323 155 361 123 415 99C468 75 534 53 600 48C666 42 742 49 812 66C883 84 965 110 1021 153C1076 195 1137 260 1147 320Z',
  'M1200 320C1211 384 1172 473 1117 526C1061 579 952 613 865 637C779 661 689 667 600 668C511 668 410 668 331 642C251 615 159 563 123 510C87 456 95 375 114 320C134 265 195 217 243 178C291 138 342 108 402 83C461 58 530 32 600 26C670 21 750 33 824 52C899 71 987 97 1049 141C1112 186 1188 256 1200 320Z',
];

/**
 * Topographic contour lines for a quiet section background. The lines take
 * the text colour, so set colour and opacity with classes (for example
 * `text-ink/10`). Every fifth line is an index contour, drawn heavier as on
 * a survey map; `benchmark` adds the survey triangle at the summit.
 */
export function Contours({ className = '', benchmark = false, align = 'xMaxYMax' }) {
  return (
    <svg viewBox="0 0 800 500" preserveAspectRatio={`${align} slice`} className={`pointer-events-none ${className}`} aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor">
        {RINGS.map((d, i) => <path key={i} d={d} strokeWidth={(i + 1) % 5 === 0 ? 1.7 : 0.9} vectorEffect="non-scaling-stroke" />)}
      </g>
      {benchmark && (
        <g>
          <path d="M600 309L609 324H591Z" fill={INK.red} />
          <circle cx="600" cy="319" r="1.8" fill={INK.paper} />
        </g>
      )}
    </svg>
  );
}

/** A mile-marker post for a numbered step: navy once passed, red where you are, open ahead. */
export function MileMarker({ n, state = 'ahead', size = 28, className = '' }) {
  const body = state === 'done' ? INK.navy : state === 'here' ? INK.red : INK.card;
  const figure = state === 'ahead' ? INK.navy : INK.card;
  return (
    <svg width={size} height={Math.round(size * 1.4)} viewBox="0 0 30 42" className={`shrink-0 ${className}`} aria-hidden="true" focusable="false">
      <rect x="12.5" y="26" width="5" height="15" fill={INK.bark} />
      <rect x="4.5" y="3.5" width="24" height="25" rx="3" fill={state === 'done' ? INK.red : INK.navy} opacity={state === 'ahead' ? 0.3 : 1} />
      <rect x="2" y="1" width="24" height="25" rx="3" fill={body} stroke={INK.navy} strokeWidth="1.5" />
      <text x="14" y="18.6" textAnchor="middle" fontFamily={SERIF} fontWeight="800" fontSize="14" fill={figure}>{n}</text>
    </svg>
  );
}

/** A felt pennant on a stick, for marking a kind of group. */
const PENNANT_TONES = { navy: INK.navy, red: INK.red, oak: INK.oak, gold: INK.gold };
export function Pennant({ tone = 'navy', className = '' }) {
  return (
    <svg viewBox="0 0 46 26" className={`inline-block w-[46px] h-[26px] shrink-0 ${className}`} aria-hidden="true" focusable="false">
      <rect x="1" y="0" width="2.4" height="26" rx="1" fill={INK.bark} />
      <path d="M8.5 3L44 13L8.5 23Z" fill={INK.navy} opacity={tone === 'navy' ? 0.35 : 1} />
      <path d="M6 1.5L42 12L6 22.5Z" fill={PENNANT_TONES[tone] || INK.navy} />
      <path d="M10 5.6L31 12L10 18.4" fill="none" stroke={INK.paper} strokeWidth="1" strokeDasharray="2 1.8" />
      <rect x="3.4" y="1.5" width="4.6" height="21" fill={INK.paper} stroke={INK.navy} strokeWidth="1" />
    </svg>
  );
}

/**
 * A golden-cheeked warbler on a sprig of Ashe juniper. The bird nests only
 * in the cedar brakes of the Hill Country, Wild Basin among them, so it is
 * the local in-joke: use it small, once, where something good happens.
 */
export function Warbler({ className = '', title }) {
  return (
    <svg viewBox="0 0 80 56" className={`shrink-0 ${className}`} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} focusable="false">
      <path d="M4 45C22 42.5 46 43 77 47" fill="none" stroke={INK.bark} strokeWidth="2.4" strokeLinecap="round" />
      <g fill="none" strokeLinecap="round">
        <path d="M11 44L7.5 35.5M9.4 40.2L4.2 37.6M8.6 38L11.8 33.6M15.5 43.8L19.6 38.6M17.4 41.2L22.6 40.2M64 45.6L71.2 40.2M67.6 43L68.8 38.2M68.8 41.4L74.6 42.2M70 46.6L73.6 52.6M71.8 49.6L76.4 50" stroke={INK.oak} strokeWidth="3" />
        <path d="M11 44L7.5 35.5M9.4 40.2L4.2 37.6M8.6 38L11.8 33.6M15.5 43.8L19.6 38.6M17.4 41.2L22.6 40.2M64 45.6L71.2 40.2M67.6 43L68.8 38.2M68.8 41.4L74.6 42.2M70 46.6L73.6 52.6M71.8 49.6L76.4 50" stroke="#6B8A5E" strokeWidth="1.1" strokeDasharray="1 1.5" />
      </g>
      <g fill={INK.r4}>
        <circle cx="7" cy="34.4" r="1.7" /><circle cx="20.4" cy="37.6" r="1.7" /><circle cx="3.8" cy="37" r="1.7" /><circle cx="75.4" cy="42.4" r="1.7" /><circle cx="74.2" cy="53.4" r="1.7" />
      </g>
      <path d="M50 29.5L71 36.5L69.6 40.4L49.5 34.5Z" fill={INK.navy} />
      <path d="M20 22C20 30 26 37 37 38C44 38.6 50 36 53 33L53 28C47 24 40 20 31 14Z" fill={INK.card} stroke={INK.navy} strokeWidth="1.1" />
      <g stroke={INK.navy} strokeWidth="1.1" strokeLinecap="round"><path d="M31 33.5l4.5 1.6" /><path d="M37 34.8l4.5 1.2" /><path d="M43 34.6l4 .6" /></g>
      <path d="M29 17.5C38 19.5 47 24.5 54.5 31C46.5 33.2 38 32.2 31.5 27.8Z" fill={INK.navy} />
      <g stroke={INK.card} strokeWidth="1.5" strokeLinecap="round"><path d="M38.6 21.6L36.2 26.4" /><path d="M43.6 24L41.4 28.6" /></g>
      <path d="M18.6 21C19.5 25.2 22.2 28.6 26.2 30C27.2 26.6 27.1 23.6 26.2 21.4C23.6 22.6 21 22.4 18.6 21Z" fill={INK.navy} />
      <circle cx="24.8" cy="18.4" r="6.6" fill={INK.gold} />
      <path d="M17.4 16.6C18.4 11.6 21.8 10.4 24.9 10.9C28.4 11.4 30.6 14 30.7 17C27 15.6 22 15.2 17.4 16.6Z" fill={INK.navy} />
      <path d="M18.6 18.4L30.2 19.6" stroke={INK.navy} strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="21.9" cy="18.3" r="1.2" fill={INK.navy} /><circle cx="21.6" cy="17.9" r=".4" fill={INK.card} />
      <path d="M18.2 17.6L13.6 19L18.2 20.3Z" fill={INK.navy} />
      <g stroke={INK.navy} strokeWidth="1" strokeLinecap="round"><path d="M36.5 37.6L35.8 43.4" /><path d="M40.8 37.8L41.2 43.6" /></g>
    </svg>
  );
}

/**
 * A passport stamp for something finished: words run round the rim, a short
 * line sits in the middle. Slightly turned, as a stamp lands by hand.
 * `tone`: red, navy, or ink (the text colour, which also reads in dark mode).
 */
export function Stamp({ top, bottom, center, sub, tone = 'red', size = 112, className = '', label }) {
  const id = useSvgId();
  const ink = tone === 'ink' ? 'currentColor' : tone === 'navy' ? INK.navy : INK.red;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={`shrink-0 ${className}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false">
      <defs>
        <path id={`${id}t`} d="M18 60A42 42 0 0 1 102 60" />
        <path id={`${id}b`} d="M14 60A46 46 0 0 0 106 60" />
      </defs>
      <g transform="rotate(-9 60 60)" opacity=".9">
        <g fill="none" stroke={ink}>
          <circle cx="60" cy="60" r="56" strokeWidth="3" />
          <circle cx="60" cy="60" r="51" strokeWidth="1" />
          <circle cx="60" cy="60" r="31" strokeWidth="1.2" />
        </g>
        <g fill={ink}>
          <text fontFamily={SIGN} fontWeight="700" fontSize="10.5" letterSpacing="1.4"><textPath href={`#${id}t`} startOffset="50%" textAnchor="middle">{top}</textPath></text>
          <text fontFamily={SIGN} fontWeight="700" fontSize="10.5" letterSpacing="1.4"><textPath href={`#${id}b`} startOffset="50%" textAnchor="middle">{bottom}</textPath></text>
          <path d="M11.5 60l3-3 3 3-3 3zM102.5 60l3-3 3 3-3 3z" />
          <text x="60" y={sub ? 63 : 67} textAnchor="middle" fontFamily={SERIF} fontWeight="800" fontSize="19">{center}</text>
          {sub && <text x="60" y="76" textAnchor="middle" fontFamily={SIGN} fontWeight="700" fontSize="8.5" letterSpacing=".8">{sub}</text>}
        </g>
      </g>
    </svg>
  );
}

// Perforation holes round a 100 x 124 stamp.
const HOLES = [
  ...Array.from({ length: 13 }, (_, i) => [2 + i * 8, 0]),
  ...Array.from({ length: 13 }, (_, i) => [2 + i * 8, 124]),
  ...Array.from({ length: 16 }, (_, i) => [0, 2 + i * 8]),
  ...Array.from({ length: 16 }, (_, i) => [100, 2 + i * 8]),
];

/**
 * A postage stamp with a perforated edge and a live oak on the hills,
 * cancelled with a postmark that takes the text colour. The site's one
 * "Greetings from" moment.
 */
export function PostageStamp({ className = '', year = new Date().getFullYear() }) {
  const id = useSvgId();
  return (
    <svg viewBox="-4 -8 150 142" className={`shrink-0 ${className}`} aria-hidden="true" focusable="false">
      <defs>
        <mask id={`${id}m`}>
          <rect x="0" y="0" width="100" height="124" fill="#fff" />
          {HOLES.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.8" fill="#000" />)}
        </mask>
      </defs>
      <g transform="rotate(-4 50 62)">
        <rect x="3" y="3" width="100" height="124" fill={INK.navy} opacity=".18" mask={`url(#${id}m)`} transform="translate(3 3)" />
        <rect x="0" y="0" width="100" height="124" fill={INK.card} mask={`url(#${id}m)`} />
        <rect x="9" y="9" width="82" height="86" fill={INK.sky1} />
        <rect x="9" y="9" width="82" height="22" fill={INK.sky2} />
        <circle cx="68" cy="44" r="11" fill={INK.gold} />
        <path d="M9 52C22 45 34 50 46 46C58 42 72 48 91 43V95H9Z" fill={INK.r4} />
        <path d="M9 64C24 58 38 62 52 58C66 54 78 60 91 56V95H9Z" fill={INK.r3} />
        <path d="M9 78C26 73 44 77 60 73C72 70 82 74 91 72V95H9Z" fill={INK.r2} />
        <path d="M23.5 66C19 61 23 54 29.5 55.5C31 50.5 39 49 43 53C47.5 49.5 55 52 55 57.5C60 58 61.5 64.5 57 66.5C51 69 30 69 23.5 66Z" fill={INK.oak} />
        <path d="M38 67L39.4 77H42.6L41.6 67Z" fill={INK.bark} />
        <rect x="9" y="9" width="82" height="86" fill="none" stroke={INK.navy} strokeWidth="1.2" />
        <text x="50" y="110" textAnchor="middle" fontFamily={SIGN} fontWeight="700" fontSize="9" letterSpacing=".9" fill={INK.navy}>WEST LAKE HILLS, TEX.</text>
      </g>
      <g transform="translate(114 30) rotate(-14)" fill="none" stroke="currentColor" opacity=".72">
        <circle r="19" strokeWidth="1.5" />
        <circle r="14.5" strokeWidth=".8" />
        <text y="3.6" textAnchor="middle" stroke="none" fill="currentColor" fontFamily={SIGN} fontWeight="700" fontSize="10.5">{year}</text>
        <path d="M-74 -9c6-4 12 4 18 0s12 4 18 0 12 4 18 0M-74 -1c6-4 12 4 18 0s12 4 18 0 12 4 18 0M-74 7c6-4 12 4 18 0s12 4 18 0 12 4 18 0" strokeWidth="1.3" />
      </g>
    </svg>
  );
}

/**
 * An arch bridge between two limestone bluffs: the deck runs through the
 * arch, nothing stands in the water. Sits between two people on Match. On a
 * navy ground pass `deck` and `hangers` in a light ink, or the deck vanishes.
 */
const HANGERS = [[62, 22.1], [70, 17.9], [80, 16], [90, 17.9], [98, 22.1]];
export function BridgeMark({ className = '', deck = INK.navy, hangers = INK.bark }) {
  return (
    <svg viewBox="0 0 160 64" className={`shrink-0 ${className}`} aria-hidden="true" focusable="false">
      <rect x="30" y="42" width="100" height="22" fill={INK.lake} />
      <path d="M52 50h14M88 55h16M62 59h10" stroke={INK.paper} strokeWidth="1.4" strokeLinecap="round" />
      <path d="M0 29H40L35 64H0Z" fill={INK.bluff} />
      <path d="M120 29H160V64H125Z" fill={INK.bluff} />
      <path d="M0 40H38.4M0 51H36.9M121.6 40H160M123.1 51H160" stroke={INK.strata} strokeWidth="1.3" />
      <g stroke={hangers} strokeWidth="1">
        {HANGERS.map(([x, y]) => <path key={x} d={`M${x} ${y}V27`} />)}
        <path d="M46 31V37.7M114 31V37.7" />
      </g>
      <path d="M40 46Q80-14 120 46" fill="none" stroke={INK.rust} strokeWidth="3.4" />
      <rect x="6" y="26" width="148" height="4" fill={deck} />
    </svg>
  );
}

/**
 * Survey-map linework of the roads round the school: Lake Austin across the
 * top, Loop 360 crossing it at the bridge, Bee Cave Road and Westbank Drive,
 * typewriter labels and a north arrow. Drawn for a wide band with the map on
 * the right. Roads and labels take the text colour; `ground` is the colour
 * between a road's edges, so pass the band's background. `fit` is the
 * preserveAspectRatio: the default fills the box, 'xMaxYMax meet' keeps the
 * whole map in the bottom-right corner. The shield is a plain marker, not a
 * real highway sign.
 */
const LOOP_360 = 'M420 200C432 160 452 130 460 100C468 72 474 54 482 0';
export function RoadMap({ className = '', ground = INK.paper, fit = 'xMaxYMid slice' }) {
  const id = useSvgId();
  return (
    <svg viewBox="0 0 900 200" preserveAspectRatio={fit} className={`pointer-events-none ${className}`} aria-hidden="true" focusable="false">
      <defs>
        <path id={`${id}lake`} d="M300 60C380 46 440 72 520 62C600 52 660 32 750 40C830 47 870 62 900 58" />
        <path id={`${id}bc`} d="M300 172C420 162 520 182 630 162C730 144 820 150 900 134" />
        <path id={`${id}wb`} d="M459 108C492 114 540 121 572 129C600 136 620 147 630 161" />
      </defs>
      <g transform="translate(470 -66) scale(.55)" fill="none" stroke="currentColor" opacity=".45">
        {RINGS.slice(0, 10).map((d, i) => <path key={i} d={d} strokeWidth={(i + 1) % 5 === 0 ? 1.4 : 0.8} vectorEffect="non-scaling-stroke" />)}
      </g>
      <use href={`#${id}lake`} fill="none" stroke={INK.lake} strokeWidth="12" opacity=".55" />
      <g fill="none" stroke="currentColor" strokeLinecap="round">
        <path d={LOOP_360} strokeWidth="5" />
        <use href={`#${id}bc`} strokeWidth="5" />
        <use href={`#${id}wb`} strokeWidth="3.6" />
      </g>
      <g fill="none" stroke={ground} strokeLinecap="round">
        <path d={LOOP_360} strokeWidth="2.2" />
        <use href={`#${id}bc`} strokeWidth="2.2" />
        <use href={`#${id}wb`} strokeWidth="1.4" />
      </g>
      <path d="M465 63Q474 49 483 63" fill="none" stroke={INK.rust} strokeWidth="2.2" />
      <g fontFamily={TYPE} fontSize="11" fontWeight="700" letterSpacing="1.5" fill="currentColor">
        <text dy="-8"><textPath href={`#${id}bc`} startOffset="66%">BEE CAVE RD</textPath></text>
        <text dy="-7"><textPath href={`#${id}wb`} startOffset="4%">WESTBANK DR</textPath></text>
        <text dy="-10" fontStyle="italic" fill={INK.lake}><textPath href={`#${id}lake`} startOffset="60%">LAKE AUSTIN</textPath></text>
      </g>
      <g transform="translate(404 150)">
        <path d="M-13-11H13V2C13 9.5 7 13.5 0 16C-7 13.5-13 9.5-13 2Z" fill={INK.card} stroke={INK.navy} strokeWidth="1.5" />
        <text y="4" textAnchor="middle" fontFamily={SERIF} fontWeight="800" fontSize="10" fill={INK.navy}>360</text>
      </g>
      <g transform="translate(560 126)">
        <path d="M0-7L7 0L0 7L-7 0Z" fill={INK.red} />
        <text x="-4" y="24" fontFamily={TYPE} fontSize="10.5" fontWeight="700" letterSpacing=".6" fill="currentColor">WESTLAKE HIGH</text>
      </g>
      <g transform="translate(866 116)" fill="currentColor">
        <path d="M0-22L6-2H-6Z" />
        <text y="12" textAnchor="middle" fontFamily={TYPE} fontSize="11" fontWeight="700">N</text>
      </g>
    </svg>
  );
}

/**
 * Violet Crown: the band of dusk light on the hills west of Austin, as flat
 * screenprint bands with a low sun, behind the footer's ground art. In dark
 * mode the bands deepen and the sun becomes the moon. Give it a position and
 * size with `className` (the footer uses `absolute inset-0`).
 */
export function DuskSky({ className = '' }) {
  return (
    <div aria-hidden="true" className={`flex flex-col ${className}`}>
      <div className="flex-[3] bg-[#B3A6CC] dark:bg-[#272350]" />
      <div className="flex-[2] bg-[#D4B1C6] dark:bg-[#3A3160]" />
      <div className="flex-[2] bg-[#EDC3AC] dark:bg-[#56406A]" />
      <div className="flex-[5] bg-[#F3DDA8] dark:bg-[#6E4C6C]" />
      <span className="absolute left-[11%] bottom-[22%] block aspect-square w-[58px] sm:w-[88px] rounded-full bg-[#F0A81E] dark:bg-[#E6DAC0]" />
    </div>
  );
}
