// Work history helpers. A profile's jobs are saved in its meta as
// [{ company, role, location, start, end, current }], current job first.

/**
 * Pull jobs out of text pasted from a LinkedIn Experience section or a résumé.
 * Handles "Role at Company", "Role @ Company", "Role, Company" and LinkedIn's
 * two-line layout (title on one line, "Company · Full-time" on the next),
 * picking up a year range like "2019 - 2022" or "2021 - Present" nearby.
 */
export function parseExperience(text) {
  const lines = String(text || '').split('\n').map(l => l.trim()).filter(Boolean);
  const jobs = [];
  const years = (s) => {
    const m = s.match(/((?:19|20)\d{2})\s*[-–—to]+\s*((?:19|20)\d{2}|present|now|current)/i);
    return m ? { start: m[1], end: /\d/.test(m[2]) ? m[2] : '', current: !/\d/.test(m[2]) } : null;
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (years(line) && !/[a-z]{3,}.*\s(at|@)\s/i.test(line)) {
      // A bare date line belongs to the job above it.
      if (jobs.length && !jobs[jobs.length - 1].start) Object.assign(jobs[jobs.length - 1], years(line));
      continue;
    }
    let role, company;
    const at = line.match(/^(.+?)\s+(?:at|@)\s+(.+)$/i);
    const dot = lines[i + 1]?.match(/^([^·•|]+)\s*[·•|]\s*(full-time|part-time|internship|contract|self-employed|freelance|seasonal)/i);
    if (at) { role = at[1]; company = at[2]; }
    else if (dot) { role = line; company = dot[1]; i += 1; }
    else if (/,/.test(line) && line.split(',').length === 2 && line.length < 80) { [role, company] = line.split(','); }
    else continue;
    company = company.replace(/\s*[·•|].*$/, '').replace(/\s*\(?((?:19|20)\d{2}).*$/, '').trim();
    company = company.replace(/[,;\s]+$/, '');
    const job = { role: role.trim(), company, location: '', start: '', end: '', current: false };
    const y = years(line) || years(lines[i + 1] || '');
    if (y) Object.assign(job, y);
    if (job.role && job.company) jobs.push(job);
  }
  return jobs;
}

export const yearsLabel = (j) => (j.start ? `${j.start}–${j.current ? 'now' : (j.end || '')}` : '');
