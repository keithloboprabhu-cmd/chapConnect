# Email: handoff for Kyle

No email code exists yet. Today a message is saved and the app says it wasn't sent.

## Decided
- **Service: Resend.** It takes replies at any address on our domain and reports SPF, DKIM and DMARC results for each one. The free plan is 3,000 emails a month and 100 a day, and replies count toward both. Over the limit, Resend refuses the email and doesn't retry it, so our side has to.
- **No domain yet.** One is needed before any real email. Put replies on a subdomain such as `reply.DOMAIN`.
- **No inbox in the app.** People read and answer in their own email.
- **Private messages are between adult alumni only.** Students and under-18s use public questions on Ask.

## How a message should travel
1. The app inserts a row in `relay_messages` with status `queued`.
2. A server job emails the recipient from "Jordan Lee via ChapConnect", using a random reply address made for that message. Jordan's real address appears nowhere.
3. The job sets `status = 'sent'` only after Resend accepts the email.
4. The recipient presses Reply. A webhook checks Resend's signature, the sender's address and the authentication results, then marks the row replied.
5. The sender gets the reply by email. From then on, both can see each other's address.

Out-of-office replies and bounces must not count as a reply, because a reply reveals an address.

## Where it plugs in
- `src/utils/messageRelayStore.js`: `deliverMessage()` saves the message. `VITE_EMAIL_ON=1` switches the app to its email wording.
- `src/utils/messageCopy.js`: all the on-screen wording. Before turning email on, add a "Saved, we're emailing them now" state. The current "saved" text says email doesn't work yet.
- `relay_messages`: only the service role can mark a row sent. `reply_to_message()` needs a signed-in member, so the webhook must update the row itself.
- `email_outbox`: emails about Ask questions. It fills up and nothing sends it. The sending rules are in `SECURITY.md`.
- `api/match.js`: an example of a server function that keeps its key out of the browser.
- `design-pass/introductions/emails/`: finished email designs. Remove the block marked PREVIEW ONLY.
- `design-pass/introductions/specs/email.md`: the full design and its known holes. Where it lets students send messages, this note wins.

## Fix before turning it on
- The SQL in this folder has never run on a real database. Run it on a staging project first.
- People who join without Google never confirm their email address. Confirm it before emailing them.
- Supabase's built-in sign-in email reaches only the project's own team. Connect Resend there too.
- `pass_question()` and `widen_question()` accept recipients chosen by the browser. The server should choose.
- `contact_for()` also returns the preferred contact, which can be a phone number. A reply should unlock only the email address.
- Limit how many first messages one person can receive in a day.
- Every email needs working "stop these emails" and "report this" links.

## Never
Say "sent" before it is, lose a draft when sending fails, email anyone on the imported alumni list, or send digests and "we miss you" emails.

## Where messages start on screen
Home (`src/components/home/`), and Find, Groups and profiles through `writeTo` in `src/pages/Dashboard.jsx`, which opens `SendMessageModal.jsx`. The drafted text comes from `src/utils/introductions.js`. `src/components/Reach.jsx` decides whether someone sees a Message button, "saved, not sent yet" or the person's contact, from what `messageRelayStore.js` returns, so an emailed reply only has to update the store.
