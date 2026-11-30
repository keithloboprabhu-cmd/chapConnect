// Work history helpers. A profile's jobs are saved in its meta as
// [{ company, role, location, start, end, current }], current job first.

// ── Resume / LinkedIn paste parser ─────────────────────────────────────────
// Every job on a resume or LinkedIn has a date range, so dates are the anchor:
// each date found starts a job, and the short heading lines around it (not the
// bullets) hold the title, company and place. Those headings get split on the
// usual separators (|, ·, tabs, " at ", dashes, commas) and each piece is
// sorted into title, company or location by the words in it.

const MON = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|spring|summer|fall|autumn|winter)\\.?';
const YEAR = "((?:19|20)\\d{2}|['’‘]\\d{2}(?!\\d))";
const POINT = `(?:(?:${MON},?\\s*|\\d{1,2}\\s*\\/\\s*)?${YEAR})`;
const INLINE = new RegExp(`(?:\\b${MON},?\\s*${YEAR}|,\\s*((?:19|20)\\d{2}))\\s*$`, 'i');
// '19 → 2019, '98 → 1998
const fullYear = (y) => (/^\d{4}$/.test(y) ? y : (Number(y.slice(1)) > 50 ? '19' : '20') + y.slice(1));
// LinkedIn page chrome that rides along when you copy a profile.
const NOISE = /^(company logo|logo|skills?:|show all|see (more|less)|…\s*see more|\d+ endorsements?|endorsed by|add media)/i;
const RANGE = new RegExp(`${POINT}\\s*(?:-|–|—|to|until|through)\\s*(?:${POINT}|(present|current|now|today|ongoing))`, 'i');
const SINGLE = new RegExp(`^\\(?${POINT}\\)?$`, 'i');
const DURATION = /\b\d+\s*(?:yrs?|years?|mos?|months?)\b(?:\s*\d+\s*(?:mos?|months?)\b)?/gi;
const EMPLOYMENT = /\b(full[- ]time|part[- ]time|internship|contract(?:or)?|self[- ]employed|freelance|seasonal|temporary|apprenticeship|permanent)\b/gi;
const BULLET = /^[•·▪◦●○■□►▸➢✓✔*\-–—]\s*/;
const SECTION_STOP = /^(education|skills|technical skills|certifications?|licen[cs]es|projects|awards|honou?rs|volunteer(ing)?( experience)?|languages|interests|references|publications|activities|summary|profile|about|objective|coursework)\b[:\s]*$/i;
const SECTION_START = /^((professional|work|relevant|employment|career)\s+)?(experience|history|employment)\b[:\s]*$/i;

const ROLE_WORDS = /\b(engineer\w*|developer|manager|director|analyst|intern(ship)?|associate|consultant|specialist|coordinator|assistant|lead|head of|vp|svp|evp|vice president|president|founder|co-?founder|ceo|cto|cfo|coo|cmo|officer|designer|scientist|researcher|teacher|professor|instructor|tutor|coach|nurse|physician|doctor|surgeon|attorney|lawyer|counsel|paralegal|accountant|auditor|architect|administrator|representative|rep|owner|partner|principal|fellow|editor|writer|reporter|producer|technician|supervisor|advisor|adviser|strategist|recruiter|clerk|cashier|server|barista|volunteer|captain|staff|chief|senior|junior|sr\.?|jr\.?|trainee|apprentice|resident|operator|agent|planner|buyer|banker|trader|programmer|swe|sde|pm|marketer|marketing|sales|product|operations|counselor|therapist|pharmacist|engineering|research|teaching|lifeguard|cook|chef|mentor|ambassador)\b/i;
const COMPANY_WORDS = /\b(inc|llc|ltd|l\.?p\.?|llp|pllc|corp|corporation|company|co|group|holdings|partners|capital|ventures|labs?|technologies|technology|tech|systems|solutions|services|logistics|bank|university|college|school|academy|isd|hospital|health|healthcare|clinic|institute|foundation|agency|studios?|consulting|global|international|associates|firm|media|networks|energy|pharmaceuticals?|industries|enterprises|department|dept|county|city of|state of|army|navy|marines|air force|church|club|council|center|centre|museum|restaurant|cafe|store|airlines?|motors|insurance|financial|bancorp|google|microsoft|amazon|apple|meta|facebook|dell|ibm|oracle|intel|tesla|nvidia|deloitte|mckinsey|accenture|walmart|target|h-e-b|heb)\b/i;
const US_STATE = /^(A[LKZR]|C[AOT]|D[EC]|FL|GA|HI|I[DLNA]|K[SY]|LA|M[EDAINSOT]|N[EVHJMYCD]|O[HKR]|PA|RI|S[CD]|T[NX]|UT|V[TA]|W[AVIY])$/;
const WORK_MODE = /^\(?(remote|hybrid|on-?site|in[- ]person)\)?$/i;

