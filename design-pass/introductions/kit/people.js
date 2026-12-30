// Made-up demo people. Every "shared" fact is true of both profiles. `line` is the one thing only they could have written.
window.PEOPLE = {
  viewers: {
    junior: { name: 'Maya Patel', year: 2028, student: true, city: 'Austin, TX', did: ['Robotics', 'Marching band'], wants: 'Medicine', looking: ['Rice', 'UT Austin'] },
    chicago: { name: 'Jordan Lee', year: 2022, now: 'Editorial assistant, Chicago Tribune', college: 'Northwestern', city: 'Chicago, IL', did: ['Newspaper', 'Cross country'] },
    alum1989: { name: 'David Hutchins', year: 1989, now: 'Insurance agent, State Farm', college: 'Texas Tech', city: 'Lubbock, TX', did: ['Football'] },
    twelfth: { name: 'Sam Ortiz', year: 2009, now: 'Architect, Gensler', college: 'UT Austin', city: 'Austin, TX', did: ['Tennis'] },
  },
  // Introductions for each viewer, best first. The last is always someone who shares only Westlake.
  intros: {
    chicago: [
      { name: 'Priya Raman', year: 2015, now: 'Audio producer, WBEZ', college: 'Northwestern', city: 'Chicago, IL', shared: ['Newspaper', 'Northwestern', 'Chicago'], why: 'You both worked on the Westlake newspaper, and Priya has lived in Chicago for nine years.', first: 'Hi Priya, I was on the paper at Westlake too, a few years after you. I just moved to Chicago and don’t know anyone yet. What part of the city should I get to know first?', line: 'I once laid out the whole front page upside down and nobody caught it until third period.' },
      { name: 'Marcus Bell', year: 2020, now: 'High school coach, Evanston', college: 'Iowa', city: 'Evanston, IL', shared: ['Cross country', 'Same two years at Westlake', 'Chicago'], why: 'You ran cross country at Westlake the same two seasons, and Marcus coaches 12 miles from you.', first: 'Hi Marcus, I think we overlapped on cross country for two seasons. I’m in Chicago now. Is there a group you run with?', line: 'Ran every hill in the neighborhood and still say Toro Canyon was the worst.' },
      { name: 'Helen Voss', year: 1994, now: 'Copy chief, retired', college: 'Missouri', city: 'Madison, WI', shared: ['Newspaper'], why: 'You both worked on the Westlake newspaper, 28 years apart.', first: 'Hi Helen, I was on the newspaper at Westlake and I’m an editorial assistant now. What did you wish you knew in your first newsroom?', line: 'We pasted the paper up by hand with hot wax. I can still smell it.' },
      { name: 'Tomás Rivera', year: 1981, now: 'Rancher', college: '', city: 'Marfa, TX', shared: ['Westlake'], why: 'You both went to Westlake, 41 years apart.', first: 'Hi Tomás, I’m Jordan, class of 2022. Were there really goats across the road? What else was up on that hill in 1981?', line: 'There were still goats on the hill across the road.' },
    ],
    junior: [
      { name: 'Dr. Anjali Mehta', year: 2006, now: 'Pediatrician, Texas Children’s', college: 'Rice', city: 'Houston, TX', shared: ['Marching band', 'Rice'], why: 'Anjali was in the Westlake band, went to Rice, and is a doctor now.', first: 'Hi Dr. Mehta, I’m in the band at Westlake and thinking about Rice and medicine. What did you do in high school that actually helped?', line: 'Third clarinet, two state finals, zero regrets.' },
      { name: 'Tomás Rivera', year: 1981, now: 'Rancher', college: '', city: 'Marfa, TX', shared: ['Westlake'], why: 'You both went to Westlake, 47 years apart.', first: 'Were there really goats across the road from Westlake? What else was different in 1981?', line: 'There were still goats on the hill across the road.' },
    ],
    alum1989: [
      { name: 'Rick Salazar', year: 1989, now: 'Fire captain, Lubbock', college: 'Texas Tech', city: 'Lubbock, TX', shared: ['Football', 'Class of 1989', 'Lubbock'], why: 'You played football together, class of 1989, and you both live in Lubbock.', first: 'Rick, it’s David Hutchins. I just found out you’re in Lubbock too. Coffee this week?', line: 'Number 54. Still have the knee to prove it.' },
      { name: 'Priya Raman', year: 2015, now: 'Audio producer, WBEZ', college: 'Northwestern', city: 'Chicago, IL', shared: ['Westlake'], why: 'You both went to Westlake, 26 years apart.', first: 'Hi Priya, I’m David, class of ’89. What did they do to you when they saw the upside-down front page?', line: 'I once laid out the whole front page upside down and nobody caught it until third period.' },
    ],
    twelfth: [
      { name: 'Nora Whitfield', year: 1978, now: 'Landscape architect', college: 'Texas A&M', city: 'Dripping Springs, TX', shared: ['Westlake'], why: 'You both went to Westlake, 31 years apart. Nora also designs places for a living.', first: 'Hi Nora, I’m Sam, class of 2009. I walked past that live oak every day. How did you end up planting it?', line: 'I planted a live oak outside the old gym my senior year. It’s doing better than I am.' },
    ],
  },
  // Ten neighbors in Find for the "tell them apart" test.
  find: [
    ['Rick Salazar', 1989, 'Fire captain in Lubbock', 'Same class, 1989', 'Number 54. Still have the knee to prove it.'],
    ['Priya Raman', 2015, 'Makes radio at WBEZ in Chicago', 'Newspaper staff', 'I once laid out the whole front page upside down and nobody caught it until third period.'],
    ['Marcus Bell', 2020, 'Coaches high school runners in Evanston', 'Cross country, same two seasons', 'Ran every hill in the neighborhood and still say Toro Canyon was the worst.'],
    ['Anjali Mehta', 2006, 'Pediatrician in Houston', 'Marching band', 'Third clarinet, two state finals, zero regrets.'],
    ['Tomás Rivera', 1981, 'Ranches outside Marfa', '', 'There were still goats on the hill across the road.'],
    ['Helen Voss', 1994, 'Retired copy chief in Madison', 'Newspaper staff', 'We pasted the paper up by hand with hot wax. I can still smell it.'],
    ['Nora Whitfield', 1978, 'Designs gardens in Dripping Springs', '', 'I planted the first live oak outside the old gym.'],
    ['Eli Brandt', 2022, 'Line cook in Portland', 'Same class, 2022', 'Got detention for selling breakfast tacos out of my locker. Worth it.'],
    ['Grace Okonkwo', 2011, 'Bridge engineer in Pittsburgh', 'Lived in Chicago too', 'The 360 bridge is the whole reason I do this job.'],
    ['Will Tarrant', 2003, 'Tax lawyer in Dallas', '', 'I kept score for four years of basketball and never once touched the ball.'],
  ],
};
