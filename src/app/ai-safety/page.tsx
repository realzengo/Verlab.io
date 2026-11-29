import type { Metadata } from "next";
import Link from "next/link";
import { Ban, Flag, ShieldCheck } from "lucide-react";
import { LegalPageLayout, type LegalSection } from "@/components/legal/LegalPageLayout";
import { LEGAL_LAST_UPDATED } from "@/components/legal/legalDocs";
import { LEGAL_LINK, LEGAL_LIST } from "@/components/legal/prose";
import { CLONE_CONSENT_TEXT } from "@/lib/config/voices";
import { CLIP_RIGHTS_STATEMENT } from "@/lib/clips";
import { CONTACT_EMAIL, CONTACT_MAILTO, OPERATOR_COUNTRY, OPERATOR_NAME } from "@/lib/constants";

// Every safety measure named in "Our safety systems" exists in the code
// today: paid-only access (requirePaidPlan), Turnstile on email sign-up/sign-in,
// the voice-clone consent and clipping rights checkboxes (both enforced
// server-side), provider safety filters surfaced by generation-error.ts, rate
// limits on the generation routes, and the admin job queue linking each job
// to its account. Don't add a measure here until it ships.

export const metadata: Metadata = {
  title: "AI Safety Policy | Verlab",
  description:
    "How Verlab keeps its AI tools safe: content you can't create, the rules for real people, deepfakes and voice cloning, our safety measures, enforcement, and how to report misuse.",
};

const Email = () => (
  <a href={CONTACT_MAILTO} className={LEGAL_LINK}>
    {CONTACT_EMAIL}
  </a>
);

const TermsLink = ({ hash = "", children = "Terms of Service" }: { hash?: string; children?: string }) => (
  <Link href={`/legal/terms${hash}`} className={LEGAL_LINK}>
    {children}
  </Link>
);

const PrivacyLink = () => (
  <Link href="/legal/privacy" className={LEGAL_LINK}>
    Privacy Policy
  </Link>
);

const Term = ({ children }: { children: string }) => <strong className="text-heading">{children}</strong>;

