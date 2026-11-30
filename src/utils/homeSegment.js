// Which Home a person sees. Three groups, three jobs:
//  student  – a current Westlake student deciding on college and a path
//  college  – a recent grad still in school, chasing internships and a first job
//  alum     – working, retired, or between things; here to reconnect and help
//
// "college" = graduated within the last four years and not working yet.

export function homeSegment(profile, form) {
  if (!profile) return 'alum';
  if (profile.flow_type === 'student') return 'student';
  const year = parseInt(profile.grad_year || profile.gradYear, 10);
  const since = year ? new Date().getFullYear() - year : 99;
  const working = form?.working === 'yes' || !!profile.company;
  return since <= 4 && !working ? 'college' : 'alum';
}

const top = (vals) => {
  const c = new Map();
  for (const v of vals) if (v) c.set(v, (c.get(v) || 0) + 1);
  return [...c.entries()].sort((a, b) => b[1] - a[1]);
};

/** Real numbers the Home copy is built from. */
export function homeStats(matches = [], me = {}) {
  const cands = matches.map((m) => m.candidate);
  const city = (c) => (c.location || '').split(',')[0].trim();
  const myCollege = me.college && cands.filter((c) => (c.primarySchool || '').toLowerCase() === me.college.toLowerCase());
  const myCity = me.city && cands.filter((c) => city(c).toLowerCase() === me.city.toLowerCase());
  const classmates = me.gradYear ? cands.filter((c) => Math.abs((c.gradYear || 0) - me.gradYear) <= 1) : [];
  return {
    total: cands.length,
    colleges: top(cands.map((c) => c.primarySchool)),
    fields: top(cands.map((c) => c.industry || c.primaryCareer)),
    cities: top(cands.map(city)),
    companies: top(cands.map((c) => c.company)),
    atMyCollege: myCollege ? myCollege.length : 0,
    inMyCity: myCity ? myCity.length : 0,
    classmates: classmates.length,
  };
}
