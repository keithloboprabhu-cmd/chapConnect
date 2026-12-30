# The email

CORRECTIONS THAT OVERRIDE THE SPEC BELOW
- Email leaves from a relay address. Neither person's real address is visible until the other replies. So never write "with your email address". Say: "Priya won't see your email address unless they reply, and you won't see theirs until then."
- Use "they", never "he" or "she", for anyone.
- Email is for adults writing to adults. A student never sends or receives a private message. A student's question is public, any answer is posted publicly first, and the student is told where to read it.
- For a student say "a Westlake student", with no class year, because a small class could be one person.
- Never say sent before it is. "Saved" and "We've emailed Priya" are different states.
- Don't print anyone's email address on screen before a reply.

## Route (chosen)
Use a relay reply address, one per email (option b). Hand the conversation to the two adults' own inboxes after the first reply. Put one ordinary web link in each email as a backup. For any pair that includes a student or anyone under 18, the relay never hands over.

WHY
Two fixed rules decide it. Reply must work in the member's own mail app, and the app must learn that a reply happened. Only an address we receive mail at does both.

THE NORMAL PATH (Jordan writes to David, both adults)
1. Jordan presses Send. The server saves the message and a send job in one transaction, then hands the email to the mail service.
2. David gets it from "Jordan Lee via ChapConnect" <r-RANDOM@reply.DOMAIN>. From and Reply-To are the same relay address. Jordan's real address is nowhere in the email.
3. David presses Reply in his mail app and types. No account screen, no link.
4. We receive the reply, check it, mark the message replied and unlock the pair. We send Jordan a clean copy with Reply-To set to David's real, confirmed address.
5. Jordan replies straight to David, and we are out of the conversation. If either uses the old relay address later (mail apps save it as a contact), it still works, because it doesn't expire while both accounts exist.

EMAIL 1, someone wrote to you
Subject: Jordan's own subject.
"Jordan Lee, Westlake class of 2022, wrote to you on ChapConnect.
[message, plain text]
Reply to this email and Jordan gets it. Replying shows Jordan your email address, and shows you theirs. If you don't reply, your address stays hidden.
Open Jordan's message on the web | Stop these emails | Report this message"
The common thread ("You both ran cross country") appears only if the server works it out. The browser's version can't be trusted in an email.

EMAIL 2, a question that fits you
Subject: "A question for you from a class of 2022 Chap".
"[question]
Reply to this email to answer. Your answer goes to the person who asked, with your name, class year and job. It isn't posted on ChapConnect unless you choose that afterwards. If this one isn't for you, you can ignore it."
- One question per email. The current queue merges several into one, which makes Reply ambiguous.
- A reply goes to the asker as a private answer. David then gets one note: "They have your answer. You can also post it on ChapConnect so other people can read it. See how it would look." Nothing is published from an email without that tap, because signatures and quoted text can't be removed reliably.

EMAIL 3, someone answered your question
From "David Smith via ChapConnect".
"David Smith, class of 1989, answered your question. [question] [answer]
Reply to this email to write back to David. Your reply shows your name. David sees your email address only if they write back to you."
- For the unlock rule, the asker's reply counts as a first message. David's next reply is what unlocks both addresses.
- If a student wrote the answer, no reply route exists and the email says so (see students).

EVERY EMAIL
Plain text plus very simple HTML. No tracking pixels, no rewritten links, no remote images, no attachments.

HOLD BACK UNTIL
Verified addresses, the inbound route and the age checks all exist. Until then the honest version of the button is option (d), not a false "Message sent".

## Who sees what
ADULT TO ADULT

Before sending. Jordan sees David's name, class and job, and no address, not even a masked one: a masked address is a clue, and today it is often invented. The dialog says "David won't see your email address unless they reply."

