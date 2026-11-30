// Checks the resume / LinkedIn paste parser against many real-world layouts.
// Run: node scripts/test-parse-experience.mjs
import { parseExperience } from '../src/utils/jobs.js';

// Each case: pasted text, and the jobs expected as "role @ company start-end".
// end "now" means a current job.
const CASES = [
  ['pipe title | company, city', `Senior Project Manager | Apex Global Logistics, Chicago, IL
June 2022 – Present
• Spearheaded cross-functional teams of 15+ members to deliver software.
Project Manager | Brightline Freight, Austin, TX
Mar 2018 – May 2022
• Led a team.`, ['Senior Project Manager @ Apex Global Logistics 2022-now', 'Project Manager @ Brightline Freight 2018-2022']],

  ['linkedin standard', `Experience
Software Engineer
Google · Full-time
Jan 2021 - Present · 3 yrs 11 mos
Austin, Texas, United States
Built search things.
Software Engineering Intern
Microsoft · Internship
May 2020 - Aug 2020 · 4 mos
Redmond, Washington`, ['Software Engineer @ Google 2021-now', 'Software Engineering Intern @ Microsoft 2020-2020']],

  ['linkedin duplicated lines (copy from page)', `Company logo
Software Engineer
Software Engineer
Google · Full-time
Google · Full-time
Jan 2021 - Present · 3 yrs 11 mos
Jan 2021 - Present · 3 yrs 11 mos
Skills: React · Node.js · +3 skills
Show all 4 experiences`, ['Software Engineer @ Google 2021-now']],

  ['linkedin grouped roles', `Dell Technologies
Full-time · 6 yrs 2 mos
Senior Analyst
Jan 2021 - Present · 3 yrs
Round Rock, Texas
Analyst
Jun 2018 - Dec 2020 · 2 yrs 7 mos`, ['Senior Analyst @ Dell Technologies 2021-now', 'Analyst @ Dell Technologies 2018-2020']],

  ['company first, tabs, slash dates', `EXPERIENCE
Deloitte\t\tHouston, TX
Consultant\t\t08/2019 – 05/2023
- Advised clients on strategy.
H-E-B — San Antonio, TX
Summer 2018 - Fall 2018
Store Operations Intern
- Ran things.
EDUCATION
University of Texas at Austin, B.S. Finance 2015 – 2019`, ['Consultant @ Deloitte 2019-2023', 'Store Operations Intern @ H-E-B 2018-2018']],

  ['role at company, years', `Analyst at Dell, 2019–2021
Teacher at Eanes ISD, 2015-2019`, ['Analyst @ Dell 2019-2021', 'Teacher @ Eanes ISD 2015-2019']],

  ['no dates at all', `Analyst at Dell
Teacher @ Eanes ISD`, ['Analyst @ Dell', 'Teacher @ Eanes ISD']],

  ['everything on one line, em dash', `Product Designer, Figma — San Francisco, CA    2020 – Present
Designer, IDEO — Palo Alto, CA    2017 – 2020`, ['Product Designer @ Figma 2020-now', 'Designer @ IDEO 2017-2020']],

  ['dates first', `2019 – 2021   Marketing Coordinator, Whole Foods Market
2016 – 2019   Barista, Starbucks`, ['Marketing Coordinator @ Whole Foods Market 2019-2021', 'Barista @ Starbucks 2016-2019']],

  ['company then title then location then dates', `Accenture
Management Consultant
Dallas, TX
Sept. 2017 – Jan. 2020
Responsible for client delivery across several accounts`, ['Management Consultant @ Accenture 2017-2020']],

  ['company with dates in parens, title below', `Indeed (2018 – 2022)
Senior Data Scientist
• Built ranking models.
Bazaarvoice (2015 – 2018)
Data Analyst`, ['Senior Data Scientist @ Indeed 2018-2022', 'Data Analyst @ Bazaarvoice 2015-2018']],

  ['apostrophe years', `Associate, Goldman Sachs
May '19 – Aug '21
Summer Analyst, JPMorgan Chase
Jun '18 – Aug '18`, ['Associate @ Goldman Sachs 2019-2021', 'Summer Analyst @ JPMorgan Chase 2018-2018']],

  ['one company, several roles (resume)', `Google, Mountain View, CA
Senior Software Engineer\t2021 – Present
• Led the payments team.
Software Engineer\t2018 – 2021
• Shipped features.`, ['Senior Software Engineer @ Google 2021-now', 'Software Engineer @ Google 2018-2021']],

  ['all caps headings', `PROFESSIONAL EXPERIENCE
REGISTERED NURSE
St. David's Medical Center | Austin, TX | 2016 - Current
- Cared for patients in the ICU.`, ['REGISTERED NURSE @ St. David\'s Medical Center 2016-now']],

  ['single season date on the line', `Intern, Texas Capital Bank, Summer 2021
Camp Counselor, Camp Longhorn, Summer 2019`, ['Intern @ Texas Capital Bank 2021-2021', 'Camp Counselor @ Camp Longhorn 2019-2019']],

  ['year-to-present without spaces and duration in parens', `Founder & CEO — Taco Labs
2020-Present (4 years)
Engineer — Atlassian
2016-2020 (4 years)`, ['Founder & CEO @ Taco Labs 2020-now', 'Engineer @ Atlassian 2016-2020']],

  ['company, title on one line with comma, dates line', `Bain & Company, Associate Consultant
July 2019 to June 2021`, ['Associate Consultant @ Bain & Company 2019-2021']],

  ['plain paragraph descriptions, no bullets', `Teacher
Austin ISD
2012 – 2018
Taught 7th grade science and coached the robotics team for six years
Assistant Principal
Round Rock ISD
2018 – present`, ['Teacher @ Austin ISD 2012-2018', 'Assistant Principal @ Round Rock ISD 2018-now']],

  ['month year with full words and "until now"', `Research Assistant, University of Michigan
September 2016 until now`, ['Research Assistant @ University of Michigan 2016-now']],
];

const fmt = (j) => `${j.role} @ ${j.company}${j.start ? ` ${j.start}-${j.current ? 'now' : j.end}` : ''}`;
let fails = 0;
for (const [name, text, want] of CASES) {
  const got = parseExperience(text).map(fmt);
  const ok = got.length === want.length && got.every((g, i) => g === want[i]);
  if (!ok) {
    fails++;
    console.log(`✗ ${name}\n   want: ${want.join(' ; ')}\n   got:  ${got.join(' ; ')}`);
  } else console.log(`✓ ${name}`);
}
console.log(`\n${CASES.length - fails}/${CASES.length} passed`);
process.exit(fails ? 1 : 0);
