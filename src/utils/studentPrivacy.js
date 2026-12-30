// Which profiles stay out of other members' browsers, and who asks on the Ask
// page instead of sending a private message: current students, anyone who says
// they're under 18, and classes that haven't graduated. The same rule runs on
// the server as is_student_profile() in supabase/security_1_functions.sql,
// which is the one that protects anybody. Change both together.

const TWO_YEARS = 2 * 365.25 * 24 * 3600 * 1000;

const metaOf = (row) => {
  try { return JSON.parse(row?.post_grad_program || '{}') || {}; } catch { return {}; }
};

export function isStudentProfile(row, now = new Date()) {
  if (!row) return false;
  if (row.flow_type === 'student') return true;
  const classOf = parseInt(row.grad_year ?? row.gradYear, 10) || 0;
  if (classOf > now.getFullYear()) return true;
  const { ageBand, termsAcceptedAt } = metaOf(row);
  if (!ageBand || ageBand === '18+') return false;
  // Nobody is asked their age twice, so an under-18 answer lapses two years
  // after it was given, once the class has graduated.
  const saidAt = Date.parse(termsAcceptedAt || '');
  return !(classOf > 0 && classOf < now.getFullYear() && saidAt && now - saidAt > TWO_YEARS);
}
