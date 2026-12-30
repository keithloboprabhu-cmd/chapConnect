import { Link } from 'react-router-dom';
import { LEGAL, operatorName } from './legalConfig';

// The Privacy Policy, as sections for LegalPage. Every statement here has to
// stay true of the app: when a feature changes what it collects, shows or
// shares, change this too.
const mail = () => <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>;

// What | everyone on ChapConnect | people you message or connect with | admins.
// Mirrors directory_profiles(), contact_for() and the policies in
// supabase/security_*.sql, plus what the app shows. Check those when it changes.
const VISIBILITY = [
  ['Name, class year and Chap picture', 'Yes', 'Yes', 'Yes'],
  ['City you live in', 'Yes', 'Yes', 'Yes'],
  ['College, major, further study, current and past jobs', 'Yes', 'Yes', 'Yes'],
  ['Westlake activities, favorite classes and highlight', 'Yes', 'Yes', 'Yes'],
  ['Groups you join and what you post in them', 'Yes', 'Yes', 'Yes'],
  ['What you\'re happy to hear about, and whether you\'re open to students', 'Yes', 'Yes', 'Yes'],
  ['Students: colleges, majors, careers and cities you\'re considering', 'No', 'No', 'Yes'],
  ['LinkedIn link, if it\'s how you want to be reached', 'Yes', 'Yes', 'Yes'],
  ['Email and other contact details', 'No', 'Yes, as explained below', 'Yes'],
  ['Messages you send', 'No', 'Only the person you sent it to', 'Yes'],
  ['That a question came from you', 'No, unless you show your name', 'Only someone you agree to connect with, unless you show your name', 'Yes'],
  ['Mailing address', 'No', 'No', 'Yes'],
  ['Age range, email choices, donation records and staff notes', 'No', 'No', 'Yes'],
];

