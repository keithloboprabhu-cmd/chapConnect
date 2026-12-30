# To whoever was there

CORRECTIONS THAT OVERRIDE THE SPEC BELOW
- Email leaves from a relay address. Neither person's real address is visible until the other replies. So never write "with your email address". Say: "Priya won't see your email address unless they reply, and you won't see theirs until then."
- Use "they", never "he" or "she", for anyone.
- Email is for adults writing to adults. A student never sends or receives a private message. A student's question is public, any answer is posted publicly first, and the student is told where to read it.
- For a student say "a Westlake student", with no class year, because a small class could be one person.
- Never say sent before it is. "Saved" and "We've emailed Priya" are different states.
- Don't print anyone's email address on screen before a reply.

WHAT IT IS
Home is one sentence with three blanks you can change. A line under it says truthfully whether someone here fits. You write a note. It is emailed to one person now, or it waits and is emailed to the first person who joins and fits. Build one HTML file using the kit in design-pass/introductions/kit. Call Kit.shell('Home') first.

SWITCHES
- From the kit: ?as=twelfth|chicago|junior|alum1989, ?data=full|empty, ?theme=dark.
- Add:
  - &solo=1: you are the only member.
  - &sample=1: fills in the sample note.
  - &fail=1: saving fails.
  - &mail=off: saved, but no email service.
  - &waiting=1: a later visit with a note still waiting.
  - &as=new: the newcomer in state 6.
  - &view=email: the email.

DEMO PEOPLE
Start from PEOPLE.find and add these fields inside the prototype (demo only):
- Rick Salazar: did Football; Lubbock, TX.
- Priya Raman: Newspaper; Chicago, IL.
- Marcus Bell: Cross country; Evanston, IL.
- Anjali Mehta: Marching band; Houston, TX; college Rice; job Pediatrician.
- Tomás Rivera: none; Marfa, TX.
- Helen Voss: Newspaper; Madison, WI.
- Nora Whitfield: none; Dripping Springs, TX.
- Eli Brandt: none; Portland, OR.
- Grace Okonkwo: Tennis; Pittsburgh, PA.
- Will Tarrant: Basketball; Dallas, TX.
Add David, Sam and Jordan from PEOPLE.viewers, and one new demo person: Owen Castillo, class of 1998, physical therapist, Austin, TX, Tennis.

Who is here:
- data=full: everyone above except the viewer.
- data=empty: the same without Priya, Marcus, Anjali, Owen and Jordan.
- solo: nobody.
Maya is never in the pool. Never print a member count.

HOW FITTING WORKS
- All three blanks must be true. Compare whole values and ignore capitals. Never match on parts of words.
- City means the same city and state.
- "The same years as me" means class years three or fewer apart.
- If several people fit, pick the closest class year. A note goes to one person only.
- If nobody fits, find the closest person by loosening one blank at a time: years, then city, then activity. Stop at the first one that finds someone.
- In the real app, only match graduates who said they are 18 or over and are open to messages. Leave out faith, cultural, gender and sexuality groups.

What that gives:
- Jordan, full: Priya fits. Empty: nobody fits, closest is Helen.
- Sam, full: Owen fits. Empty: nobody fits, closest is Grace.
- David, full and empty: Rick fits.
- Maya, full: one grad fits. Empty: nobody fits.

STATE 1: WRITE THE NOTE, SOMEONE FITS (Jordan, full)
- H1, Besley 800, with the blanks as real buttons inside the sentence, underlined in red: "To whoever [worked on the newspaper] at Westlake, [any year], [living in Chicago]."
- Fit row: Priya's initials from Kit.face at 44px, then "Priya Raman fits." and under it "Class of 2015. Makes radio at WBEZ in Chicago."
- Box, label "Your note". Five rows, starting with an editable first line from the profile: "I'm Jordan Lee, class of 2022. I worked on the newspaper too, and I live in Chicago now." The cursor goes on a new line when the box gets focus.
- Under the box, "Add a question:" with three plain buttons that insert their text at the end:
  - Jordan: "Want to get a coffee?", "What should I know about living here?", "Who else from Westlake is here?"
  - Sam: "Do you still play?", "Want to hit on a Saturday?", "Where do you play now?"
  - David: "Want to get lunch?", "Who else from the team is out here?", "Which game do you still talk about?"
- Red button: "Send to Priya".
- Small print: "Priya gets this by email, with your email address so it's easy to reply. You'll see Priya's address only if Priya replies."

Activity phrases: Newspaper "worked on the newspaper"; Cross country "ran cross country"; Tennis "played tennis"; Football "played football"; Basketball "played basketball"; Marching band "was in marching band"; anything typed "did [what they typed]"; no activity "was", so it reads "To whoever was at Westlake".

