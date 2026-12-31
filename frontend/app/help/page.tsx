import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Help & Tutorials — AKAM Digital",
  description: "Step-by-step guides with screenshots for AKAM Digital readers and authors.",
  alternates: { canonical: "https://akamdigital.in/help" },
};

// Every image has a computer version and a phone version named "m-…"
type Step = { title: string; text: string; image: string; phoneText?: string };
type Guide = { id: string; title: string; steps: Step[] };

const readers: Guide[] = [
  {
    id: "sign-in",
    title: "Create an account or sign in",
    steps: [
      { title: "Choose Sign in", text: "Select Sign in at the top of the page (the sign-in window may also open by itself). There is no password to remember.", image: "r1-signin-button", phoneText: "Open the menu at the top right and tap Sign in (the sign-in window may also open by itself). There is no password to remember." },
      { title: "Enter your email", text: "Type your email address and select Continue.", image: "r2-email" },
      { title: "New here? Add your details", text: "Add your name and phone number, accept the Privacy Policy and Terms, then select Continue & Send Code.", image: "r3-details" },
      { title: "Enter the code", text: "We email you a 6-digit code. Enter it and select Verify & Sign In. The code works for 5 minutes. If it does not arrive, check your spam folder or send it again after 30 seconds.", image: "r4-code" },
    ],
  },
  {
    id: "read",
    title: "Read, save and comment",
    steps: [
      { title: "Pick a work", text: "Browse the works page, filter by format or search by title or author, then select a card to open it.", image: "r5-works" },
      { title: "Like or save it", text: "At the end of a work, select the heart to like it or Save to keep it for later.", image: "r6-save", phoneText: "At the end of a work, tap the heart to like it or the bookmark icon to save it for later." },
      { title: "Join the discussion", text: "Write in the Discussion box and select Post Comment.", image: "r7-comment" },
    ],
  },
  {
    id: "magazine",
    title: "Read the e-magazine",
    steps: [
      { title: "Open E-Magazine", text: "Choose E-Magazine in the menu, then Read Latest Edition. Older issues are under Previous Editions. If you are asked to subscribe, choose a pass to continue.", image: "r8-emag", phoneText: "Open the menu and choose E-Magazine, then tap Read Latest Edition. Older issues are under Previous Editions. If you are asked to subscribe, choose a pass to continue." },
    ],
  },
  {
    id: "student",
    title: "Apply for a free student pass",
    steps: [
      { title: "Send your student ID", text: "Student passes are offered while paid subscriptions are on. If you see the free student pass option on the Plans page or the subscription window, choose it. Enter your name, college and email, add a clear photo of your student ID card and submit. An editor checks each application. Your ID card is visible only to editors.", image: "r9-student" },
    ],
  },
  {
    id: "communities",
    title: "Join a community",
    steps: [
      { title: "Join and post", text: "Open a community and select Join. You can then use New Post to start a conversation.", image: "r10-join" },
    ],
  },
];

const authors: Guide[] = [
  {
    id: "submit",
    title: "Submit your work",
    steps: [
      { title: "Start a submission", text: "Sign in, open your profile from the round icon at the top and select Submit New Work. You become an author when you submit your first work.", image: "a1-profile", phoneText: "Sign in, open the menu, tap your name to open your profile and tap Submit New Work. You become an author when you submit your first work." },
      { title: "Choose what you are sharing", text: "Pick Article, Visual Arts or Video. Videos are shared as YouTube links and must be under 30 minutes.", image: "a2-type" },
      { title: "Add the details", text: "Choose a category, type a title and upload a cover image. A portrait image (3:4) in JPG, PNG or WebP, up to 10 MB, works best.", image: "a3-cover" },
      { title: "Write and submit", text: "Write your piece and use Reader Preview to check it. Select Save Draft to finish later, or Submit for Review to send it to the editors.", image: "a4-submit" },
    ],
  },
  {
    id: "status",
    title: "Follow your submission",
    steps: [
      { title: "Check the status", text: "Your profile lists every work. In Review means the editors are reading it. Published means readers can see it.", image: "a5-status" },
      { title: "If changes are needed", text: "A work marked Rejected can be changed and sent again. Check the bell icon for messages from the editors, then select Edit Draft.", image: "a6-revise", phoneText: "A work marked Rejected can be changed and sent again. Check the bell icon at the top for messages from the editors, then tap Edit Draft." },
      { title: "Keep your profile up to date", text: "Select Edit Profile to change your name or short bio. Use the button on your picture to upload a new photo.", image: "a7-edit" },
    ],
  },
];