Email to David.
- From and Reply-To: "Jordan Lee via ChapConnect" <r-…@reply.DOMAIN>
- To: David only. No Cc.
- Return-Path: our bounce address. Message-ID: ours.
- DKIM signed by our domain. We can't put Jordan's address in From: it would reveal it and fail DMARC.
- David sees Jordan's name, class and message. He sees no address unless Jordan typed one, and we don't edit messages between adults.

Phones often show only the display name, so "via ChapConnect" must be in it. The name comes from the profile on the server, never from the browser or an inbound header.

David presses Reply. His mail goes to the relay with his real address, own display name, signature and quoted text. Only our server and mail service see that.

Copy to Jordan.
- From: "David Smith via ChapConnect" <new relay address>
- Reply-To: David's confirmed address
- Body: David's words, then Jordan's original beneath.
- Line: "David's email address is …. Your reply goes straight to them, from your own address, and ChapConnect won't see it."
- Jordan now sees David's address.

How David gets Jordan's address without opening the app: it is the From address on Jordan's next email. It is also on Jordan's card from the moment David replied. If Jordan never writes back and David never opens the app, David never sees it.

What unlocks: the confirmed email address only. Today contact_for() also returns the "preferred contact", which can be a phone number or Instagram handle. A reply shouldn't give that away.

QUESTION EMAIL TO AN ALUM
The alum sees "a class of 2022 Chap" or "a Westlake student" and the question. No name unless an adult asker chose to show it. No address. From is "ChapConnect" at a relay address.

ANSWER EMAIL TO THE ASKER
The asker sees the alum's name, class, job and answer. No address. The alum sees nothing new until the asker replies. An adult's reply shows their name, and the email says so first.

WHAT MAIL APPS DO TO THIS
- Reply All: our emails have one recipient, so it behaves like Reply. If David adds a Cc, those people get David's mail directly from him, with his address. We forward only to Jordan and don't pass the Cc on.
- Someone on that Cc who hits Reply All reaches the relay from an unknown address. It is held and David is asked.
- Forwarding by hand: the new reader sees names, the message and the relay address, but no real address before the hand-off. After it, a forwarded copy shows David's address, as any email would.
- Automatic forwarding (common with old alumni addresses): replies come from a different address, so the first is held and confirmed.
- Quoted text: David's quote contains Jordan's message, the relay address and our links. We strip these before passing it on. Mail apps mark quotes differently, so this is best effort. If we can't find the boundary, adults get the whole text minus relay addresses and links.
- Signatures: between adults we leave them, because the addresses are unlocked anyway. Protected pairs differ; see students.
- Auto-replies may go to the Return-Path rather than the relay address, so both must be able to receive and drop them.
- Bounces go to our Return-Path, never to the other member. A bounce report contains the recipient's real address.
- Saved contacts: a fresh email to a saved relay address joins that conversation instead of failing.
- Attachments: not carried. After the hand-off we tell the writer "Jordan got your message without the attachment. You can send it directly."

WHO ELSE SEES IT
The mail service handles both addresses and the text. Admins can open messages, as the policy says. Both belong in the Privacy Policy.

