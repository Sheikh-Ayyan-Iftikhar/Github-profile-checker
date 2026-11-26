import type { ScanResult } from "@/lib/types";
import { Badge } from "@/components/ui/badge";

export function ReadmePanel({ scan }: { scan: ScanResult }) {
  const { status, analysis } = scan.profileReadme;
  const login = scan.profile.login;

  if (status === "missing") {
    return (
      <div className="rounded-[14px] border border-line bg-surface p-5 text-sm">
        <p className="font-medium">No profile README found.</p>
        <p className="mt-1 max-w-xl text-muted">
          Create a public repository named <span className="font-mono text-ink">{login}</span> and add a README.md. GitHub shows it at the top of your profile. Start with who you are, what you build, two or three projects and how to reach you.
        </p>
      </div>
    );
  }
  if (status === "error" || !analysis) {
    return (
      <div className="rounded-[14px] border border-line bg-surface p-5 text-sm">
        <p className="font-medium">The profile README couldn&apos;t be fetched.</p>
        <p className="mt-1 text-muted">It wasn&apos;t analyzed and doesn&apos;t count against your score. Try again in a few minutes.</p>
      </div>
    );
  }

  return (
    <div className="rounded-[14px] border border-line bg-surface p-5">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <p className="text-3xl font-semibold tabular-nums">{analysis.score}<span className="text-base font-normal text-muted"> / 100</span></p>
        <p className="text-sm text-muted">README quality · {analysis.length.toLocaleString()} characters of text · {analysis.headings} headings</p>
      </div>
      <ul className="mt-5 grid gap-x-10 md:grid-cols-2">
        {analysis.checks.map((c) => {
          const tone = c.ratio === null ? "neutral" : c.ratio >= 0.99 ? "good" : c.ratio >= 0.5 ? "warn" : "bad";
          const label = c.ratio === null ? "Not checked" : c.ratio >= 0.99 ? "Passed" : c.ratio >= 0.5 ? "Warning" : "Fix";
          return (
            <li key={c.id} className="flex items-start justify-between gap-4 border-t border-line py-3 text-sm">
              <div>
                <p className="font-medium">{c.label}</p>
                <p className="text-muted">{c.detail}</p>
                {c.ratio !== null && c.ratio < 0.99 && c.tip && <p className="mt-1">{c.tip}</p>}
              </div>
              <Badge tone={tone}>{label}</Badge>
            </li>
          );
        })}
      </ul>
      {(analysis.brokenLinks.length > 0 || analysis.brokenImages.length > 0) && (
        <div className="mt-4 border-t border-line pt-4 text-sm">
          {analysis.brokenLinks.length > 0 && (
            <>
              <p className="font-medium text-bad">Broken links</p>
              <ul className="mt-1 list-inside list-disc break-all text-muted">{analysis.brokenLinks.map((l) => <li key={l}>{l}</li>)}</ul>
            </>
          )}
          {analysis.brokenImages.length > 0 && (
            <>
              <p className="mt-3 font-medium text-bad">Broken images</p>
              <ul className="mt-1 list-inside list-disc break-all text-muted">{analysis.brokenImages.map((l) => <li key={l}>{l}</li>)}</ul>
            </>
          )}
        </div>
      )}
      <p className="mt-4 text-xs text-muted">Up to 10 external links and 10 images are checked. Sites that block automated requests are treated as working.</p>
    </div>
  );
}
