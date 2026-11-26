import Link from "next/link";
import { ScanForm } from "@/components/landing/scan-form";
import { CATEGORY_META } from "@/lib/scoring/score";

const features = [
  ["Profile health score", "A score out of 100 built from checks you can see and fix."],
  ["README analyzer", "Checks your profile README for an intro, skills, projects, contact links and broken links or images."],
  ["Repository quality scanner", "Flags repositories missing a description, topics, README or license."],
  ["Improvement checklist", "A prioritized to-do list you can tick off. Progress is saved in your browser."],
  ["Repository insights", "Sort by stars, last update, health or name to find what needs work first."],
  ["Shareable reports", "Copy a summary, export JSON, or download the full report as a file."],
];

const steps = [
  ["Enter your username", "Type a GitHub username or paste a profile URL."],
  ["We read your public data", "Profile, repositories and READMEs, straight from the GitHub API."],
  ["We run the checks", "Each check adds to one of five scored categories."],
  ["You get a report", "Score, findings, repository table and a README review."],
  ["Work through the plan", "Fix the highest-impact items first and rescan."],
];

export default function Home() {
  return (
    <>
      <section className="mx-auto w-full max-w-6xl px-5 pb-16 pt-16 sm:px-8 sm:pt-24">
        <h1 className="max-w-3xl text-[clamp(2.5rem,7vw,4.75rem)] font-semibold leading-[1.02] tracking-tight">
          Make your GitHub profile stand out.
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
          Scan your GitHub profile, discover what&apos;s missing, and get a practical roadmap to build a stronger developer presence.
        </p>
        <div className="mt-10 max-w-3xl">
          <ScanForm />
          <p className="mt-2 max-w-xl text-sm text-muted">
            Want to see how two profiles compare? <Link href="/compare" className="text-ink underline underline-offset-4 hover:text-accent">Compare profiles</Link>. Only public data is read. No sign-in, and nothing is saved on a server. The score reflects how your profile is presented, not how well you code.
          </p>
        </div>
      </section>

      <section aria-labelledby="features" className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8">
        <h2 id="features" className="text-2xl font-semibold tracking-tight">What you get</h2>
        <dl className="mt-8 grid border-t border-line md:grid-cols-2 md:gap-x-12">
          {features.map(([title, text]) => (
            <div key={title} className="border-b border-line py-5">
              <dt className="font-medium">{title}</dt>
              <dd className="mt-1 max-w-md text-sm leading-relaxed text-muted">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="how" className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8">
        <h2 id="how" className="text-2xl font-semibold tracking-tight">How it works</h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-5 md:gap-5">
          {steps.map(([title, text], i) => (
            <li key={title} className="border-t border-line pt-4">
              <span className="text-sm text-accent">Step {i + 1}</span>
              <p className="mt-2 font-medium">{title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="score" className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8">
        <h2 id="score" className="text-2xl font-semibold tracking-tight">How the score works</h2>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
          Five categories add up to 100 points. Anything GitHub doesn&apos;t let us read, such as private repositories, is left out rather than counted against you.
        </p>
        <table className="mt-6 w-full max-w-3xl text-left text-sm">
          <caption className="sr-only">Score categories and their points</caption>
          <tbody>
            {Object.values(CATEGORY_META).map((c) => (
              <tr key={c.label} className="border-t border-line align-top">
                <th scope="row" className="py-3 pr-4 font-medium">{c.label}</th>
                <td className="py-3 pr-4 text-muted">{c.description}</td>
                <td className="py-3 text-right tabular-nums">{c.max} pts</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
