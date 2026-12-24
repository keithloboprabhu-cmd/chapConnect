import {
  Anchor, Bot, BookOpen, Briefcase, BriefcaseBusiness, Building2, CalendarDays, Camera, Church, Clapperboard,
  Cpu, Disc3, Drama, Drum, Dumbbell, FlaskConical, Gamepad2, Gavel, Globe, Goal, GraduationCap, HeartHandshake,
  House, Landmark, LandPlot, Languages, Laptop, Map, MapPin, Medal, Megaphone, Mountain, Music, Newspaper, Palette,
  PenLine, Presentation, Rainbow, Rocket, Sailboat, Scale, School, Shield, ShoppingBag, Sprout, Stethoscope, Store,
  Swords, Target, Tractor, TrendingUp, Trophy, Users, Volleyball, Waves, Wrench, Zap,
} from 'lucide-react';
import { STATE_PATHS, REGION_PATHS } from '../art/statePaths';

// One icon per group, so a list of groups reads at a glance. Single-college
// groups show the college's own logo instead (see GroupIcon in GroupsView).
const BY_ID = {
  // Colleges, grouped
  'college-ivy-league': Landmark, 'college-texas-private': School, 'college-sec': Trophy, 'college-big-ten': Trophy,
  'college-tech': Cpu, 'college-liberal-arts': BookOpen, 'college-arts': Palette, 'college-academies': Anchor,
  'college-abroad': Globe, 'college-community': School, 'college-law-school': Scale, 'college-med-school': Stethoscope,
  'college-mba': BriefcaseBusiness,
  // Careers
  tech: Laptop, finance: TrendingUp, consulting: Presentation, healthcare: Stethoscope, law: Scale,
  education: GraduationCap, marketing: Megaphone, engineering: Wrench, 'real-estate': House, energy: Zap,
  science: FlaskConical, government: Landmark, 'arts-entertainment': Clapperboard, media: Newspaper,
  military: Shield, 'sports-careers': Medal, agriculture: Tractor, faith: Church, retail: ShoppingBag,
  founders: Rocket, 'houston-energy': Zap, 'dc-government': Landmark, 'la-entertainment': Clapperboard,
  // Westlake teams and clubs
  'wl-football': Trophy, 'wl-basketball': Target, 'wl-baseball-softball': Disc3, 'wl-soccer': Goal,
  'wl-volleyball': Volleyball, 'wl-swim': Waves, 'wl-track': Medal, 'wl-tennis': Target, 'wl-golf': LandPlot,
  'wl-lacrosse': Goal, 'wl-cheer-dance': Megaphone, 'wl-combat': Swords, 'wl-rugby-ultimate': Users,
  'wl-hockey': Goal, 'wl-rowing-sailing': Sailboat, 'wl-outdoor': Mountain, 'wl-gym': Dumbbell,
  'wl-small-clubs': Target, 'wl-esports': Gamepad2, 'wl-band': Drum, 'wl-orchestra-choir': Music,
  'wl-theatre': Drama, 'wl-visual-arts': Camera, 'wl-writing': PenLine, 'wl-debate': Gavel, 'wl-stem': Bot,
  'wl-service': HeartHandshake, 'wl-business': Store, 'wl-hosa': Stethoscope, 'wl-ffa-environment': Sprout,
  'wl-culture': Languages, 'wl-faith': Church, 'wl-gsa': Rainbow,
};

const BY_TYPE = { city: MapPin, college: GraduationCap, career: Briefcase, westlake: Users, year: CalendarDays };

/** The icon component for a group: by id, then by pattern, then by type. */
export function groupIcon(g = {}) {
  const id = String(g.id || '');
  if (BY_ID[id]) return BY_ID[id];
  if (id === 'region-abroad') return Globe;
  if (id.startsWith('region-')) return Map;
  if (id === 'austin' || id.startsWith('city-')) return Building2;
  // Found field-and-city groups ("tech-austin") take their field's icon.
  if (g.type === 'career') {
    const field = Object.keys(BY_ID).find(k => !k.includes('college') && !k.startsWith('wl-') && id.startsWith(`${k}-`));
    if (field) return BY_ID[field];
  }
  return BY_TYPE[g.type] || Users;
}

// City groups take their state's outline; region groups a small map of theirs.
const GROUP_STATE = {
  austin: 'TX', 'city-dallas-fort-worth': 'TX', 'city-houston': 'TX', 'city-san-antonio': 'TX', 'region-texas': 'TX',
  'city-new-york': 'NY', 'city-bay-area': 'CA', 'city-los-angeles': 'CA', 'city-san-diego': 'CA', 'city-seattle': 'WA',
  'city-chicago': 'IL', 'city-boston': 'MA', 'city-washington-dc': 'DC', 'city-denver': 'CO', 'city-nashville': 'TN',
  'city-atlanta': 'GA', 'city-phoenix': 'AZ', 'city-miami': 'FL',
};

/** The SVG path of a city or region group's map shape (24×24), or ''. */
export function groupShapePath(g = {}) {
  const id = String(g.id || '');
  return REGION_PATHS[id] || STATE_PATHS[GROUP_STATE[id]] || '';
}
