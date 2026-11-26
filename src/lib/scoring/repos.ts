import type { RawRepo, RepoAudit, RepoReadmeSignals, ReadmeStatus } from "../types";

const DAY = 86_400_000;

export function daysSince(iso: string | null, now = Date.now()): number | null {
  if (!iso) return null;
  return Math.floor((now - new Date(iso).getTime()) / DAY);
}

export function auditRepo(
  repo: RawRepo,
  readmeStatus: ReadmeStatus,
  readme: RepoReadmeSignals | null,
  now = Date.now(),
): RepoAudit {
  const missing: string[] = [];
  const suggestions: string[] = [];
  let earned = 0;
  let total = 0;
  const add = (weight: number, ratio: number | null) => {
    if (ratio === null) return;
    total += weight;
    earned += weight * ratio;
  };

  const hasDesc = Boolean(repo.description?.trim());
  add(25, hasDesc ? 1 : 0);
  if (!hasDesc) {
    missing.push("Description");
    suggestions.push("Add a one-line description of what the project does.");
  }

  const hasTopics = repo.topics.length > 0;
  add(15, hasTopics ? 1 : 0);
  if (!hasTopics) {
    missing.push("Topics");
    suggestions.push("Add three to five topics so people can find it.");
  }

  add(15, repo.license ? 1 : 0);
  if (!repo.license) {
    missing.push("License");
    suggestions.push("Add a license so others know how they can use it.");
  }

  if (readmeStatus === "missing") {
    add(25, 0);
    missing.push("README");
    suggestions.push("Add a README that explains what it is and how to run it.");
  } else if (readmeStatus === "found" && readme) {
    const quality = ((readme.length >= 300 && readme.headings >= 2 ? 1 : 0) + (readme.hasInstall ? 1 : 0) + (readme.hasUsage ? 1 : 0)) / 3;
    add(25, 0.6 + 0.4 * quality);
    if (!readme.hasInstall) suggestions.push("Add install or setup steps to the README.");
    if (!readme.hasUsage) suggestions.push("Add a usage section with an example.");
    if (readme.length < 300) suggestions.push("Expand the README beyond a few lines.");
  }

  if (!repo.archived) {
    const d = daysSince(repo.pushedAt, now);
    const fresh = d === null ? 0 : d <= 365 ? 1 : 0;
    add(20, fresh);
    if (!fresh) {
      missing.push("Recent activity");
      suggestions.push("No pushes in over a year. Archive it or note that it's finished.");
    }
  }

  return {
    ...repo,
    readmeStatus,
    readme,
    health: total ? Math.round((earned / total) * 100) : 0,
    missing,
    suggestions,
  };
}
