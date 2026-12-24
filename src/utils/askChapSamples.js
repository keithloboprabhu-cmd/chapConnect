// Example questions and answers for the offline demo, so "Browse answers" has
// something to read before anyone has asked. They are built only from demo
// alumni (user ids starting with "demo-"), are never saved, and are marked
// `sample` so the page labels them as examples. Real profiles never get
// answers they didn't write.

const SAMPLES = [
  {
    topic: 'westlake',
    question: 'What do you miss most about Westlake?',
    answers: [
      (c) => `Friday nights at the stadium${c.activities?.[0] ? `, and ${c.activities[0].toLowerCase()} after school` : ''}. I still talk to two people from that group every week.`,
      () => 'Having all my friends in one building. You never get that again, so go to the thing even when you are tired.',
    ],
  },
  {
    topic: 'major',
    question: 'Did your major end up mattering for the job you have now?',
    answers: [
      (c) => `Less than I expected. I studied ${c.primaryMajor || 'something unrelated'} and now work as ${article(c.primaryCareer)}. What mattered more was one internship and the people I met there. Pick a major you can stick with and do well in.`,
      () => 'For my first job, yes, because the recruiters filtered by major. After that, nobody asked. If you are torn, choose the one that keeps more doors open and take electives in the other.',
    ],
  },
  {
    topic: 'internship',
    question: 'How did you land your first internship?',
    answers: [
      () => 'Cold emails to alumni. I sent about thirty short notes asking for 15 minutes, got eight calls, and one of those turned into a referral. Keep the email to four sentences and say exactly what you are asking for.',
      () => "Through my college's career fair, honestly. I went every semester starting freshman year, even when I wasn't looking, so by junior year the recruiters recognized me.",
    ],
  },
  {
    topic: 'college',
    question: 'How did you decide between a big state school and a small private college?',
    answers: [
      (c) => `I visited both while classes were in session and sat in on a lecture at each. ${c.primarySchool ? `${c.primarySchool} felt right the minute I walked around.` : ''} Cost was the tiebreaker. Run the net price calculator on each school's site before you fall in love with one.`.replace(/\s+/g, ' ').trim(),
    ],
  },
  {
    topic: 'city',
    question: 'What was it like moving to a new city after college without knowing anyone?',
    answers: [
      (c) => `Lonely for the first two months${c.location ? ` in ${c.location.split(',')[0]}` : ''}. What fixed it was joining one weekly thing (a run club for me) and saying yes to every invite from coworkers. Look up other Chaps in the city too. People are happy to grab coffee with someone from home.`,
      () => 'Pick your apartment by commute, not by price alone. A 15-minute commute gave me an extra hour a day, which is when I actually met people.',
    ],
  },
  {
    topic: 'field',
    question: 'What do you wish you had known before starting your career?',
    answers: [
      (c) => `That the first year is mostly learning how the place works, not showing what you know. I'm ${article(c.primaryCareer)} now, and the people I saw do well asked a lot of questions early and wrote things down.`,
    ],
  },
  {
    topic: 'switch',
    question: 'Was it hard to change careers a few years in?',
    answers: [
      () => 'Harder on paper than in practice. I took one night class, did a small project for a friend, and used that as proof when I applied. Most hiring managers cared more about the project than my old title.',
    ],
  },
];

const article = (role = '') => {
  const r = String(role || 'professional').toLowerCase();
  return `${/^[aeiou]/.test(r) ? 'an' : 'a'} ${r}`;
};

let _cache = { key: '', list: [] };

/** Example Q&A built from the demo alumni in `candidates`; [] when there are none. */
export function sampleQuestions(candidates = []) {
  const demo = candidates.filter(c => !c.isStudent && String(c.id || '').startsWith('demo-'));
  if (demo.length < 3) return [];
  const key = demo.map(c => c.id).join('|');
  if (_cache.key === key) return _cache.list;

  let n = 0;
  const pick = () => demo[(n++ * 7) % demo.length];
  const day = 864e5;
  const list = SAMPLES.map((s, i) => ({
    id: `sample-${i}`,
    sample: true,
    askerId: 'sample',
    askerLabel: s.topic === 'westlake' ? 'Class of 2012 grad' : `Class of ${2025 + (i % 3)} student`,
    question: s.question,
    tags: { topic: s.topic, public: true, ...(s.topic === 'westlake' ? { audience: 'westlake' } : {}) },
    routedTo: [],
    connectWith: [],
    createdAt: new Date(Date.now() - (i + 2) * 3 * day).toISOString(),
    answers: s.answers.map((write, j) => {
      const c = pick();
      return {
        alumId: String(c.id),
        alumName: c.name,
        alumClass: c.gradYear || null,
        alumRole: [c.primaryCareer, /self.employed/i.test(c.company || '') ? '' : c.company].filter(Boolean).join(' at '),
        alumAvatar: c.avatar || '',
        text: write(c),
        helpful: j === 0,
        at: new Date(Date.now() - (i + 1) * 3 * day).toISOString(),
      };
    }),
  }));
  _cache = { key, list };
  return list;
}
