import { ExternalLink, MapPin, Link as LinkIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ScanResult } from "@/lib/types";
import { CategoryChart } from "./category-chart";
import { ChecklistPanel } from "./checklist-panel";
import { Findings } from "./findings";
import { ReadmePanel } from "./readme-panel";
import { RepoTable } from "./repo-table";
import { ScoreRing } from "./score-ring";
import { ShareActions } from "./share-actions";

const NAV = [
  ["overview", "Overview"], ["score", "Score"], ["findings", "Findings"],
  ["readme", "README"], ["repositories", "Repositories"], ["plan", "Plan"], ["share", "Share"],
];

function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="border-t border-line py-10">
      <h2 id={`${id}-h`} className="text-xl font-semibold tracking-tight">{title}</h2>
      {intro && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{intro}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

export function ReportView({ scan }: { scan: ScanResult }) {
  const { profile, score, totals } = scan;
  const allChecks = score.categories.flatMap((c) => c.checks);
  const rows = score.categories.filter((c) => c.available).map((c) => ({ label: c.label, earned: c.earned, remaining: Math.max(0, Math.round((c.max - c.earned) * 10) / 10), max: c.max }));

  return (
    <>
      <nav aria-label="Report sections" className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur">
        <ul className="mx-auto flex w-full max-w-6xl gap-1 overflow-x-auto px-5 py-2 text-sm sm:px-8">
          {NAV.map(([id, label]) => (
            <li key={id}><a href={`#${id}`} className="block whitespace-nowrap rounded-md px-3 py-1.5 text-muted hover:bg-surface-2 hover:text-ink">{label}</a></li>
          ))}
        </ul>
      </nav>

      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <section id="overview" aria-label="Profile overview" className="flex flex-col gap-8 py-10 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={profile.avatarUrl} alt={`${profile.login}'s avatar`} width={88} height={88} className="size-[88px] rounded-full border border-line" />
            <div className="min-w-0">
              <h1 className="text-3xl font-semibold tracking-tight">{profile.name ?? profile.login}</h1>
              <a href={profile.htmlUrl} target="_blank" rel="noreferrer" className="mt-0.5 inline-flex items-center gap-1 font-mono text-sm text-muted hover:text-accent">@{profile.login}<ExternalLink className="size-3" aria-hidden="true" /><span className="sr-only">(opens GitHub)</span></a>
              {profile.bio && <p className="mt-3 max-w-md text-sm leading-relaxed">{profile.bio}</p>}
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                {profile.location && <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" aria-hidden="true" />{profile.location}</span>}
                {profile.blog && <span className="inline-flex items-center gap-1 break-all"><LinkIcon className="size-3.5" aria-hidden="true" />{profile.blog}</span>}
              </div>
              <dl className="mt-4 flex gap-6 text-sm">
                {[["Repositories", profile.publicRepos], ["Followers", profile.followers], ["Following", profile.following]].map(([k, v]) => (
                  <div key={k as string}><dd className="font-semibold tabular-nums">{v}</dd><dt className="text-muted">{k}</dt></div>
                ))}
              </dl>
            </div>
          </div>
          <div className="flex items-center gap-5">
            <ScoreRing score={score.overall} />
            <div>
              <p className="text-lg font-semibold">{score.verdict}</p>
              <p className="mt-1 max-w-48 text-sm text-muted">Scanned {new Date(scan.scannedAt).toLocaleString("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })} UTC</p>
            </div>
          </div>
        </section>

        {totals.truncated && <p className="mb-6 rounded-[10px] border border-warn/30 px-4 py-3 text-sm text-warn">This profile has {totals.publicRepos} public repositories. Only the {totals.fetched} most recently pushed were scanned.</p>}

        <Section id="score" title="Health score" intro={`Based on ${score.basis} of 100 possible points. Data GitHub doesn't expose, like private repositories, is left out instead of counted against you. This measures how your profile is presented, not how well you code.`}>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <CategoryChart rows={rows} />
            <div className="divide-y divide-line border-y border-line">
              {score.categories.map((c) => (
                <details key={c.id} className="group py-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm">
                    <span><span className="font-medium">{c.label}</span><span className="mt-0.5 block text-muted">{c.description}</span></span>
                    <span className="shrink-0 tabular-nums">{c.available ? `${c.earned} / ${c.max}` : "Not enough data"}</span>
                  </summary>
                  <ul className="mt-3 space-y-2 text-sm">
                    {c.checks.map((k) => (
                      <li key={k.id} className="flex justify-between gap-4 text-muted">
                        <span>{k.label}: {k.detail}</span>
                        <span className="shrink-0 tabular-nums">{k.ratio === null ? "n/a" : `${Math.round(k.weight * k.ratio * 10) / 10} / ${k.weight}`}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </div>
          </div>
          <p className="mt-4 text-xs text-muted">Activity uses push dates, which can&apos;t tell a meaningful update from a small edit. READMEs were read for up to 24 recently pushed repositories ({totals.readmesChecked} checked).</p>
        </Section>

        <Section id="findings" title="Findings" intro="Every scored check, grouped by result.">
          <Findings checks={allChecks} />
        </Section>

        <Section id="readme" title="Profile README" intro="The README GitHub shows at the top of your profile.">
          <ReadmePanel scan={scan} />
        </Section>

        <Section id="repositories" title="Repository audit" intro={`${totals.originals} original repositor${totals.originals === 1 ? "y" : "ies"} audited${totals.forks ? `. ${totals.forks} fork${totals.forks === 1 ? "" : "s"} left out.` : "."}`}>
          <RepoTable repos={scan.repos} />
        </Section>

        <Section id="plan" title="Improvement plan" intro="Ordered by how many points each fix is worth.">
          <ChecklistPanel scan={scan} />
        </Section>

        <Section id="share" title="Share this report">
          <ShareActions scan={scan} />
          {scan.rateLimit && <p className="mt-6"><Badge>{scan.rateLimit.remaining} of {scan.rateLimit.limit} GitHub API requests left this hour</Badge></p>}
        </Section>
      </div>
    </>
  );
}
