# ChapConnect: shorten the distance from "we were both Chaps" to a real reply

ChapConnect is an alumni network for Westlake High School, Austin, Texas (mascot: the Chaparral, a roadrunner; people are "Chaps"). Not launched. It knows something LinkedIn never will: who sat in the same Westlake stands, the same fall. Make that shared history the thing people act on. The only result that counts is a real conversation between two Chaps.

## Keep
Pride of the Hills poster art, Westlake red #C8102E, navy #102047, limestone and cream, Besley (headings) and Libre Franklin (text), the roadrunner in the nav, the sunset theme switch, the common thread, a card growing into a profile, questions written from your own profile. Everything else can change or go.

## The four people everything is judged as
1. **Maya**, a Westlake junior (class of 2028, 16 years old). Robotics, marching band. Wants medicine, looking at Rice and UT.
2. **Jordan**, class of 2022, just moved to Chicago for an editorial job. Knows nobody there. Newspaper, cross country.
3. **David**, class of 1989, insurance agent in Lubbock, played football. He gets one email from us. He may never open the app.
4. **Sam**, class of 2009, architect in Austin, tennis. The 12th person ever to join. Almost nobody is here yet.

## What we measured in the running app
- Home at 1440x900: the poster ends at 885px (1006 for the junior). The first Message button is 1,448 to 1,944px down. On a 390px phone, 1,420 to 1,826.
- The junior, who has no job, is told five of six alumni "work in the same field as you".
- Jordan sees "40 Chaps are here", then "Went to a college like yours" as the best reason to talk to anyone.
- Field matching looks for bits of words: "Lawn care" is law, "Retail" is software (it contains "ai"), "Fossil preparator" is marketing ("pr"). Tax manager and product manager match on "manager".
- 40 people produce 71 to 76 groups; several of the ones "that fit you" say "No one else yet". 11 people produce 44 groups.
- After Send, the app says "We emailed it to ...". Nothing sends email. With the real database a failed save is only logged; the person still sees success.
- News claims 1,000 connections and profiles an invented alum.
Screenshots: design-pass/introductions/shots/*.png

## Rules that can't bend
- Members read messages only in their own email. No inbox in the app.
- Emails stay hidden until people message or connect. Students answer by class year only, on public questions. Under-18s can't show their name when asking.
- No invented people, numbers or activity outside the demo. No streaks, guilt, digests or "we miss you".
- Plain wording that says what a thing does. No corny copy, pink, clutter, tabs inside tabs, blurry logos or cartoon people cards. People appear as photos or initials, never birds.
- Accessible (keyboard, screen reader, contrast, reduced motion), at 1440 and 390px, light and dark.
- React 19, Vite, Tailwind 4, framer-motion, lucide-react, Supabase. No new UI libraries. Nobody commits or pushes.
- The database security rules have never run on a real database. Don't call them working.