## On-screen states
- Before sending: "We'll email David for you. David won't see your email address unless they reply." For a student: "We'll email David for you. David sees your first name and class year, never your email address."
- Your address isn't confirmed: "Not sent yet. We emailed a code to jordan@example.com. Enter it and your message goes." The draft stays on screen.
- The code email can't be sent: "We couldn't email you a code. Your message is still here. Try again."
- They can't be emailed (imported record, or address never confirmed): no Message button. The card says "David can't get messages here yet."
- The alum hasn't agreed to hear from students (shown to students): "David isn't taking messages from students. You can ask a question instead."
- The person is a student: "You can't message a student directly. You can ask students a question that everyone can read."
- Saving: the button reads "Sending…" and can't be pressed twice.
- Saved and queued: "Saved. We're emailing David now." It never says sent at this point.
- Mail service accepted it, delivery not confirmed: "We've emailed David. We'll show here when it's delivered."
- Their mail server accepted it: "Delivered to David's email on 3 December. We can't tell whether they've read it."
- Temporary delivery problem: "David's email isn't accepting messages right now. We're still trying."
- Never saved: "Your message wasn't sent. It's still here. Try again."
- Connection dropped and we don't know: "We lost the connection and can't tell if that was saved. Checking…" then either "Saved" or "It wasn't saved. Your message is still here."
- Bounced: "We couldn't deliver your message. David's email address isn't working. Here's what you wrote." with Copy.
- Gave up without delivering: "We couldn't deliver this after three days. Here's what you wrote." with Try again and Copy.
- Already waiting on this person: "You wrote to David on 3 December. You can write again once they reply."
- Replied, adults: "David replied on 5 December. The reply is in your email. You can reach David at david@example.com."
- Replied, but the copy to you bounced: "David replied on 5 December, but we couldn't deliver it to you. Check your email address and we'll send it again."
- Replied, one of you a student: "David replied on 5 December. The reply is in your email." No address.
- Reply held, emailed to the person who replied: "Did you just reply to Jordan from another address? Send it / Don't send it." The original sender sees nothing new, because nothing has been delivered.
- Reply couldn't be forwarded, emailed to the person who replied: "Your reply hasn't reached Jordan. Their email address isn't working. We'll keep it for 30 days and send it if they fix it."
- Question saved, before any email: "Your question is posted." Then, per alum whose email was delivered: "Emailed to 2 Chaps who might know." If none could be emailed: "No one was emailed about this. Anyone on ChapConnect can still answer it." A private question can't say that, so it reads "No one was emailed about this yet."
- Emails turned off, page after the button: "Done. We won't email you messages or questions from other Chaps. You can turn this back on in your profile."
- Offline or demo copy of the app: "This is a demo. Nothing was emailed."

## Fixes from the attack that change the emails
- Answers to a protected member's question are posted publicly before she is emailed, with no reply route. The off switch covers questions as well as messages.
- The server picks every question recipient, including in pass_question() and widen_question(). No browser-supplied ids.
- Age gets its own guarded column. Fix the Dashboard.jsx save path that wipes it. Anyone with no age on file is protected, and a thread can become protected but never stop being protected.
- Take protected members out of directory_profiles() and the other tables every member can read. Drop the class year from student emails while classes are small.
- Replace the prewritten student draft: first name only, no city, no request for a call. Remove the sender's surname from everything a protected member sends.
- Members lose select on relay_messages. export_my_data() stops returning the other person's id, name or uncleaned text.
- Clean every field a protected member writes, including questions and subject lines, before saving.
- Use is_protected() in answer_question(), scrub_question(), enqueue_question_emails(), contact_for(), accept_connect(), asker_contact() and the Email 3 template.
- No web reply link and no remembered second address in protected threads. For adults, a web reply needs a sign-in or a code.
- Protected threads: one adult message per student message, and the address closes after a quiet period.
- Email 1 says above the message that the sender isn't verified and which address a reply reveals. Offer a reply that keeps the address hidden, and hold likely auto-replies.
- Per-recipient email cap, a question limit per asker, no live links in a first message, and CAPTCHA before email is switched on.
- The server sets user_profiles.id on insert, and directory_profiles() stops publishing user_id.

