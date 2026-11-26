import { cacheLife } from "next/cache";
import { fetchRawScan, mapError, ScanError } from "./github/client";
import { checkUrls } from "./github/urls";
import { extractLinks } from "./scoring/markdown";
import { buildChecklist } from "./scoring/checklist";
import { analyzeProfileReadme, analyzeRepoReadme, type LinkCheckResults } from "./scoring/readme";
import { auditRepo } from "./scoring/repos";
import { computeChecks, computeScore } from "./scoring/score";
import type { ScanOutcome, ScanResult } from "./types";

async function runScan(input: string): Promise<ScanResult> {
  const raw = await fetchRawScan(input);
  const { profile } = raw;

  let linkResults: LinkCheckResults | null = null;
  let profileAnalysis: ScanResult["profileReadme"]["analysis"] = null;
  if (raw.profileReadme.status === "found") {
    const { links, images } = extractLinks(raw.profileReadme.text);
    const [l, i] = await Promise.all([
      checkUrls(links.filter((u) => !/^https?:\/\/(www\.)?github\.com\//i.test(u))),
      checkUrls(images),
    ]);
    linkResults = { checkedLinks: l.checked, brokenLinks: l.broken, checkedImages: i.checked, brokenImages: i.broken };
    profileAnalysis = analyzeProfileReadme(raw.profileReadme.text, profile.login, linkResults);
  }

  const repos = raw.repos.map((r) => {
    const fetched = raw.repoReadmes.get(r.name);
    if (!fetched) return auditRepo(r, "unchecked", null);
    if (fetched.status === "found") return auditRepo(r, "found", analyzeRepoReadme(fetched.text));
    return auditRepo(r, fetched.status, null);
  });

  const profileReadme = { status: raw.profileReadme.status, analysis: profileAnalysis };
  const checks = computeChecks({ profile, profileReadme, repos });

  return {
    scannedAt: new Date().toISOString(),
    profile,
    profileReadme,
    repos,
    totals: {
      publicRepos: profile.publicRepos,
      fetched: raw.repos.length + raw.forks,
      originals: raw.repos.length,
      forks: raw.forks,
      readmesChecked: repos.filter((r) => r.readmeStatus === "found" || r.readmeStatus === "missing").length,
      truncated: raw.truncated,
    },
    rateLimit: raw.rateLimit,
    score: computeScore(checks),
    checklist: buildChecklist(checks),
  };
}

/** Cached for a minute so refreshes and shared links don't burn GitHub's rate limit. */
export async function scanProfile(input: string): Promise<ScanOutcome> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 600 });
  try {
    return { ok: true, data: await runScan(input) };
  } catch (e) {
    const err = e instanceof ScanError ? e : mapError(e);
    return { ok: false, error: err.failure };
  }
}
