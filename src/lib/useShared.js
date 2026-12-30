import { useMemo } from 'react';
import { extractAlumProfile } from '../utils/alumniMatchingEngine';
import { withShared } from '../utils/introductions';
import { toList } from '../utils/westlakeHighlights';

/**
 * You, as the matcher reads a profile, and your matches with what you share
 * with each. Find, Groups, the opened profile and the message window all use
 * this, so they say the same thing.
 */
export function useShared(profile, matches) {
  const me = useMemo(() => (profile ? {
    ...extractAlumProfile(profile),
    targetColleges: toList(profile.target_colleges),
    targetMajors: toList(profile.target_majors),
    targetCareers: toList(profile.target_careers),
  } : null), [profile]);
  const student = profile?.flow_type === 'student';
  const people = useMemo(() => withShared(matches, me, student), [matches, me, student]);
  return { me, people };
}