const SECTIONS: LegalSection[] = [
  {
    id: "purpose",
    title: "Purpose",
    body: (
      <>
        <p>
          Verlab&apos;s AI tools make it quick to produce realistic images, videos and voices. Used carelessly, the
          same tools can hurt people. This policy exists to keep Verlab safe, lawful and respectful, and it sets out
          what we expect from everyone who uses it.
        </p>
        <p>
          It covers everything you create or submit with Verlab: scripts, images, videos, voiceovers, cloned voices,
          clips, transcripts and analysis, whether you use the app or the Verlab MCP connector.
        </p>
        <p>
          Breaking this policy can lead to your content being removed, features being limited, or your account being
          suspended or permanently closed (see <a href="#enforcement" className={LEGAL_LINK}>Enforcement</a>). This
          policy is part of our <TermsLink />.
        </p>
      </>
    ),
  },
  {
    id: "responsible-use",
    title: "Responsible use",
    body: (
      <>
        <p>You are responsible for:</p>
        <ul className={LEGAL_LIST}>
          <li>the prompts and instructions you give our tools;</li>
          <li>the videos, links, images, audio and text you upload or link to; and</li>
          <li>what you do with the results, including where and how you publish them.</li>
        </ul>
        <p>
          Use what you make lawfully, and never to harm or deceive anyone. AI output can resemble existing work,
          brands or real people, so before you publish something, check that it doesn&apos;t infringe anyone
          else&apos;s rights, such as their copyright, their trademarks, or their right to decide how their face and
          voice are used.
        </p>
      </>
    ),
  },
  {
    id: "prohibited-content",
    title: "Prohibited content",
    body: (
      <>
        <p>You may not use Verlab to create, upload or share:</p>
        <ul className={LEGAL_LIST}>
          <li>
            <Term>Sexual content.</Term> Nothing sexual or sexually explicit, and no intimate images of anyone made or
            shared without their consent.
          </li>
          <li>
            <Term>Anything involving the sexual abuse or exploitation of minors.</Term> We have zero tolerance for
            this: any sexual content involving a minor leads to immediate account closure and is reported to the
            authorities.
          </li>
          <li>
            <Term>Harassment and hate.</Term> Bullying, threats or intimidation, or hateful content that targets
            people or groups.
          </li>
          <li>
            <Term>Illegal activity and fraud.</Term> Content that promotes crime, fraud or scams, or impersonates
            someone to deceive people.
          </li>
          <li>
            <Term>Fake real-world events.</Term> Misleading content about real events, elections or public health
            that is presented as real.
          </li>
          <li>
            <Term>Violence and extremism.</Term> Content that encourages violence, extremist or terrorist
            propaganda, or graphic violence.
          </li>
          <li>
            <Term>Infringing content.</Term> Anything that infringes a copyright or trademark, or uses someone
            else&apos;s work without their permission.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "real-people",
    title: "Synthetic media, deepfakes and real people",
    body: (
      <>
        <p>
          Some Verlab tools can generate realistic faces and voices, or make the person in a photo perform the moves
          from a video. Whatever tool you use:
        </p>
        <ul className={LEGAL_LIST}>
          <li>No face swaps or deepfakes of real people.</li>
          <li>
            Don&apos;t show a real person saying or doing something they never said or did, in a way that could
            mislead anyone.
          </li>
          <li>Don&apos;t impersonate a real person to defraud or harass anyone, or to damage that person&apos;s reputation.</li>
          <li>
            If something you make looks or sounds like a real, identifiable person other than you, you must have that
            person&apos;s explicit consent. That includes putting a photo of someone into a video with the Character
            tool.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "voice-cloning",
    title: "Voice cloning",
    body: (
      <>
        <ul className={LEGAL_LIST}>
          <li>
            You may only clone your own voice, or a voice whose speaker has given you explicit written permission to
            clone it.
          </li>
          <li>
            Before a voice is cloned, you must tick a box that says &quot;{CLONE_CONSENT_TEXT}&quot; Verlab
            won&apos;t create the voice without it, and we store your confirmation, with the date and time you gave
            it, alongside the cloned voice.
          </li>
          <li>
            Don&apos;t clone the voice of a public figure, a celebrity, or anyone else who hasn&apos;t given you that
            permission. Never use a cloned voice to impersonate, scam or mislead anyone.
          </li>
          <li>
            You can delete a cloned voice at any time. In the AI Voiceover tool, click{" "}
            <Term>Change</Term> next to the selected voice to open the voice library, open the{" "}
            <Term>Cloned</Term> tab, click the bin icon next to the voice, then confirm with <Term>Delete</Term>.
            The voice can then no longer be used through Verlab. Our <PrivacyLink /> explains what happens to voice
            data.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "your-content",
    title: "Content you submit",
    body: (
      <ul className={LEGAL_LIST}>
        <li>
          Only upload or link videos, audio, images and other content that you own or have the rights to use. For AI
          clipping, you confirm this for each video by ticking &quot;{CLIP_RIGHTS_STATEMENT}&quot;
        </li>
        <li>
          Verlab processes what you submit only to produce the results you ask for (for example clips, captions and
          transcripts) and to run and protect the Service, as our <PrivacyLink /> describes.
        </li>
      </ul>
    ),
  },
  {
    id: "safety-systems",
    title: "Our safety systems",
    body: (
      <>
        <p>These are the safeguards in place today:</p>
        <ul className={LEGAL_LIST}>
          <li>
            <Term>Paid accounts only.</Term> Every tool needs a signed-in account with an active paid plan, so nothing
            can be generated anonymously.
          </li>
          <li>
            <Term>Bot protection.</Term> Signing up or signing in with an email and password includes a bot check
            that helps stop automated and fake accounts.
          </li>
          <li>
            <Term>Consent and rights checks.</Term> Voice cloning and AI clipping won&apos;t start until you confirm
            you have the right to use the voice or the video.
          </li>
          <li>
            <Term>Model content filters.</Term> Many of the AI models behind our image and video tools have their
            own safety filters, which block some requests before anything is made. When that happens, the tool tells
            you.
          </li>
          <li>
            <Term>Usage limits.</Term> Our generation tools are rate limited, which makes large-scale automated misuse
            harder.
          </li>
          <li>
            <Term>Account review.</Term> Every job is linked to the account that ran it, so we can review an
            account&apos;s activity when we look into a report or unusual use.
          </li>
          <li>
            <Term>Human review of reports.</Term> A person reads every report we receive and decides what to do.
          </li>
        </ul>
        <p>
          No system catches everything, and some misuse will get past these safeguards. That&apos;s why reports
          matter. We keep improving our protections as the tools and the risks change.
        </p>
      </>
    ),
  },
  {
    id: "enforcement",
    title: "Enforcement",
    body: (
      <>
        <p>Depending on how serious a violation is, and whether it has happened before, we may:</p>
        <ul className={LEGAL_LIST}>
          <li>give you a warning;</li>
          <li>remove the content;</li>
          <li>limit your access to some features;</li>
          <li>suspend your account; or</li>
          <li>close your account permanently.</li>
        </ul>
        <p>
          Serious violations, above all anything involving minors, lead to immediate account closure without a
          warning, and we may report them to the authorities.
        </p>
        <p>If we close an account because of a serious violation, the credits left in it are not refunded.</p>
      </>
    ),
  },
  {
    id: "reporting",
    title: "Reporting misuse",
    body: (
      <>
        <p>
          Anyone can report misuse to <Email />, whether or not they use Verlab. That includes:
        </p>
        <ul className={LEGAL_LIST}>
          <li>harmful content made with Verlab;</li>
          <li>impersonation, or use of your likeness or voice without your consent;</li>
          <li>illegal activity; and</li>
          <li>copyright infringement.</li>
        </ul>
        <p>
          Please include links or screenshots and a short description of the problem, so we can find the content and
          act on it quickly. We review every report and reply within a few days. For copyright complaints, our{" "}
          <TermsLink hash="#copyright" /> also list what a complete notice should include.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p>
        AI tools, and the risks and standards around them, change quickly, so we may update this policy. The
        &quot;Last updated&quot; date at the top of this page shows when the current version was published.
      </p>
    ),
  },
];

const HIGHLIGHTS = [
  { icon: ShieldCheck, text: "Use Verlab lawfully, with content you have the rights to" },
  { icon: Ban, text: "No sexual content, deepfakes of real people, or voices cloned without permission" },
  { icon: Flag, text: `Anyone can report misuse to ${CONTACT_EMAIL}` },
];

export default function AiSafetyPolicyPage() {
  return (
    <LegalPageLayout
      activeHref="/ai-safety"
      title="AI Safety Policy"
      description="How we keep Verlab's AI tools safe, and what we expect from you"
      intro={`This policy applies to Verlab (verlab.io), operated by ${OPERATOR_NAME}, an individual based in ${OPERATOR_COUNTRY}.`}
      effectiveDate={LEGAL_LAST_UPDATED}
      updatedDate={LEGAL_LAST_UPDATED}
      highlights={HIGHLIGHTS}
      sections={SECTIONS}
    />
  );
}
