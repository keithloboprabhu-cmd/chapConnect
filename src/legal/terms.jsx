import { Link } from 'react-router-dom';
import { LEGAL, operatorName } from './legalConfig';

// The Terms of Service, as sections for LegalPage. The safety rules for adults
// and students are the heart of it: ChapConnect puts adults in touch with
// high school students, so those rules are written to be enforceable.
const mail = () => <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>;

export function termsSections() {
  return [
    {
      id: 'agreement',
      title: 'Agreeing to these Terms',
      body: (
        <>
          <p>These Terms are an agreement between you and {operatorName()} (“ChapConnect”, “we”, “us”) about your use of ChapConnect. By creating a profile or using ChapConnect, you agree to them and to our <Link to="/privacy">Privacy Policy</Link>. If you don't agree, please don't use ChapConnect.</p>
          <p>If you're under 18, a parent or guardian must agree to these Terms with you and is responsible for your use of ChapConnect.</p>
        </>
      ),
    },
    {
      id: 'eligibility',
      title: 'Who can use ChapConnect',
      body: (
        <ul>
          <li>ChapConnect is for alumni and current students of Westlake High School in Austin, Texas.</li>
          <li>You must be at least {LEGAL.minimumAge}. If you're {LEGAL.minimumAge} to 17, you need your parent or guardian's permission.</li>
          <li>Use your real name and keep your profile accurate. One account per person.</li>
          <li>You can't use ChapConnect if we have removed you before, or if you're barred by law from contacting minors.</li>
          <li>We may ask you to confirm that you went to or attend Westlake, and remove profiles we can't confirm.</li>
        </ul>
      ),
    },
    {
      id: 'account',
      title: 'Your account',
      body: (
        <p>You're responsible for what happens on your account, so keep your sign-in secure and tell us at {mail()} if you think someone else has used it. If you join without Google, your account is tied to the browser you joined on: if you clear its storage or log out, you can't get back in. Delete your account first if you don't want your profile to stay up.</p>
      ),
    },
    {
      id: 'safety',
      title: 'Safety rules for adults and students',
      body: (
        <>
          <p>ChapConnect connects adults with high school students. These rules apply to every member, and breaking them is grounds for immediate removal.</p>
          <h3>If you're 18 or older</h3>
          <ul>
            <li>Keep conversations with students about school, college and careers.</li>
            <li>Don't ask a student for their phone number, home address, social media, photos or any other personal contact details, and don't ask them to move the conversation off ChapConnect.</li>
            <li>Don't ask a student to meet you in person or alone. If a student asks to meet, their parent or guardian must know about it and the meeting must be in a public place.</li>
            <li>Don't offer a student gifts, money, jobs or favors in exchange for anything.</li>
            <li>Never send a student sexual, violent or otherwise inappropriate content.</li>
          </ul>
          <h3>If you're a student</h3>
          <ul>
            <li>Don't share your phone number, home address or other personal details with anyone you meet here.</li>
            <li>Never agree to meet someone without a parent or guardian knowing.</li>
            <li>If anyone makes you uncomfortable, stop replying and tell us and a trusted adult.</li>
          </ul>
          <h3>Reporting</h3>
          <p>Report anything that breaks these rules to {mail()}. We review reports promptly, may remove content or accounts while we look into them, and report suspected child exploitation to the National Center for Missing &amp; Exploited Children and law enforcement, as the law requires.</p>
        </>
      ),
    },
    {
      id: 'rules',
      title: 'Community rules',
      body: (
        <>
          <p>Be the kind of Chap people are glad to hear from. You may not:</p>
          <ul>
            <li>harass, bully, threaten, intimidate or discriminate against anyone;</li>
            <li>post hateful, sexual, violent or illegal content, or anything that exploits or endangers minors;</li>
            <li>pretend to be someone else, or misrepresent your connection to Westlake;</li>
            <li>post anyone else's private information, such as their address, phone number or contact details, without their permission;</li>
            <li>keep contacting someone who hasn't replied or has asked you to stop;</li>
            <li>send spam, chain messages, multi-level marketing pitches or bulk unsolicited messages, or sell products or services to members;</li>
            <li>copy, scrape, export or collect members' information, by hand or by automated means, or use it for marketing, recruiting lists, fundraising or anything other than personal, one-to-one connection;</li>
            <li>try to get around the hidden-email system, access accounts or data that aren't yours, or probe, disrupt or overload ChapConnect;</li>
            <li>use bots, scripts or other automated tools on ChapConnect;</li>
            <li>upload viruses or other harmful code;</li>
            <li>use ChapConnect to break the law or help anyone else do so.</li>
          </ul>
          <p>Sharing a job or internship opening with someone who'd be a good fit is welcome. Mass messaging isn't.</p>
        </>
      ),
    },
    {
      id: 'content',
      title: 'What you post',
      body: (
        <>
          <p>You own what you post. So that we can run ChapConnect, you give us a non-exclusive, royalty-free, worldwide license to store, display, copy and adapt your content (for example, to fit a screen) only to provide ChapConnect, as your sharing choices allow. The license ends when you delete the content or your account, except for answers to shared questions, which stay up without your name as described in our Privacy Policy, and copies in backups until they expire.</p>
          <p>You're responsible for what you post and promise that you have the right to post it. We don't review everything before it appears, but we may remove anything that breaks these Terms or that we believe puts someone at risk.</p>
          <p>If you send us ideas or feedback, we can use them without owing you anything.</p>
        </>
      ),
    },
    {
      id: 'advice',
      title: 'Advice from other Chaps',
      body: (
        <p>Answers, messages and posts from members are their personal views and experience. They aren't professional legal, financial, medical, admissions or career advice, and we don't check members' credentials or claims. Use your own judgment before acting on anything you read here.</p>
      ),
    },
    {
      id: 'ip',
      title: 'Names and trademarks',
      body: (
        <>
          <p>ChapConnect's design, software and original content belong to us or our licensors. You may not copy or reuse them except as these Terms allow.</p>
          <p>The names and marks of Westlake High School, the Chaps, Eanes ISD and any college or company shown on ChapConnect belong to their owners and are used only to describe members' schools and work. College logos are shown to help identify colleges and don't mean the college endorses ChapConnect.{!LEGAL.affiliated && ' ChapConnect is independent and is not run or endorsed by Eanes ISD, Westlake High School or the Eanes Education Foundation.'}</p>
        </>
      ),
    },
    {
      id: 'copyright',
      title: 'Copyright complaints',
      body: (
        <p>If you believe something on ChapConnect infringes your copyright, email {mail()} with: your contact details; the work you believe is infringed; where it appears on ChapConnect; a statement that you believe in good faith the use isn't authorized; a statement, under penalty of perjury, that your notice is accurate and that you are the owner or authorized to act for the owner; and your physical or electronic signature. We'll remove infringing material and close the accounts of repeat infringers.</p>
      ),
    },
    {
      id: 'others',
      title: 'Other sites and services',
      body: <p>ChapConnect links to sites and uses services we don't control, such as LinkedIn and Google sign-in. Their own terms and privacy policies apply, and we aren't responsible for them.</p>,
    },
    {
      id: 'ending',
      title: 'Ending your use',
      body: (
        <>
          <p>You can stop using ChapConnect and delete your account at any time, on the You tab or by emailing {mail()}.</p>
          <p>We may suspend or remove your account, or remove content, if you break these Terms, if we're required to by law, or if we reasonably believe it's needed to protect members, especially students. Where it's safe and lawful, we'll tell you why. We may also change or stop offering ChapConnect, and will give reasonable notice before shutting it down so you can save what you need.</p>
          <p>The sections on what you post, disclaimers, limits on liability, indemnity and disputes continue after your use ends.</p>
        </>
      ),
    },
    {
      id: 'disclaimers',
      title: 'Disclaimers',
      body: (
        <p>ChapConnect is a free service provided “as is” and “as available”. To the fullest extent the law allows, we make no warranties of any kind, express or implied, including warranties of merchantability, fitness for a particular purpose, non-infringement, accuracy or uninterrupted service. We aren't responsible for what members say or do, on or off ChapConnect, though we will act on reports as described above.</p>
      ),
    },
    {
      id: 'liability',
      title: 'Limits on our liability',
      body: (
        <>
          <p>To the fullest extent the law allows, ChapConnect and the people who run it won't be liable for any indirect, incidental, special, consequential or punitive damages, or for lost data, profits or opportunities, arising from your use of ChapConnect or your dealings with other members, even if we were told they were possible. Our total liability for any claim relating to ChapConnect is limited to US $100.</p>
          <p>Nothing in these Terms limits liability for gross negligence, fraud or willful misconduct, or any right you have that the law doesn't allow to be limited or waived, including under the Texas Deceptive Trade Practices Act.</p>
        </>
      ),
    },
    {
      id: 'indemnity',
      title: 'Indemnity',
      body: <p>If you're 18 or older and someone brings a claim against us because of content you posted, your breach of these Terms or your violation of someone else's rights, you agree to cover our reasonable costs of that claim, including legal fees, to the extent the law allows.</p>,
    },
    {
      id: 'disputes',
      title: 'Disputes',
      body: (
        <>
          <p>If you have a problem with ChapConnect, email {mail()} first. Most things can be sorted out that way, and we'll try in good faith for at least 30 days before either of us goes to court.</p>
          <p>These Terms are governed by the laws of the State of Texas and applicable U.S. federal law, without regard to conflict-of-law rules. Any dispute that isn't resolved informally will be decided only in the state or federal courts located in {LEGAL.venue}, and you and we agree to those courts' jurisdiction. Either of us may instead bring an individual claim in small claims court where it qualifies.</p>
        </>
      ),
    },
    {
      id: 'changes',
      title: 'Changes to these Terms',
      body: <p>If we make a material change, we'll tell you by email or in the app at least 14 days before it takes effect. If you keep using ChapConnect after that, the new Terms apply. If you don't agree with them, you can delete your account.</p>,
    },
    {
      id: 'general',
      title: 'General',
      body: (
        <p>These Terms and our Privacy Policy are the whole agreement between you and us about ChapConnect. If any part is found unenforceable, the rest still applies, and that part will be enforced as far as the law allows. If we don't enforce a part right away, we haven't given up the right to do so later. You can't transfer your rights under these Terms. We can transfer ours only along with ChapConnect itself, under the same protections. Questions go to {mail()}.</p>
      ),
    },
  ];
}