CHANGING A BLANK
Tapping a blank opens a <dialog>: a bottom sheet at 390px, a 380px panel under the blank at 1440px. It holds radio buttons and a "Done" button. Escape cancels. Focus returns to the blank.
- Blank 1, title "What did they do at Westlake?": your own activities, "Anything", then "Something else" with a text box.
- Blank 2, title "When were they there?": "Any year", "The same years as me".
- Blank 3, title "Where do they live?": your city, "Anywhere", then "Another city" with a text box labelled "City and state".
The fit row and the red button update after Done. A polite live region reads out the new fit line.

STATE 2: NOBODY FITS YET (Sam, empty)
- H1: "To whoever [played tennis] at Westlake, [any year], [living in Austin]."
- Fit row, with an empty dashed circle and no face: "Nobody here fits yet. We'll email your note to the first Chap who joins and does."
- Closest person, directly below: Grace's initials, "Grace Okonkwo, class of 2011, played tennis and lives in Pittsburgh." with a quiet button "Write to Grace now".
- Jordan, empty: "Helen Voss, class of 1994, worked on the newspaper and lives in Madison." and "Write to Helen now".
- First line of the note: "I'm Sam Ortiz, class of 2009. I played tennis too, and I live in Austin."
- Red button: "Leave this note".
- Small print: "Your email address goes with it so they can reply. It waits for up to a year, and you can take it back."

Pressing "Write to Grace now":
- The H1 becomes "To Grace Okonkwo, class of 2011."
- The first line, if untouched, becomes "I'm Sam Ortiz, class of 2009. I played tennis at Westlake too, and we were there at the same time." Use the last part only when class years are three or fewer apart. If the text was edited, keep it.
- The button becomes "Send to Grace", with the same small print as state 1.
- A text link, "Back to whoever fits", restores everything.

Solo: same screen without the closest person. Fit row: "You're the first one here. We'll email your note to the first Chap who joins and fits."

STATE 3: ERRORS
- Pressed with only the ready-made first line: "Add a sentence or a question of your own first." Focus goes to the box.
- While saving, the button reads "Saving..." and can't be pressed twice.
- fail=1: "That didn't save. Your note is still here." Button: "Try again". Nothing moves and nothing is lost.

STATE 4: THE MOMENT ONE CHAP WRITES TO ANOTHER
Jordan presses "Send to Priya". Sample note: "I'm Jordan Lee, class of 2022. I worked on the newspaper too, and I live in Chicago now. I moved here three weeks ago for an editorial job and don't know anyone yet. Want to get a coffee?"
Sam's sample: "I'm Sam Ortiz, class of 2009. I played tennis too, and I live in Austin. I'm rusty and need someone to hit with on Saturday mornings. Do you still play?"

After it saves, the form folds into one sheet and focus moves to its heading:
- Sent: "Sent to Priya's email." then "A reply will come to jordan.lee@example.com." Button: "Write another note". Use "Sent" only once the mail service has accepted it.
- mail=off: "Saved, but not sent. Email isn't switched on yet, so Priya hasn't received this."
- Waiting: "Your note is saved." then "We'll email it to the first Chap who played tennis and lives in Austin." Buttons: "Change it" and "Take it back". Take it back asks: "Take this note back? It will be deleted." with "Take it back" and "Keep it".
- Waiting with mail=off adds: "Email isn't switched on yet, so nothing goes out until it is."
- After writing to the closest person, one extra quiet button: "Leave a note for someone in Austin too". It returns to state 2 with the original sentence.

STATE 5: A LATER VISIT (waiting=1)
One row above the sentence: "Your note to whoever played tennis, living in Austin, is still waiting." with a text link "Change it or take it back". No reminder, no date, no count. Three waiting notes at most. At the limit: "You have three notes waiting. Take one back to leave another."

STATE 6: THE PERSON WHO FITS JOINS (as=new, Owen just finished sign-up)
The first thing on Home:
- Sam's initials at 56px. H1: "Sam Ortiz left a note for you."
- "Sam is class of 2009 and an architect in Austin. The note is for whoever played tennis at Westlake and lives in Austin. You put both on your profile."
- "It's in your email now. Reply there and it goes straight to Sam."
- Quiet button "Send it to me again", text link "This isn't me".
- After "Send it to me again": "Sent again to o•••n@example.com."
- After "This isn't me": "OK. It will wait for someone else." Sam isn't told who said no.
- mail=off: replace the third line with "Email isn't switched on yet, so we can't send it to you. You'll get it when it is."
Never show the note's text here. Members read messages only in their own email. If nobody left a note, the newcomer sees state 1 or 2 and no fake welcome.