function GuideSection({ heading, guides }: { heading: string; guides: Guide[] }) {
  return (
    <section className="space-y-12">
      <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">{heading}</h2>
      {guides.map((guide) => (
        <article key={guide.id} id={guide.id} className="scroll-mt-28 space-y-8">
          <h3 className="text-2xl font-semibold border-b border-gray-200 pb-3">{guide.title}</h3>
          <ol className="space-y-10">
            {guide.steps.map((step, index) => (
              <li key={step.image} className="space-y-3">
                <div className="flex gap-3">
                  <span className="shrink-0 w-8 h-8 rounded-full bg-[#22B573] text-white text-sm font-semibold flex items-center justify-center">
                    {index + 1}
                  </span>
                  <div>
                    <h4 className="text-lg font-medium">{step.title}</h4>
                    {step.phoneText ? (
                      <>
                        <p className="text-gray-600 leading-relaxed sm:hidden">{step.phoneText}</p>
                        <p className="text-gray-600 leading-relaxed hidden sm:block">{step.text}</p>
                      </>
                    ) : (
                      <p className="text-gray-600 leading-relaxed">{step.text}</p>
                    )}
                  </div>
                </div>
                {/* Lazy images that are hidden are not downloaded, so each screen size loads only its own */}
                <a href={`/help/m-${step.image}.jpg`} target="_blank" rel="noopener noreferrer" className="block sm:hidden">
                  <Image
                    src={`/help/m-${step.image}.jpg`}
                    alt={`Phone screenshot: ${step.title}`}
                    width={780}
                    height={1560}
                    sizes="320px"
                    className="w-full max-w-[320px] h-auto mx-auto rounded-2xl border border-gray-200 shadow-sm"
                  />
                </a>
                <a href={`/help/${step.image}.jpg`} target="_blank" rel="noopener noreferrer" className="hidden sm:block">
                  <Image
                    src={`/help/${step.image}.jpg`}
                    alt={`Screenshot: ${step.title}`}
                    width={1200}
                    height={760}
                    sizes="(max-width: 896px) 100vw, 864px"
                    className="w-full h-auto rounded-2xl border border-gray-200 shadow-sm"
                  />
                </a>
              </li>
            ))}
          </ol>
        </article>
      ))}
    </section>
  );
}

export default function HelpPage() {
  return (
    <div className="min-h-screen bg-white font-poppins text-gray-900">
      <section className="bg-[#DBF4FF] px-4 py-16 sm:py-20 text-center">
        <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight mb-4">Help & Tutorials</h1>
        <p className="max-w-2xl mx-auto text-gray-700 leading-relaxed">
          Simple steps for readers and authors, with screenshots for your screen size. The pictures show sample
          content. Select a screenshot to enlarge it.
        </p>
      </section>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-16">
        <nav aria-label="Guides" className="grid sm:grid-cols-2 gap-6">
          {[
            { heading: "For readers", guides: readers },
            { heading: "For authors", guides: authors },
          ].map(({ heading, guides }) => (
            <div key={heading} className="rounded-2xl border border-gray-200 bg-[#F9FAFB] p-5">
              <p className="font-semibold mb-2">{heading}</p>
              <ul className="space-y-1">
                {guides.map((guide) => (
                  <li key={guide.id}>
                    <a href={`#${guide.id}`} className="text-gray-600 hover:text-[#22B573] hover:underline">
                      {guide.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <GuideSection heading="For readers" guides={readers} />
        <GuideSection heading="For authors" guides={authors} />

        <p className="text-center text-gray-600">
          Still stuck?{" "}
          <Link href="/contact" className="text-[#22B573] font-medium hover:underline">
            Contact us
          </Link>
        </p>
      </main>
    </div>
  );
}
