// A Chap's school and work in order (Westlake, college, now), and where they
// meet yours. Used by the Chap cards and the You tab.

const CLEAN = /\s*\(\d+% weight\)/g;

/** Short, readable names for long college names, for tight labels. */
const KNOWN = {
  'University of Texas at Austin': 'UT Austin',
  'Texas A&M University': 'Texas A&M',
  'Southern Methodist University': 'SMU',
  'Texas Christian University': 'TCU',
  'University of Mississippi': 'Ole Miss',
  'Massachusetts Institute of Technology': 'MIT',
  'University of California, Los Angeles': 'UCLA',
  'University of Southern California': 'USC',
  'United States Naval Academy': 'Naval Academy',
  'Louisiana State University': 'LSU',
  'California Institute of Technology': 'Caltech',
  'University of Pennsylvania': 'Penn',
  'Johns Hopkins University': 'Johns Hopkins',
  'University of Chicago': 'UChicago',
};
export function shortSchool(name = '', max = 22) {
  if (KNOWN[name]) return KNOWN[name];
  let s = String(name).replace(/ Community College$/, ' CC').replace(/: The University of the South$/, '').replace(/^The /, '').replace(/^University of /, 'U of ').replace(/ University$/, '');
  if (s.length > max) s = `${s.slice(0, max - 1).trimEnd()}…`;
  return s;
}

/**
 * Which of a Chap's stops you share, read from the match threads.
 * Westlake is always shared; college and work only when the threads say so.
 */
export function sharedStops(threads = []) {
  const t = threads.map((x) => String(x).replace(CLEAN, '')).join(' | ');
  return {
    college: /You both went to/.test(t),
    nearCollege: /Similar colleges/.test(t),
    work: /You both work in|Similar line of work/.test(t),
    city: (t.match(/You're both in ([^|]+)/) || [])[1]?.trim() || null,
    major: /You both studied/.test(t),
  };
}

/** The trail itself: Westlake, then college, then work. Missing stops are left out. */
export function trailStops(c = {}, shared = null) {
  const stops = [{
    kind: 'High school', label: 'Westlake', sub: c.gradYear ? `Class of ${c.gradYear}` : 'High school', shared: !!shared,
  }];
  if (c.primarySchool) {
    stops.push({
      kind: 'College', label: shortSchool(c.primarySchool), full: c.primarySchool, sub: c.primaryMajor || '', shared: !!shared?.college,
    });
  }
  const work = c.company || c.primaryCareer;
  if (work) {
    stops.push({
      kind: 'Now', label: work, sub: c.location || '', shared: !!shared?.work,
    });
  }
  return stops;
}

/**
 * One plain sentence about where your trails meet and part, used in place of
 * a generic match reason. Empty when Westlake is all you share: every Chap
 * shares that, so saying it on every card says nothing.
 */
export function trailVerdict(threads = []) {
  const s = sharedStops(threads);
  const extra = threads.map((x) => String(x).replace(CLEAN, '')).find((x) => /at Westlake|loved|Same class|classes apart|around the same time/.test(x));
  let line = '';
  if (s.college && s.work) line = `Same college and same field as you.`;
  else if (s.college) line = `Went to the same college as you.`;
  else if (s.work) line = `Works in the same field as you.`;
  else if (s.nearCollege) line = `Went to a college like yours.`;
  const more = s.city ? `You both live in ${s.city.replace(/,.*$/, '')}.` : extra ? `${extra}.` : '';
  return [line, more].filter(Boolean).join(' ');
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * What you and a Chap have in common, one short label each, in the order life
 * happened: Westlake, college, work, city. Read from the match threads, so it
 * never claims anything the matcher didn't find. At most `max`.
 */
export function commonPoints(threads = [], max = 4) {
  const out = { school: [], college: [], work: [], city: [] };
  for (const raw of threads) {
    const t = String(raw).replace(CLEAN, '');
    let m;
    if ((m = t.match(/^You both did (.+) at Westlake$/))) out.school.push(...m[1].split(/ and (?=[A-Z])/));
    else if ((m = t.match(/^You both loved (.+)$/))) out.school.push(m[1]);
    else if ((m = t.match(/^Same class, (\d+)/))) out.school.unshift(`Class of ${m[1]}`);
    else if (/same time/.test(t)) out.school.unshift('Same years at Westlake');
    else if ((m = t.match(/^You both went to (.+)$/))) out.college.unshift(shortSchool(m[1]));
    else if ((m = t.match(/^You both studied (.+)$/))) out.college.push(m[1]);
    else if ((m = t.match(/^You both work in (.+)$/))) out.work.push(cap(m[1]));
    else if ((m = t.match(/^You're both in ([^,]+)/))) out.city.push(m[1]);
    else if ((m = t.match(/^Lives in ([^,]+).*a city you're considering/))) out.city.push(m[1]);
  }
  // One from each part of life first, then a second where there's room.
  const lists = [out.school, out.college, out.work, out.city];
  const keep = lists.map((l) => l.slice(0, 1));
  for (let i = 1; keep.flat().length < max && lists.some((l) => l[i]); i += 1) {
    lists.forEach((l, k) => { if (l[i] && keep.flat().length < max) keep[k].push(l[i]); });
  }
  const points = [...new Set(keep.flat())];
  return points.length ? points : ['Westlake'];
}