## Full list of holes
- [blocker] The off switch does not close the channel. Maya (16) asks a shared question. David, routed to it, replies by email. The design sends that reply to her as a private answer, publishes nothing, and logs it nowhere others can see. If she replies, it 'follows case 1'. The design also says that with the Case 1 switch off, 'students still have questions'. -> An unverified adult can write privately to a minor through the question route even when student messaging is off. She may have left her question public and never chosen a private exchange. Today an answer to a shared question can be read by everyone (visible_questions, security_1_functions.sql:224-234), and Terms line 65 and the brief's public-question rule rest on that openness. FIX: For a protected asker, hold an emailed answer until the adult taps to post it publicly. Then email Maya the posted answer from an address with no reply route; follow-ups happen in public on ChapConnect. Don't let a protected member make a question private. Make the off switch cover answers and replies as well as Case 1.
- [blocker] An adult picks himself as the recipient of a minor's question. (1) pass_question() accepts any id as p_next (security_1_functions.sql:320-343), so one routed alum can hand the question to an accomplice. (2) widen_question() can be called by any signed-in account and takes p_more from the caller (347-372). On a public question unanswered for 72 hours that hasn't been widened, he passes his own profile id. The routed_to change queues the email if he ticked 'open to students' (409-452). -> He receives the question email with a live reply address to the student. The design fixes widen_question but does not mention pass_question. It also leaves the first routing choice in the asker's browser. FIX: The server chooses every recipient: first round, pass and widen. Remove p_next, p_more and p_why from what browsers can send. Email a minor's question only to alumni an admin has approved.
- [blocker] A 17-year-old who has just graduated joins as an alum with age 13 to 17. In Edit Profile he changes 'Where you are now' from Working to 'In college' and saves. For alumni the form loads post_grad_program as an empty string (Dashboard.jsx:226). The non-alumni save path then writes '' || null (Dashboard.jsx:486-488). -> The save wipes ageBand. He is now flow_type 'recent' with no age. The design treats only a student with no age as protected, so is_protected() returns false. A new adult message is an adult pair, and his first reply hands over his real address. No one lied; it is an ordinary edit. The design's finding about 17-year-old graduates misses this. FIX: Store age in its own server-guarded column that a profile save can't touch. Treat anyone with no age on file as protected, whatever their flow_type. Only an admin can loosen it. Fix the save path before any email is switched on.
- [blocker] An adult gets 'Maya, class of 2028' or 'a class of 2028 student' by email. He calls directory_profiles() from the browser console with any free account. It returns every profile, students included, with full name, class, city, activities and target colleges, majors and careers (security_1_functions.sql:89-98). The only filter is in the browser (supabaseClient.js:55). -> He matches class year plus the subject of the question (medicine, Rice) to one full name. With few members, 'class of 2028 student' may be one person. This defeats 'first name, no surname' and the anonymous question label. The design lists the function as a finding, but its data section never changes it. FIX: Leave protected members out of directory_profiles() for everyone but themselves and admins. Check group_posts, group_memberships and work_experiences too, which every member can select (security_2_lockdown.sql:49-68). In emails say 'a Westlake student' with no class year until that class has enough members. Update the Privacy Policy table to match.
- [blocker] Maya writes to David and keeps the text the app wrote for her. The draft says "I'm Maya Patel (WHS '28), in Austin" and signs off 'Maya Patel' (alumniMatchingEngine.js:358-367, opened from Dashboard.jsx:1801). The match page draft does the same, with 'a Westlake student' (OutreachMessage.jsx:33, 182). Both ask for a 15-minute call. -> The email header says 'Maya' and the body gives her full name and often her city. The design removes contact details, not names, so its 'no surname' promise fails on the default path. The app also has a 16-year-old asking an unverified adult for a phone call. FIX: Write a separate student draft on the server: first name only, no city, no call. Remove the sender's own surname from the subject and body of anything a protected member sends. Build the display name from a first-name field, since the profile name is free text.
- [blocker] An adult in a protected thread, or one answering an anonymous student, skips the screen and runs select * from relay_messages. -> The design revokes insert but keeps the select rule that gives both parties the whole row (security_2_lockdown.sql:78-80). The row holds sender_id and a server-filled sender_name. For a student first known only as 'class of 2028 student', her reply is a row carrying her real id and perhaps her full name. export_my_data() returns the same rows (security_1_functions.sql:481). If the stored body is the original text, the contact details removed from the email are there too. FIX: Revoke select on relay_messages from members. Give them only the state-and-dates function. In a protected thread, show the other side a random per-thread key, as question_out() already does for student answers. Store the cleaned text separately from the original, and make export_my_data() return only the member's own words plus what they were actually sent.
- [blocker] Maya types 'you can email me at maya.p@example.com' in her question, or puts her number in the subject line of a message. -> The design cleans replies and Case 1 messages, but never says the question text is cleaned before Email 2. It says Email 1 uses the sender's own subject. scrub_question() clears only the asker_email column, not the text (security_1_functions.sql:180-217). Her address goes to every routed alum and, if shared, to every member. FIX: Run the same cleaning on every field a protected person writes: question, subject, body and answer. Do it on the server before saving, and tell her while she can still edit. Use a fixed subject for protected threads.
- [serious] David forwards Maya's email to a friend, or it sits in a shared inbox. The friend opens the backup web link and writes a reply there. -> The sender check in step 4 covers email only. The design says signed links never sign anyone in, and it doesn't ask for any other proof on the web reply. A non-member could write to a 16-year-old under David's name. In an adult pair, the same link could unlock David's address without him. FIX: No web reply link in protected threads. For adults, a reply on the web needs a sign-in or a code sent to the confirmed address before it is delivered or unlocks anything. Don't show message text on a page reached by link alone.
- [serious] Grandfather David adds his wife to Cc when he answers Maya. She hits Reply All. Her mail reaches the relay from an unknown address, is held, and David is asked. He taps 'Send it'. The design says a yes can remember that address. -> A non-member's address is now accepted as David, so she can keep writing to a minor under his name with no further check. FIX: In a protected thread, never remember another address and never release mail from one. Tell David to reply from his own address. For adults, show the address and the full text before the yes, and make remembering a separate choice.
- [serious] Maya writes to David once. He saves the contact and keeps writing. The reply address stays open while both accounts exist. 'One unanswered message per pair' applies to send_message, not to mail arriving at the relay. -> One hello gives an adult an unlimited, permanent private line to a minor until she presses Stop. FIX: In protected threads, allow one adult message per student message and hold the rest. Close the address after about 14 days of quiet; only the student can reopen it. Set a daily cap on inbound mail per thread.
- [serious] Maya replies from a mail app that quotes the header block, including 'To: Maya Patel <maya…>', or has a signature reading 'Maya Patel, Westlake HS'. If the quote boundary isn't found, the design cleans the whole text and sends it. -> The cleaning removes the address but not the name. For a student who was only 'a class of 2028 student', her own reply reveals who she is. The design warns her about typing her name, but this is added by the mail app. FIX: Send protected members' emails to the bare address with no display name. Remove the member's own full name and surname from every outgoing copy. If the boundary can't be found in a protected thread, hold the mail and ask her to confirm the exact text.
- [serious] An adult asks a public question. A 17-year-old graduate, stored as an alum, answers it. answer_question() decides who is a student by flow_type only (security_1_functions.sql:260). -> The answer shows full name, class and job, and can offer to connect. Email 3's exception covers only 'a student', so the adult gets a reply route to a minor that the minor didn't open as a conversation. This breaks the design's own Case 2. FIX: Use is_protected() in answer_question(), scrub_question(), enqueue_question_emails() and the Email 3 template. Any protected answerer is shown without a name, with no offer to connect and no reply route.
- [serious] A member deletes their own profile row and inserts a new one whose id is another member's user_id. directory_profiles() publishes every user_id. The insert rule checks only user_id (security_2_lockdown.sql:41-42), and my_ids() trusts the row's id (security_1_functions.sql:34-41). -> If id is a uuid members can set (the table definition isn't in the repo, so this is unconfirmed), they could read that person's questions and messages and pass contact_for() as them. The design's guard says members can't change id; as worded it covers edits, not inserts. FIX: Have the server set id on insert and refuse any client value. Stop publishing user_id in directory_profiles(). Make my_ids() safe by keeping account ids and profile ids in separate checks.
- [serious] A stalker makes a free account as 'Class of 1989, football' and sends David a warm note. David replies 'Sorry, who is this?'. Or an out-of-office without the usual marks comes back from his confirmed address. -> Either one counts as the reply and gives the stalker David's real address for good. The design admits some auto-replies will get through, so an address can be disclosed with no human act. The address revealed is the confirmed one, which may not be the one David replied from. The email also presents 'Jordan Lee, Westlake class of 2022' as fact although nobody checks members. FIX: Put 'ChapConnect hasn't checked who this is' and 'Replying shows Jordan this address: david@…' above the message. Offer 'Reply without sharing my address', which stays on the relay. Hold a reply that arrives within a couple of minutes, or resembles an auto-reply, and ask David first.
- [serious] A bored spammer opens 30 free accounts with throwaway addresses. Each sends David one message with a link. Others post questions routed to the same alumni. -> Message limits are per sender, so David gets 30 emails in a day, signed by our domain, with live links. No limit on question inserts is given. The three-a-week question cap counts per alum (security_1_functions.sql:428-430), so junk questions also use up the slots for real ones. SECURITY.md:34-40 leaves CAPTCHA off and raises the sign-up limit. FIX: Cap first-contact emails per recipient (for example three a day, the rest queued). Limit questions per asker. Remove or refuse links in a first message. Add CAPTCHA to sign-up before email is switched on.
- [minor] Two people start as an adult pair. One later corrects their age to 13 to 17. -> The design fixes the mode when the conversation starts, so the thread stays adult and the relay can still hand over the minor's address. FIX: Let the mode move one way only: recheck on every message, and switch to protected as soon as either person is protected.
- [minor] Maya presses Stop. David writes again. -> He is told 'This person isn't on ChapConnect any more'. That is untrue, and he can see it is untrue if she still appears anywhere, which tells him he was blocked. The design meant to hide that. FIX: Use one true line for every closed address: 'This message wasn't delivered. This conversation is closed.'

## What the owner must provide
- A domain you own and control. The code mentions chapconnect.app, but I couldn't confirm it is yours. A free hosting address can't be used for this.
- DNS access to add: SPF and DKIM records for sending, a bounce (Return-Path) record, an MX record on a separate name such as reply.DOMAIN so all mail to it reaches us, and a DMARC record. Start DMARC in report-only mode, then tighten it.
- An account with a mail service that supports all of this: sending from your domain with your own DKIM and Return-Path; receiving any address at a subdomain; passing on full headers, the envelope sender and the raw message; SPF, DKIM and DMARC results on incoming mail; signed webhooks that retry; delivered, delayed, bounced and complaint events; custom headers; a way to avoid double sends; open and click tracking fully off; short retention; and a data agreement that suits users under 18.
- The same or another mail service connected to Supabase sign-in. Supabase's documentation says its built-in email only delivers to your own project team, so confirmation codes won't reach members without this.
- A real mailbox at that domain, read by an adult, for reports, privacy requests and parents. Today everything goes to one school-district address, kl93951@eanesisd.net, and an address like that can be closed or filtered by the district.
- A postal address for the email footer, if the attorney says one is needed.
- The operator's legal name. src/legal/legalConfig.js still has it blank.
- A decision on student messages to alumni: on through the relay with addresses never shared (my suggestion), or off at launch with questions only.
- A decision on how long to keep student conversations for safety, who may read them, and who answers a report and how fast.
- Agreement that the "open to students" box starts unticked. Fewer alumni will be emailed at first, but those who are will have said yes.
- Agreement not to email anyone on the imported alumni list. Those people never joined.
- The attorney's review of the changed Privacy Policy and Terms, the rules on minors, and whether these emails count as commercial.
- A staging Supabase project where the security files and email can be tested before real members. Neither has ever run.
- A few test inboxes: Gmail, Outlook, Yahoo, iCloud, a work account and a district account. I haven't tested how any mail app treats these emails, and I don't know whether district student accounts can receive outside mail.