const isBullet = (s) => BULLET.test(s) || s.length > 110
  || (/\.$/.test(s) && !/\b(inc|co|ltd|corp|jr|sr)\.$/i.test(s) && s.split(/\s+/).length >= 3);
const findRange = (s) => {
  const m = s.match(RANGE);
  if (!m) return null;
  const ongoing = !!m[3];
  return { match: m[0], start: fullYear(m[1]), end: ongoing ? '' : fullYear(m[2]), current: ongoing };
};
const findSingle = (s) => {
  const m = s.trim().match(SINGLE);
  return m ? { match: m[0], start: fullYear(m[1]), end: fullYear(m[1]), current: false } : null;
};
// "Intern, Texas Capital Bank, Summer 2021": one date at the end of a heading.
const findInline = (s) => {
  const m = s.match(INLINE);
  if (!m) return null;
  const y = fullYear(m[1] || m[2]);
  return { match: m[0], start: y, end: y, current: false };
};
const findDate = (l) => findRange(l) || findSingle(l.replace(DURATION, '').replace(/[·|()]/g, ' ').trim()) || findInline(l);

function isLocation(seg) {
  if (WORK_MODE.test(seg)) return true;
  if (ROLE_WORDS.test(seg) || COMPANY_WORDS.test(seg)) return false;
  const parts = seg.split(/\s*,\s*/);
  if (parts.length < 2 || parts.length > 3) return /^(united states|usa|us|uk|canada|mexico|india|remote)$/i.test(seg);
  if (!parts.every(p => /^[A-Z][A-Za-z.' -]*$/.test(p))) return false;
  return US_STATE.test(parts[1]) || parts.length === 3 || /^[A-Z][a-z]+( [A-Z][a-z]+)*$/.test(parts[1]);
}

// "Apex Global Logistics, Chicago, IL" → ["Apex Global Logistics", "Chicago, IL"]
function splitTrailingLocation(seg) {
  const parts = seg.split(/\s*,\s*/);
  for (let k = Math.max(1, parts.length - 3); k < parts.length; k++) {
    const tail = parts.slice(k).join(', ');
    if (parts.slice(k).length >= 2 && isLocation(tail)) return [parts.slice(0, k).join(', '), tail];
  }
  return [seg, ''];
}

function segmentsOf(line) {
  return line
    .replace(/\((remote|hybrid|on-?site)\)/gi, ' | $1 ')
    .split(/\t+|\s{3,}|\s*[|·•]\s*|\s+[—–-]\s+|\s+(?:at|@)\s+/i)
    .map(s => s.replace(DURATION, '').replace(EMPLOYMENT, '').replace(/^[\s,;:()\-–—]+|[\s,;:()\-–—]+$/g, '').trim())
    .filter(s => s && /[a-z]/i.test(s));
}

// Sort heading pieces into title / company / location.
function classify(segs, viaAt) {
  let location = '';
  const rest = [];
  const COUNTRY = /,\s*(united states|usa|us|uk|united kingdom|canada|mexico|india)$/i;
  for (const raw of segs) {
    // "City, ST" or "City, State, Country" is a place; "Company, City, ST" is not.
    if (isLocation(raw) && (raw.split(',').length < 3 || COUNTRY.test(raw) || WORK_MODE.test(raw))) { location = location || raw; continue; }
    const [body, loc] = splitTrailingLocation(raw);
    if (loc) location = location || loc;
    rest.push(body);
  }
  // A lone "Title, Company" piece.
  if (rest.length === 1 && rest[0].includes(',')) {
    const [a, ...b] = rest[0].split(/\s*,\s*/);
    const tail = b.join(', ');
    if (tail && !/^(inc|llc|ltd|corp|co)\.?$/i.test(tail)) rest.splice(0, 1, a, tail);
  }
  if (rest.length === 0) return { role: '', company: '', location };
  if (rest.length === 1) {
    const only = rest[0];
    return ROLE_WORDS.test(only) && !COMPANY_WORDS.test(only)
      ? { role: only, company: '', location }
      : COMPANY_WORDS.test(only) ? { role: '', company: only, location } : { role: only, company: '', location };
  }
  const score = (s) => (ROLE_WORDS.test(s) ? 1 : 0) - (COMPANY_WORDS.test(s) ? 1 : 0);
  let ri = 0;
  if (!viaAt) {
    // Title-first is the default (LinkedIn, most resumes); swap only when the
    // words clearly say the first piece is the company.
    const best = rest.reduce((b, s, i) => (score(s) > score(rest[b]) ? i : b), 0);
    ri = score(rest[best]) > score(rest[0]) ? best : 0;
  }
  const others = rest.filter((_, i) => i !== ri);
  const company = others.find(s => COMPANY_WORDS.test(s)) || others[0];
  return { role: rest[ri], company, location };
}

/**
 * Pull jobs out of text pasted from a LinkedIn Experience section or a résumé.
 * Works with any common layout as long as each job has dates on it.
 * Falls back to "Role at Company" lines with no dates.
 */
export function parseExperience(text) {
  const all = String(text || '').replace(/\r/g, '').split('\n').map(l => l.replace(/ /g, ' ').trim())
    .filter(Boolean)
    .filter(l => !NOISE.test(l))
    // LinkedIn copies many lines twice (visible text + screen-reader text).
    .filter((l, i, a) => l !== a[i - 1]);

  // Keep only the experience part when a whole resume is pasted.
  const lines = [];
  let skipping = false;
  for (const l of all) {
    const bare = l.replace(/[:\s]+$/, '');
    if (SECTION_START.test(bare)) { skipping = false; continue; }
    if (SECTION_STOP.test(bare) && bare.length < 40) { skipping = true; continue; }
    if (!skipping) lines.push(l);
  }

  const kind = lines.map(l => {
    if (isBullet(l)) return 'bullet';
    if (findDate(l)) return 'date';
    return 'head';
  });
  const dateIdx = kind.map((k, i) => (k === 'date' ? i : -1)).filter(i => i >= 0);
  const used = new Set();
  const jobs = [];
  let groupCompany = '';

  dateIdx.forEach((d, n) => {
    const line = lines[d];
    const dates = findDate(line);
    const own = line.replace(dates.match, ' ').replace(DURATION, ' ');
    const heads = [];
    let grouped = false;
    // Heading lines above the date, up to the previous job's bullets or dates.
    for (let j = d - 1, taken = 0; j >= 0 && taken < 3; j--) {
      if (kind[j] !== 'head' || used.has(j)) break;
      const segs = segmentsOf(lines[j]);
      if (segs.length === 0) { grouped = true; used.add(j); continue; } // "Full-time · 5 yrs"
      heads.unshift(lines[j]); used.add(j); taken++;
    }
    let segs = [...heads.flatMap(segmentsOf), ...segmentsOf(own)];
    let picked = classify(segs, heads.some(h => /\s(at|@)\s/i.test(h)) || /\s(at|@)\s/i.test(own));

    // Some resumes put the title on the line after the dates.
    const next = d + 1;
    const nextDate = dateIdx[n + 1] ?? Infinity;
    if ((!picked.role || !picked.company) && kind[next] === 'head' && !used.has(next)
      // ...unless that line is the next job's heading (only headings until its dates).
      && (nextDate === Infinity || kind.slice(next + 1, nextDate).some(k => k !== 'head'))) {
      used.add(next);
      segs = [...segs, ...segmentsOf(lines[next])];
      picked = classify(segs, false);
    }

    // A place on its own line just under the dates belongs to this job.
    const after = used.has(d + 1) ? d + 2 : d + 1;
    if (kind[after] === 'head' && !used.has(after) && segmentsOf(lines[after]).every(isLocation) && segmentsOf(lines[after]).length) {
      used.add(after);
      if (!picked.location) picked.location = segmentsOf(lines[after])[0];
    }

    // LinkedIn lists several roles at one company under one company heading.
    if (grouped && picked.company && !picked.role) { groupCompany = picked.company; return; }
    if (grouped && picked.company) groupCompany = picked.company;
    if (!picked.company && groupCompany) picked.company = groupCompany;
    // A role listed under the same company heading as the job before it.
    if (!picked.company && picked.role && jobs.length) picked.company = jobs[jobs.length - 1].company;
    if (!grouped && heads.length + segmentsOf(own).length > 1) groupCompany = '';

    if (picked.role || picked.company) {
      jobs.push({
        role: picked.role,
        company: picked.company,
        location: picked.location,
        start: dates.start,
        end: dates.end,
        current: dates.current,
      });
    }
  });

  // No dates anywhere: fall back to "Role at Company" lines.
  if (jobs.length === 0) {
    for (const l of lines) {
      const at = l.match(/^(.{2,60}?)\s+(?:at|@)\s+(.{2,60})$/i);
      if (at && !isBullet(l)) {
        const [company, location] = splitTrailingLocation(at[2].replace(/\s*[·|].*$/, ''));
        jobs.push({ role: at[1].trim(), company: company.trim(), location, start: '', end: '', current: false });
      }
    }
  }
  return jobs;
}

export const yearsLabel = (j) => (j.start ? `${j.start}–${j.current ? 'now' : (j.end || '')}` : '');
