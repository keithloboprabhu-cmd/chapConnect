# Which older Chap do you remember?

CORRECTIONS THAT OVERRIDE THE SPEC BELOW
- Email leaves from a relay address. Neither person's real address is visible until the other replies. So never write "with your email address". Say: "Priya won't see your email address unless they reply, and you won't see theirs until then."
- Use "they", never "he" or "she", for anyone.
- Email is for adults writing to adults. A student never sends or receives a private message. A student's question is public, any answer is posted publicly first, and the student is told where to read it.
- For a student say "a Westlake student", with no class year, because a small class could be one person.
- Never say sent before it is. "Saved" and "We've emailed Priya" are different states.
- Don't print anyone's email address on screen before a reply.

WHAT IT IS
Home asks one question about one of your own activities. You type a first name and one thing you remember, and your phone opens a text that is already written. Build one HTML file using the kit in design-pass/introductions/kit (kit.css, kit.js, bird.js, people.js, art.js). Call Kit.shell('Home') first.

SWITCHES
- From the kit: ?as=twelfth|chicago|junior|alum1989, ?data=full|empty, ?theme=dark.
- Add: &sample=1 (fills the fields with the sample text below), &view=email (David's email), &noacts=1 (profile with no activities), &real=1 (really opens sms: or mailto:; otherwise show the mock described in state 3).
- data=full, data=empty and a single member all look identical. That is the point: never show a member count, an empty list or "No one else yet".

RULES FOR THE WORDS
Older classes = class year minus 3, minus 2 and minus 1, keeping only classes that have graduated (a class counts from June of its year; today the latest is 2026).
- Sam 2009: 2006, 2007 or 2008.
- Jordan 2022: 2019, 2020 or 2021.
- David 1989: 1986, 1987 or 1988.
- Maya 2028: 2025 or 2026. Never 2027, because they are current students.
- If no older class has graduated yet, don't show this feature.

Activity wording, as (in the heading / in the opening):
- Tennis: "tennis" / "Westlake tennis"
- Football: "football" / "Westlake football"
- Newspaper: "the newspaper" / "the Westlake newspaper"
- Cross country: "cross country" / "Westlake cross country"
- Robotics: "robotics" / "robotics"
- Marching band: "marching band" / "marching band"
- No activity: "Westlake" / "Westlake"
In the real app, skip faith, cultural, gender and sexuality groups, using the filter already in askStarters.js.

The question line, on by default and editable:
- Student: "I'm looking at Rice and UT Austin. How did you pick your college?"
- Graduated less than 10 years ago and not in Austin: "I'm in Chicago now. Do you know any Chaps here?"
- Everyone else: "I'm in Austin now. Where did you end up?" (their own city)

How the text is put together. Trim the memory, capitalize it and add a full stop if there isn't one.
- Student, or the "any Chaps here" question: opening, question, memory.
- Everyone else: opening, memory, question.
- Opening: "Hi [name], it's [first name] from [activity]."
If the memory is blank, leave it out. The text still makes sense.

STATE 1: THE QUESTION (first screen, nothing typed)
The words, in order (Sam):
- H1, Besley 800: "Which older Chap do you remember from tennis?"
- Help: "Think class of 2006, 2007 or 2008. Write to one of them from your own phone."
- Field 1, label "Their first name". One line.
- Field 2, label "Something you remember". Two rows. Help text: "Say it to them, like: You drove me home all that fall."
- Field 3, label "Your question". One line, already filled in.
- Red button: "Text it". On desktop it reads "Open in my email".
- Beside it, a quiet button: "Copy it".
- Small print: "This goes from you, not from us. We don't see it or save it."
- Text link: "Nobody comes to mind".
- Preview, heading "Your text", on a --surface sheet with a 1px --rule border. It updates as they type. While the name is empty it shows "Hi ..., it's Sam from Westlake tennis."
- Under the preview, a text link: "Edit the whole text". It turns the preview into a textarea holding the current text and hides fields 2 and 3. A link "Go back to the short form" restores them and drops the edits.
- Alumni only, an unticked checkbox: "Add a link so they can join". When ticked it adds a new line: "I'm on ChapConnect, the Westlake alumni site: chapconnect.example" (placeholder address).

Maya's differences:
- The heading says robotics. Help: "Think class of 2025 or 2026. Write to one of them from your own phone."
- Field 2 is folded behind a text link, "Add something you remember".
- There is no link checkbox.
- Above the button: "Only write to someone you already know."

With no activities, the H1 is "Which older Chap do you remember from Westlake?"

STATE 2: ERRORS
The button is always enabled. Pressed with no name, it moves focus to field 1 and shows, linked with aria-describedby: "Add their first name first."
If copying fails: "That didn't copy. Select the text and copy it yourself." Then select the preview text.

STATE 3: THE MOMENT ONE CHAP WRITES TO ANOTHER
Sam taps "Text it". His phone's messages app opens with the To line empty and the whole text in place. He picks Rob from his own contacts and presses send there.
- In the prototype, open a full-screen mock on phones and a 420px panel at 1440. Give it a plain grey bar reading "Preview: your phone's messages app", an empty "To:" line, the text in the message box and a Send button. Send or Close leads to state 4. Don't copy Apple's or Google's look.
- With real=1, use sms:?&body= on phones and mailto:?subject=&body= on desktop. Subject: "Westlake tennis". A student's subject is "Hi from Maya".

Sample texts (sample=1):
- Sam to Rob: "Hi Rob, it's Sam from Westlake tennis. You taught me to calm down after a double fault and I still use it. I'm in Austin now. Where did you end up?"
- Jordan to Alex: "Hi Alex, it's Jordan from the Westlake newspaper. I'm in Chicago now. Do you know any Chaps here? You showed me how to cut a story in half, and now I do it for a living."
- Maya to Nina: "Hi Nina, it's Maya from robotics. I'm looking at Rice and UT Austin. How did you pick your college?"
- David to Mike: "Hi Mike, it's David from Westlake football. You flattened me the first week of practice. I'm in Lubbock now. Where did you end up?"

STATE 4: AFTER
The form is replaced in place, and focus moves to the heading.
- H2: "Your text to Rob is ready in your messages." After email: "Your email to Rob is ready to send." After Copy, the form stays and a status line reads: "Copied. Paste it anywhere."
- Body: "If you send it, Rob will answer you there. We can't see it."
- Buttons: "Write to someone else" (clears the form) and, quiet, "Open it again".
- Text link: "Nothing opened? Copy it instead."
Never say sent, delivered or replied, and never ask whether they sent it. Next visit, Home opens at state 1 with the next activity and doesn't mention the last text.

STATE 5: NOBODY COMES TO MIND
Each tap moves to the next activity (Jordan: newspaper, then cross country), then to "Which older Chap do you remember from Westlake?" After that:
- H2: "That's fine."
- Body: "You can ask every alum a question instead." For Maya: "You can ask alumni a question instead. They won't see your name."
- Red button "Ask a question", quiet button "Find other Chaps". Both do nothing in the prototype.
- Text link: "Start again".

STATE 6: DAVID'S ONE EMAIL (view=email)
A plain white email, 600px wide at most, system font, no art, readable with images off.
- From: ChapConnect. Subject: "Who do you remember from Westlake football?"
- "David,"
- "You put football on your ChapConnect profile. Which older player do you remember? Think class of 1986, 1987 or 1988."
- "If someone came to mind, here's a text to start with:"
- Boxed: "Hey, it's David Hutchins. I was thinking about Westlake football and you came to mind. I'm in Lubbock now. Where did you end up?"
- Button: "Open this as a text". In the prototype it opens the state 3 mock.
- "Or text them yourself. You don't need to log in to anything."
- Footer: "We send this once. Stop all email from ChapConnect."
For the real build: many mail apps may not allow sms: links, so the button should be a normal web address that opens the text straight away. If nothing opens, that page shows only the text, "Copy it" and "Open in my email". Test this on real phones.

LAYOUT AND ART
Art: HERO.svg with the bridge kept and three things added through `between`.
- A red disc on the left bluff reading "You".
- An empty disc on the right bluff: 3px dashed cream outline, --navy fill at 60%.
- A red thread between them, 6 units wide with a 10-unit cream line behind it: M422 470 Q711 372 970 470, with one dot at x 711, y 421. Discs at (392,470) and (1000,470).
- When a name is typed, the right disc becomes solid slate #34476E with that name's first letter.
- The art is aria-hidden. It repeats what the fields say.

At 1440x900 (the header takes 150px):
- A full-width art band 260px tall, viewBox '0 330 1440 260', disc radius 30, with 12px of the kit stripe under it.
- Below, on --paper, max width 1240px, two columns. Left, 520px: H1 at 44px, help, the preview, "Edit the whole text" and the checkbox. Right, 600px: the three fields, the buttons, the small print and "Nobody comes to mind".
- The red button must end above y 860.

At 390x844 (header 94px, bottom bar 76px, so 674px is usable):
- Art strip 96px tall, viewBox '330 380 760 190', disc radius 40.
- Then one column with 16px sides: H1 at 27px (three lines at most), help, the three fields, "Text it" at full width. The red button must end above y 768 for Sam, Jordan and Maya.
- Below it: "Copy it", the small print, "Nobody comes to mind", the preview, "Edit the whole text" and the checkbox.

Inputs are at least 48px tall with 16px text, so iPhones don't zoom in. Dark mode uses the kit's .dark colors, and the art gets filter: brightness(.6) saturate(.85).

MOTION
- On load, the thread draws from left to right in 0.6s by unclipping, using the kit's --out curve. The dot appears as the thread passes it. Once only.
- The first letter fades into the right disc in 0.15s.
- "Nobody comes to mind" cross-fades the heading in 0.15s. The thread doesn't draw again.
- State 4 fades in over 0.2s.
- Reduced motion (Kit.calm): the thread is already drawn and every change is instant.

ACCESSIBILITY
Real labels and buttons, everything reachable by keyboard. A polite live region for "Copied". Don't announce the preview on every keystroke. The mock is a <dialog> with focus kept inside it and Escape to close.

DONE WHEN
All four people can go from Home to the messages mock, at both sizes, light and dark, with reduced motion on and off, and nothing on screen claims a text was sent.

Honest weakness: We will never know whether it worked. The conversation happens in people's own messages, so we can count taps on "Text it" but not texts or replies.

It also does nothing for someone who can't think of a person or no longer has their number. Before building the real version, ask ten alumni the question out loud. If fewer than six can name someone they could text today, don't put it at the top of Home.

Maya may just text the person herself, which is fine but invisible to us. Another school could copy the screen. David's email needs an email service we don't have yet, needs him to have joined, and its text button may not work in every mail app.