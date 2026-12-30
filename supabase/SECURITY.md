# Turning on ChapConnect's security

The Privacy Policy promises things the database has to enforce: other members
can't read your email, only admins see the CRM, and so on. The code for that
is in the repo. These steps switch it on. Do them in this order, on a staging
Supabase project first.

**What has been tested (December 29, 2026).** Every file was run on a throwaway
local copy of Supabase's Postgres, with 118 checks acting as visitors, students,
under-18s, members and admins, and the app was run against a local Supabase.
**None of it has run on the real project.** The real `user_profiles`, `mentors`
and `student_matches` tables aren't defined in this repo, so the test guessed
their columns from the app. An independent review was started but not finished.
Its suggested fixes are in `PROPOSED_FIXES.diff`, unchecked and not applied.
**Settle those before running this SQL on the real project.**

## 1. Run the setup files, if you haven't

In the Supabase SQL editor: `alumni_platform.sql`, `board_setup.sql`,
`group_posts_setup.sql`, and `crm_setup.sql` if you use the CRM.

## 2. Run `security_1_functions.sql`

This only adds things, so the current site keeps working. It changes three
things about new rows: email addresses are blanked from messages and questions,
messages to or from a student, or from someone with no profile, are refused,
and so are group posts by anyone but an adult alum (`check_group_post()`). It adds:

- `directory_profiles()`: every alum's profile without email, mailing address
  or private details. Students are left out: before this, any account could read
  every student's name and city from the server, even though no page showed them.
- `is_student_profile()`: the rule for who counts as a student here (current
  students, classes that haven't graduated, and anyone who says they're under
  18). The app has the same rule in `src/utils/studentPrivacy.js`.
- `contact_for()`: someone's contact details, only after a reply or an agreed
  connection.
- Question actions that check who's making them.
- A server-side email queue.
- `export_my_data()` and `delete_my_account()`.
- A guard so nobody can make themselves an admin.

## 3. Turn on anonymous sign-ins

Supabase → Authentication → Sign In / Providers → **Allow anonymous sign-ins**.
Visitors who don't use Google get a real (anonymous) account per browser, so
the database knows whose rows are whose.

Then check the rate limit for anonymous sign-ins (Authentication → Rate
Limits). Everyone on Westlake's network shares one IP address, so a low
per-IP limit would lock students out. Raise it to a few hundred an hour.

**Don't turn on CAPTCHA yet.** The app doesn't send a CAPTCHA token, so every
anonymous sign-in would fail. Add Cloudflare Turnstile to the app first: it's
the main defense against scripted bulk sign-ups.

## 4. Deploy the new app

Set these in Vercel → Settings → Environment Variables:

| Variable | Value |
|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | as now |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | the same two values. The AI matcher uses them on the server to check callers are signed in. |
| `GEMINI_API_KEY` | only if you want AI matching. It must be a **paid-tier** key: the Privacy Policy says Google won't train on the data, and that's only true on the paid tier. |
| `VITE_AI_MATCHING` | `on` to use AI matching, otherwise leave unset |

Remove `VITE_GEMINI_API_KEY` everywhere. Anything starting with `VITE_` is
built into the public JavaScript. If that variable was ever set on a deployed
build, the key is public: **rotate it** in Google AI Studio.

## 5. Run `security_2_lockdown.sql`

This switches on row-level security and drops the old open policies. The anon
key on its own then reads nothing. After this:

- Members read others only through `directory_profiles()`.
- Messages are visible only to the two people in them.
- The CRM is admin-only.

Running it before step 4 breaks the old site.

Any profile created before step 3 used a made-up browser id, not a real
account, so after this step its owner can't edit or delete it. Admins still
can. If there are real people among those rows (the code mentions a table of
about 1,150), ask them to sign up again, or move each row to its owner's new
account by hand.

## 6. Make yourself an admin

Sign in to the site with Google once, then in the SQL editor:

```sql
update public.user_profiles set is_admin = true where user_id = '<your auth user id>';
```

Your auth user id is under Authentication → Users.

## 7. Check it

First, look for anything these files don't know about. A table listed here is
open to anyone with the public key:

```sql
select tablename from pg_tables where schemaname = 'public' and not rowsecurity;
select viewname from pg_views where schemaname = 'public';
-- Should return nothing: a profile id that is someone's account id.
select p.id from public.user_profiles p join auth.users u on u.id::text = p.id::text;
```

Each SQL file ends with checks to run. At minimum:

- With just the anon key and no session, `select * from user_profiles` returns nothing.
- As a normal member, `/admin` says "Admins only", and `donations` returns nothing.
- Two test members can't see each other's email until one replies to the other's message.
- As a member under 18: insert a question with `"anonymous": false` and someone
  else's name as `asker_label`. It must come back as "Class of [year] student".
- As a student: answer a question for students. Another member sees "Class of
  [year] student" and an id that isn't in the directory, and no connect button.
- As an alum who picked 13-17, and as an account with no profile: insert a group
  post, then a message. Both must fail.
- As an alum: insert a private question with a student's id in `routed_to`. That
  student must not see it, and answering it must fail.
- "Download my data" and "Delete my account" on the You tab work. After deleting, the account is gone from Authentication → Users.

## Still to do before launch

- **Send question emails.** `email_outbox` fills up, but nothing sends it yet.
  You need a scheduled job (for example a Supabase Edge Function on a cron)
  with an email provider, using the service role. The Privacy Policy depends
  on these rules:
  - Send rows where `sent_at` is null, and stamp `sent_at`.
  - **At most one email per address per day.** If that address already got an
    email in the last 24 hours, wait. The queue merges questions only into
    unsent rows, so this limit is the sender's job.
  - The three-questions-a-week cap is enforced when rows are queued.
  - Every email links to the question and has an unsubscribe link that turns
    off "open to students reaching out".
- **Fill in `src/legal/legalConfig.js`:** the operator's legal name and whether you're affiliated with Eanes ISD.
- **Have a Texas-licensed attorney review** `/privacy` and `/terms`.