export function privacySections() {
  return [
    {
      id: 'summary',
      title: 'The short version',
      body: (
        <ul>
          <li><strong>If you're an alum, other people on ChapConnect can see your profile.</strong> That includes your name, class year, city, college and work. We don't check that everyone who joins went to Westlake, so only add what you're comfortable with anyone here reading. <a href="#visibility">See exactly who can see what</a>.</li>
          <li><strong>Your email and other contact details start out hidden.</strong> People see them only after one of you replies to the other's message, or when you both agree to connect.</li>
          <li><strong>If you're a current student, other members can't see your profile.</strong> They only see your class year, on questions you ask or answer.</li>
          <li>Your mailing address, if you give one, is never shown to other members.</li>
          <li>We never sell your information, and we never use it for advertising. ChapConnect has no ads, no ad trackers and no analytics cookies.</li>
          <li>Questions you ask are anonymous unless you choose to show your name. They show only your class year. Members under 18 are always anonymous when they ask, and students are when they answer.</li>
          <li>You can see, fix, download or delete your information at any time.</li>
          <li>You must be at least {LEGAL.minimumAge} to use ChapConnect.</li>
        </ul>
      ),
    },
    {
      id: 'who',
      title: 'Who we are',
      body: (
        <>
          <p>ChapConnect is a network for Westlake High School alumni and current students, run by {operatorName()} (“ChapConnect”, “we”, “us”). This policy explains what we collect, why, who can see it, and the choices you have. It applies to the ChapConnect website and any emails we send.</p>
          {!LEGAL.affiliated && <p>ChapConnect is independent. It is not run or endorsed by Eanes ISD, Westlake High School or the Eanes Education Foundation, and they do not receive your information from us.</p>}
          <p>Questions about this policy go to {mail()}.</p>
        </>
      ),
    },
    {
      id: 'visibility',
      title: 'Who can see what',
      body: (
        <>
          <p>ChapConnect is a directory of alumni, so other people seeing your profile is the point of it. This table shows what each group can see of an alum's profile. Students aren't in the directory: only administrators can open a student's profile.</p>
          <div className="legal-table" role="region" aria-label="Who can see what" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th scope="col">Your information</th>
                  <th scope="col">Everyone on ChapConnect</th>
                  <th scope="col">People you message or connect with</th>
                  <th scope="col">Admins</th>
                </tr>
              </thead>
              <tbody>
                {VISIBILITY.map(([what, everyone, contacts, admins]) => (
                  <tr key={what}>
                    <th scope="row">{what}</th>
                    <td>{everyone}</td>
                    <td>{contacts}</td>
                    <td>{admins}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3>We don't verify members</h3>
          <p>We don't check identities, run background checks, or confirm that each person went to Westlake. Treat anything marked “Yes” under “Everyone on ChapConnect” as something a stranger could read. Almost all of it is optional, and you can remove it from your profile at any time.</p>

          <h3>When your contact details are shared</h3>
          <ul>
            <li><strong>One of you replies to a message.</strong> Sending a message doesn't share your email address. Once either of you has replied to the other's message, you can each see the other's email and preferred contact details.</li>
            <li><strong>You both agree to connect.</strong> If someone answers your question and offers to talk, and you say yes, you can each see the other's contact details.</li>
            <li><strong>You choose LinkedIn as the way to reach you.</strong> That link is part of your profile, and everyone on ChapConnect can see it.</li>
          </ul>
          <p>Students don't send or receive messages. A student's contact details are shared only if they agree to connect with someone who answered their question.</p>

          <h3>Questions and answers</h3>
          <p>A question goes to a few alumni who fit it. If you leave it shared, everyone on ChapConnect can read it and its answers. If you make it private, only you, the alumni it was sent to and administrators can. Questions are anonymous to start with: they show “Class of [year]”, not your name, so leave out details that would give away who you are. If you turn off “Remain anonymous”, your name shows on that question. Members under 18 can't turn it off. Answers from alumni show the name, class year and job of the person who wrote them.</p>
          <p>Questions can also go to current students, or be about Westlake memories. Students who answer are shown as “Class of [year] student”, never by name, and are never offered to connect. Questions for students are open to every student rather than sent to one, and the questions and answers are always readable by everyone, so adults and students don't have a private conversation there. A small class or a detail in an answer could still give away who wrote it.</p>

          <h3>What administrators can see</h3>
          <p>Administrators can open any profile, including contact details and mailing addresses. They can also open messages and see who asked a question. We use that access only to run ChapConnect, look into a report, keep people safe, fix a problem or follow the law.</p>

          <h3>What we can't control</h3>
          <p>Our <Link to="/terms#member-info">Terms</Link> forbid copying members' information or using it for sales, fundraising or mailing lists, and we remove people who do. But we can't stop someone from remembering, saving or passing on something they've already seen. Deleting it here doesn't delete their copy. If someone misuses your information, tell us at {mail()}.</p>
          <p>There are no profile pages on the open web, and we don't give members' information to search engines.</p>
        </>
      ),
    },
    {
      id: 'collect',
      title: 'What we collect',
      body: (
        <>
          <h3>What you give us</h3>
          <ul>
            <li><strong>Account details:</strong> your name and any name you go by, and your email address. If you sign in with Google, Google tells us your name, email address and profile picture. If you join without Google, we create an account tied to your browser, and we don't check the email address you give us.</li>
            <li><strong>Westlake details:</strong> your class year, the age range you choose at sign-up, and, if you add them, your Westlake teams, clubs, activities, favorite classes and a highlight.</li>
            <li><strong>Where life took you:</strong> the city you live in, your college, major and further study, your job, company and past jobs, and a LinkedIn link if you add one.</li>
            <li><strong>Student plans:</strong> for current students, the colleges, majors, careers and cities you're considering. All of it is optional.</li>
            <li><strong>Your Chap picture:</strong> the cartoon Chap you pick. We don't ask for photos of you.</li>
            <li><strong>How to reach you and what you'd like:</strong> your preferred contact method and contact details, whether you're open to students reaching out, whether you want the newsletter, what you're happy to hear about, and, if you choose to give one, a mailing address.</li>
            <li><strong>What you post and send:</strong> messages, questions, answers, group posts, board posts, the groups you join, answers you mark helpful and the people you choose to connect with.</li>
          </ul>
          <p>Some activities or groups you choose to list or join, such as a faith group or the Gender and Sexuality Alliance, can say something sensitive about you. Listing or joining them is always optional. If you do, you agree to us showing it to other members as part of your profile or the group, and you can remove it at any time.</p>

          <h3>What we collect automatically</h3>
          <ul>
            <li><strong>Basic request logs.</strong> Like every website, our hosting and database providers record technical details when your browser connects: your IP address, browser type, the page or data requested, and the time. These are used to run and secure the service.</li>
            <li><strong>Browser storage.</strong> We keep a few things in your browser's local storage: your sign-in session, your theme choice, and which answers to your questions you've opened. We don't use advertising cookies, analytics tools, tracking pixels or device fingerprinting.</li>
          </ul>

          <h3>What others add</h3>
          <p>ChapConnect's administrators may keep internal notes and tags about members, and records of donations to Westlake causes, to run alumni outreach. These are never shown to other members. Other members may also mention you in something they post; if that worries you, ask us to look at it.</p>

          <h3>What we don't collect</h3>
          <p>We don't ask for your Social Security number, government ID, payment card or bank details, date of birth, precise location (GPS), biometric data, or photos of you.</p>
        </>
      ),
    },
    {
      id: 'use',
      title: 'How we use it',
      body: (
        <>
          <ul>
            <li><strong>To run the directory.</strong> Find lists every Chap and puts the ones you have the most in common with first: the same college, field, company or city, nearby class years, and the same Westlake teams, clubs and classes. Nothing is ranked by payment, ads or popularity.</li>
            <li><strong>To route questions.</strong> When someone asks for advice, we send it to three alumni whose college, company, field or city fits. Questions about Westlake go to people with shared class years, teams, clubs or classes, and if nobody answers in three days, two more people get it. Questions for current students aren't sent to anyone in particular: every student can see and answer them. To spread the load, we try not to send anyone more than two unanswered questions at once or three in a week, unless too few other alumni fit. We also consider how often someone has answered or passed on questions.</li>
            <li><strong>To send emails you asked for</strong> (see “Emails” below).</li>
            <li><strong>To keep people safe:</strong> to prevent abuse, investigate reports, enforce our Terms and protect students.</li>
            <li><strong>To keep the service working and secure,</strong> and to understand in aggregate how features are used so we can improve them.</li>
            <li><strong>To meet legal obligations.</strong></li>
          </ul>
          <p>Some matching features use an AI model to suggest who you might want to talk to. When they do, we send the AI provider profile details such as class year, colleges, majors, careers, companies, activities, classes and city. We never send names, email addresses or contact details. Suggestions are only suggestions: nothing about your access to ChapConnect depends on them.</p>
          <p>We don't use your information to make decisions about you that have legal or similarly significant effects.</p>
        </>
      ),
    },
    {
      id: 'sharing',
      title: 'Who we share it with',
      body: (
        <>
          <p>We never sell or rent your information, never share it for advertising, and never give it to data brokers. We share it only in these cases:</p>
          <h3>Service providers who work for us</h3>
          <p>These companies process information only to provide their service to us, under contracts that limit what they can do with it:</p>
          <ul>
            <li><strong>Supabase</strong> stores our database and handles sign-in.</li>
            <li><strong>Vercel</strong> hosts the website.</li>
            <li><strong>Google</strong> provides Google sign-in (if you choose it); serves our fonts and the college logos shown next to college names, which means your browser asks Google for them and Google sees your IP address; and, for AI matching, receives the profile details described above, without names or contact details. We use Google's AI service only on terms that don't allow Google to train its models on that data.</li>
            <li><strong>An email delivery provider</strong>, once we send emails, which receives your email address and the email's content.</li>
          </ul>
          <h3>Other cases</h3>
          <ul>
            <li><strong>With other members,</strong> as set out in <a href="#visibility">Who can see what</a>.</li>
            <li><strong>For safety and the law:</strong> when we believe in good faith it's needed to comply with the law or a valid legal request, to protect someone from harm, or to report suspected child exploitation to the National Center for Missing &amp; Exploited Children or law enforcement.</li>
            <li><strong>If ChapConnect changes hands:</strong> if it is taken over by another person or organization, your information would move only under this policy's protections, and we'd tell you first so you could delete your account.</li>
          </ul>
          <p>Links to outside sites, such as LinkedIn, open those sites in a new tab, and their own privacy policies apply. “Find on LinkedIn” opens a LinkedIn search for that person's name, college and job; nothing is sent until you click it.</p>
        </>
      ),
    },
    {
      id: 'emails',
      title: 'Emails',
      body: (
        <ul>
          <li><strong>Question emails</strong> go only to alumni who said yes to students reaching out. You get at most one a day and no more than three questions a week.</li>
          <li><strong>The newsletter</strong> goes only to members who asked for it.</li>
          <li><strong>Service emails</strong> about your account, security or changes to these policies may be sent to anyone with an account.</li>
          <li>Every email except essential service emails has a way to unsubscribe, and you can change these choices on your profile at any time.</li>
        </ul>
      ),
    },
    {
      id: 'minors',
      title: 'Students and minors',
      body: (
        <>
          <p>ChapConnect is not for children under {LEGAL.minimumAge}. We ask your age range when you sign up, and we don't let anyone who says they're under {LEGAL.minimumAge} create an account. If we learn that a child under {LEGAL.minimumAge} has given us information, we delete it. If you believe that has happened, email {mail()}.</p>
          <p><strong>Other members can't see student profiles.</strong> A student's name, city, activities and plans aren't in Find, Groups or the directory, and students don't send or receive messages. What other members see is the class year on questions a student asks or answers. Our administrators can open student profiles. The same goes for a new graduate who tells us they're under 18.</p>
          <p>For members aged {LEGAL.minimumAge} to 17, we:</p>
          <ul>
            <li>collect only what the service needs;</li>
            <li>never sell their information or share it for advertising, and never show them targeted ads;</li>
            <li>never collect their precise location (only the city they type in);</li>
            <li>keep their contact details hidden unless they agree to connect with someone who answered their question;</li>
            <li>show only their class year, not their name, on questions they ask or answer, with no way to turn that off;</li>
            <li>require adults on ChapConnect to follow the safety rules in our Terms.</li>
          </ul>
          <h3>Parents and guardians</h3>
          <p>A parent or guardian of a member under 18 can ask us to see the information we hold about their child, correct it, delete it or the account, or change what other members can see. Email {mail()} from your own address. We'll confirm that you are the parent or guardian before acting, and respond within 30 days. You can also report any concern about how an adult has contacted your child, and we'll look into it promptly.</p>
        </>
      ),
    },
    {
      id: 'rights',
      title: 'Your choices and rights',
      body: (
        <>
          <p>Wherever you live, you can:</p>
          <ul>
            <li><strong>See and correct</strong> your information. Most of it you can edit on your profile.</li>
            <li><strong>Get a copy</strong> of your information in a portable format: on the You tab, choose “Download my data”.</li>
            <li><strong>Delete</strong> your account and information: on the You tab, choose “Delete my account”.</li>
            <li><strong>Change what you share</strong> and withdraw any consent you gave, such as to emails or to students reaching out.</li>
            <li><strong>Opt out</strong> of the sale of your data, targeted advertising, and profiling that has legal or similarly significant effects. We don't do any of these.</li>
          </ul>
          <p>You can also make any of these requests by emailing {mail()}. Someone you've authorized can ask for you. We'll confirm who you are, respond within 30 days, and won't charge you or treat you differently for asking. If we turn down your request, you can appeal by replying to our answer; we'll respond to the appeal within 60 days and explain our decision. If you're still unhappy, you can contact your state attorney general. Texas residents can do so at <a href="https://www.texasattorneygeneral.gov/consumer-protection" target="_blank" rel="noreferrer">texasattorneygeneral.gov</a>.</p>
        </>
      ),
    },
    {
      id: 'retention',
      title: 'How long we keep it',
      body: (
        <ul>
          <li>We keep your information while your account is open.</li>
          <li>“Delete my account” removes your account, profile, messages, group posts and the questions you asked from our live systems right away. If you ask by email, we do it within 30 days. Backups expire within 90 days.</li>
          <li>Deleting your account can't take back an email that has already been delivered or a copy someone made.</li>
          <li>Donation records are kept for accounting, with your name and the link to your account removed.</li>
          <li>Answers you gave to shared questions stay up so the people they helped can still read them, with your name, class year, job and picture removed. If you'd rather they were deleted entirely, say so in your request.</li>
          <li>We may keep a small amount of information longer when the law requires it, or to deal with a safety report or a dispute, and only for as long as that takes.</li>
          <li>If you joined without Google, your account is tied to the browser you joined on. If you clear that browser's storage or log out, you can't get back in, but your profile stays until you ask us to delete it: email us and we'll confirm it's yours before deleting it.</li>
        </ul>
      ),
    },
    {
      id: 'security',
      title: 'Security',
      body: (
        <>
          <p>We protect your information with encryption in transit (HTTPS), access controls on our database, administrator access limited to the people who need it, and providers who maintain recognized security programs. No system is perfectly secure, so we can't promise that information will never be accessed without permission.</p>
          <p>If a breach affects your information, we'll tell you and the authorities without unreasonable delay and as the law requires.</p>
        </>
      ),
    },
    {
      id: 'tracking',
      title: 'Do Not Track and privacy signals',
      body: <p>Some browsers send a “Do Not Track” or “Global Privacy Control” signal. We don't track you across other websites or sell or share your information for advertising, so ChapConnect works the same way whether or not your browser sends one. We don't let advertising or analytics companies collect information about you on ChapConnect.</p>,
    },
    {
      id: 'where',
      title: 'Where your information is stored',
      body: <p>ChapConnect is run from the United States, and your information is stored and processed there. If you use ChapConnect from another country, your information comes to the United States, where privacy laws may differ from yours. You have the choices and rights in this policy wherever you live.</p>,
    },
    {
      id: 'changes',
      title: 'Changes to this policy',
      body: <p>If we make a material change, we'll let you know by email or in the app at least 14 days before it takes effect. We'll never apply a change that lets us use information in a materially new way to information we already have without asking you first. The date at the top shows when this policy last changed.</p>,
    },
    {
      id: 'contact',
      title: 'Contact us',
      body: <p>Questions, requests or concerns about privacy go to {mail()}. ChapConnect is run by {operatorName()}.</p>,
    },
  ];
}