STATE 7: THE EMAIL (view=email)
A plain white email, 600px wide at most, system font, no art.
David's, with Rick as the writer:
- Subject: "Rick Salazar, class of 1989, is looking for someone from Westlake football in Lubbock"
- "David,"
- "Rick left this note for whoever played football at Westlake and lives in Lubbock. You put both on your profile."
- Rick's note: "I'm Rick Salazar, class of 1989. I played football too, and I live in Lubbock. I'm a fire captain here and I'd like to know who else from the team ended up out this way. Want to get lunch?"
- "Reply to this email and it goes straight to Rick. You don't need to log in."
- Footer: "Not you? Tell us and we'll pass it on. Stop all email from ChapConnect."
When the note went to a chosen person, the subject is "Jordan Lee, class of 2022, wrote to you about the Westlake newspaper". Under the email, the prototype shows a reply box with David's sample: "Rick, that was me. I'm off Thursday. Lunch?" It is labelled "Preview: David's own email".

STATE 8: MAYA (as=junior)
Her note is a public question on the existing Ask page. It is never a private message.
- H1: "Ask a Westlake grad who [went to Rice] and [works in medicine]."
- Blank 1: Rice, UT Austin, "went to any college", or a typed college. Blank 2: "works in medicine", "does any job". She has no activity, year or city blanks, because class plus band plus Rice would point to her.
- Medicine is a short hand-checked list of whole job titles: Doctor, Physician, Pediatrician, Surgeon, Nurse, Physician assistant, Pharmacist, Dentist.
- Fit row, full: "Someone here fits. They'll get your question by email." No name, no face. Empty or solo: "Nobody here fits yet. Any alum can answer now, and we'll also send it to the first one who fits."
- Box, label "Your question", empty. Buttons to add: "Did you have time for anything besides pre-med?", "When did you know you wanted to do this?", "What would you do differently in high school?"
- Above the button: "This is signed 'A Westlake student'. Your question and the answers are public to members, so leave out your name and anything that would tell people who you are."
- Red button: "Ask".
- After: "Your question is on the Ask page." and "Answers will show up there." With data=full, show it below with one demo answer: "Anjali Mehta, class of 2006, pediatrician: Yes, but I had to pick one thing and protect it. Everything else could wait." Beside the answer: "Report".
- No email address goes in either direction, there is no private reply and no connect button.
For the real build: hold any answer to a student that contains a phone number, email address or handle until someone checks it, and hide under-18 profiles from adults before launch.

LAYOUT
At 1440x900 (the header takes 150px): --paper ground, 40px sides. Left 760px: H1 at 42px, fit row, box, buttons. Right 480px: HERO.svg, viewBox '430 130 560 550', full height of the first screen, bridge kept, nothing added. The red button must end above y 860.

At 390x844 (674px usable): art strip 64px tall, viewBox '330 440 760 140'. H1 at 25px with 44px line height so each blank is a 44px target. Then the fit row, box (four rows), and red button at full width, ending above y 768 in state 1. In state 2, put the closest-person row under the red button on phones so the button still fits. The "Add a question" buttons and small print come after that. People are initials or photos only.

Dark mode uses the kit's .dark colors, and the art gets filter: brightness(.6) saturate(.85).

MOTION
- When a blank changes, the old fit row fades out and the new one fades in, 0.18s in all. A new face scales from 0.9 to 1.
- After a confirmed save, the form folds up to the height of the result sheet in 0.45s with the kit's --out curve, and the sentence stays at the top. It never starts before the save is confirmed.
- State 6 fades in over 0.25s, once.
- Reduced motion (Kit.calm): every change is instant.

ACCESSIBILITY
Each blank has a full label, such as "Activity: worked on the newspaper. Change". The H1 also has a plain hidden version that reads as one sentence. Errors are linked to the box. Everything works from the keyboard.

DONE WHEN
Jordan can send to Priya, Sam can write to Grace and leave a note for Austin, Owen can see that a note arrived, David can reply from the email, and Maya can ask without giving herself away. Each works at both sizes, light and dark, with saving, failed and mail-off states.

Honest weakness: Nothing in the app sends email today, and this idea is worthless without it. Email with true sent and failed results has to be built before the button ships.

With 12 members, most notes will find nobody. Naming the closest person softens that, but a lonely person may still read "nobody here fits yet" as bad news, and a waiting note may never be answered.

David only gets a note if he has joined, listed football, and somebody writes one that fits him. Typed activities will also miss each other ("Band" and "Marching band") until someone who knows the school checks a list of equivalents.

Class years and ages are self-declared and the database security rules have never run on a real database, so Maya's version must stay closed until those protections are tested.