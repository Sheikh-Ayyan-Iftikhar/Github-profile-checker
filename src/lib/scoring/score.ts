import type { CategoryId, CategoryScore, Check, ProfileReadmeAnalysis, ProfileData, RepoAudit, ScoreReport } from "../types";
import { isVisualRelevant } from "./readme";
import { daysSince } from "./repos";

export const CATEGORY_META: Record<CategoryId, { label: string; max: number; description: string }> = {
  profile: { label: "Profile completeness", max: 20, description: "Bio, website, name, location and a profile README." },
  repos: { label: "Repository quality", max: 25, description: "Descriptions, topics, READMEs and licenses across original repositories." },
  docs: { label: "Documentation", max: 20, description: "README structure, install steps, usage and visuals." },
  presentation: { label: "Project presentation", max: 15, description: "How your strongest projects are described, demoed and showcased." },
  activity: { label: "Activity and maintenance", max: 20, description: "Recent pushes and how many repositories look abandoned." },
};

export interface ScoreInput {
  profile: ProfileData;
  profileReadme: { status: "found" | "missing" | "error"; analysis: ProfileReadmeAnalysis | null };
  repos: RepoAudit[]; // original (non-fork) repositories only
  now?: number;
}

const pct = (n: number, d: number) => (d === 0 ? 0 : n / d);
const names = (repos: RepoAudit[], limit = 6) => repos.slice(0, limit).map((r) => r.name);
const plural = (n: number, w: string, many = `${w}s`) => `${n} ${n === 1 ? w : many}`;

export function computeChecks({ profile, profileReadme, repos, now = Date.now() }: ScoreInput): Check[] {
  const checks: Check[] = [];
  const push = (c: Check) => checks.push(c);
  const N = repos.length;

  // Profile
  const bio = profile.bio?.trim() ?? "";
  push({ id: "bio", category: "profile", label: "Bio", weight: 5, ratio: bio.length >= 10 ? 1 : bio ? 0.5 : 0, detail: bio ? "Bio is set." : "No bio on the profile.", tip: "Add a short bio: what you build and what you're learning." });
  push({ id: "website", category: "profile", label: "Website or portfolio", weight: 4, ratio: profile.blog ? 1 : 0, detail: profile.blog ? "Website is linked." : "No website or portfolio linked.", tip: "Link a portfolio, blog or LinkedIn page in your profile." });
  push({ id: "name", category: "profile", label: "Display name", weight: 2, ratio: profile.name ? 1 : 0, detail: profile.name ? "Display name is set." : "No display name.", tip: "Add your real or professional name." });
  push({ id: "location", category: "profile", label: "Location", weight: 1, ratio: profile.location ? 1 : 0, detail: profile.location ? "Location is set." : "No location.", tip: "Add a city or country so recruiters and collaborators know where you are." });
  push({
    id: "profile-readme", category: "profile", label: "Profile README", weight: 8,
    ratio: profileReadme.status === "error" ? null : profileReadme.status === "missing" ? 0 : 0.5 + 0.5 * ((profileReadme.analysis?.score ?? 0) / 100),
    detail: profileReadme.status === "found" ? `Profile README found, quality ${profileReadme.analysis?.score ?? 0}/100.` : profileReadme.status === "missing" ? `No profile README (a public repository named ${profile.login}).` : "The profile README couldn't be read.",
    tip: profileReadme.status === "found" ? "Improve your profile README using the suggestions in the README section." : `Create a public repository named ${profile.login} with a README.md.`,
  });

  // Repository quality
  const noDesc = repos.filter((r) => !r.description?.trim());
  const noTopics = repos.filter((r) => r.topics.length === 0);
  const noLicense = repos.filter((r) => !r.license);
  const readmeChecked = repos.filter((r) => r.readmeStatus === "found" || r.readmeStatus === "missing");
  const noReadme = readmeChecked.filter((r) => r.readmeStatus === "missing");
  const nul = N === 0;
  push({ id: "descriptions", category: "repos", label: "Repository descriptions", weight: 8, ratio: nul ? null : pct(N - noDesc.length, N), detail: nul ? "No original repositories." : `${N - noDesc.length} of ${N} have a description.`, tip: "Add a one-line description to each repository.", items: names(noDesc) });
  push({ id: "topics", category: "repos", label: "Repository topics", weight: 6, ratio: nul ? null : pct(N - noTopics.length, N), detail: nul ? "No original repositories." : `${N - noTopics.length} of ${N} have topics.`, tip: "Add three to five topics to each repository.", items: names(noTopics) });
  push({ id: "readmes", category: "repos", label: "README files", weight: 7, ratio: readmeChecked.length ? pct(readmeChecked.length - noReadme.length, readmeChecked.length) : null, detail: readmeChecked.length ? `${readmeChecked.length - noReadme.length} of ${readmeChecked.length} checked repositories have a README.` : "No READMEs could be checked.", tip: "Add a README to every project you want people to look at.", items: names(noReadme) });
  push({ id: "licenses", category: "repos", label: "Licenses", weight: 4, ratio: nul ? null : pct(N - noLicense.length, N), detail: nul ? "No original repositories." : `${N - noLicense.length} of ${N} have a license.`, tip: "Add a license, such as MIT, to repositories you'd like others to use.", items: names(noLicense) });

  // Documentation (checked READMEs only; a missing README counts as a miss)
  const found = readmeChecked.filter((r) => r.readmeStatus === "found" && r.readme);
  const D = readmeChecked.length;
  const structured = (r: RepoAudit) => (r.readmeStatus === "found" && r.readme ? (r.readme.length >= 300 && r.readme.headings >= 3 ? 1 : r.readme.length >= 150 && r.readme.headings >= 1 ? 0.5 : 0) : 0);
  const weakStructure = readmeChecked.filter((r) => structured(r) < 1);
  const noInstall = readmeChecked.filter((r) => !(r.readme?.hasInstall));
  const noUsage = readmeChecked.filter((r) => !(r.readme?.hasUsage));
  const relevant = found.filter((r) => isVisualRelevant(r));
  const noVisuals = relevant.filter((r) => !r.readme?.hasVisuals);
  const dn = D === 0;
  push({ id: "doc-structure", category: "docs", label: "README structure", weight: 5, ratio: dn ? null : readmeChecked.reduce((s, r) => s + structured(r), 0) / D, detail: dn ? "No READMEs could be checked." : `${plural(D - weakStructure.length, "README")} of ${D} are well structured.`, tip: "Give READMEs a clear title, a short description and headed sections.", items: names(weakStructure) });
  push({ id: "doc-install", category: "docs", label: "Installation instructions", weight: 5, ratio: dn ? null : pct(D - noInstall.length, D), detail: dn ? "No READMEs could be checked." : `${D - noInstall.length} of ${D} explain how to install or run.`, tip: "Add install and run steps to project READMEs.", items: names(noInstall) });
  push({ id: "doc-usage", category: "docs", label: "Usage documentation", weight: 5, ratio: dn ? null : pct(D - noUsage.length, D), detail: dn ? "No READMEs could be checked." : `${D - noUsage.length} of ${D} show how to use the project.`, tip: "Add a usage section with at least one example.", items: names(noUsage) });
  push({ id: "doc-visuals", category: "docs", label: "Screenshots or demos", weight: 5, ratio: relevant.length ? pct(relevant.length - noVisuals.length, relevant.length) : null, detail: relevant.length ? `${relevant.length - noVisuals.length} of ${relevant.length} web or app projects show a screenshot or demo.` : "No web or app projects to check.", tip: "Add a screenshot or GIF to web and app projects.", items: names(noVisuals) });

  // Project presentation
  const top = [...repos].sort((a, b) => b.stars - a.stars || (b.pushedAt ?? "").localeCompare(a.pushedAt ?? "")).slice(0, 5);
  const topScore = top.reduce((s, r) => s + (r.description?.trim() ? 0.5 : 0) + (r.topics.length ? 0.5 : 0), 0);
  const demos = top.filter((r) => r.homepage).length;
  const weakTop = top.filter((r) => !r.description?.trim() || r.topics.length === 0);
  push({ id: "featured", category: "presentation", label: "Featured projects", weight: 5, ratio: nul ? null : topScore / top.length, detail: nul ? "No original repositories." : `Your top ${plural(top.length, "repository", "repositories")} (by stars) are ${Math.round((topScore / top.length) * 100)}% described and tagged.`, tip: "Describe and tag your strongest projects first, then pin them on your profile.", items: names(weakTop) });
  push({ id: "demos", category: "presentation", label: "Live demos", weight: 5, ratio: nul ? null : Math.min(1, demos / Math.min(2, top.length)), detail: nul ? "No original repositories." : `${plural(demos, "top project")} link${demos === 1 ? "s" : ""} to a live demo or site.`, tip: "Link a live demo in the website field of your strongest web projects." });
  push({ id: "showcase", category: "presentation", label: "Projects on your profile README", weight: 3, ratio: profileReadme.status === "error" ? null : profileReadme.analysis?.checks.find((c) => c.id === "projects")?.ratio ?? 0, detail: profileReadme.status === "found" ? "Checked your profile README for a project showcase." : "No profile README to showcase projects.", tip: "Feature two or three projects in your profile README." });
  push({ id: "volume", category: "presentation", label: "Repository organization", weight: 2, ratio: Math.min(1, N / 3), detail: `${plural(N, "original repository", "original repositories")} found.`, tip: "Publish at least three projects you're proud of." });

  // Activity and maintenance
  const live = repos.filter((r) => !r.archived);
  const days = (r: RepoAudit) => daysSince(r.pushedAt, now);
  const latest = repos.map(days).filter((d): d is number => d !== null).sort((a, b) => a - b)[0];
  const tier = latest === undefined ? 0 : latest <= 30 ? 1 : latest <= 90 ? 0.75 : latest <= 180 ? 0.5 : latest <= 365 ? 0.25 : 0;
  const pushedYear = live.filter((r) => (days(r) ?? Infinity) <= 365);
  const pushed180 = live.filter((r) => (days(r) ?? Infinity) <= 180).length;
  const stale = live.filter((r) => (days(r) ?? Infinity) > 730);
  const idle = live.filter((r) => (days(r) ?? Infinity) > 365);
  push({ id: "latest-push", category: "activity", label: "Most recent activity", weight: 8, ratio: nul ? null : tier, detail: nul ? "No original repositories." : latest === undefined ? "No push dates available." : `Last push was ${plural(latest, "day")} ago.`, tip: "Push something small, such as a README fix or a dependency update." });
  push({ id: "yearly", category: "activity", label: "Repositories active in the last year", weight: 6, ratio: live.length ? pct(pushedYear.length, live.length) : null, detail: live.length ? `${pushedYear.length} of ${live.length} active repositories were pushed to in the last year.` : "No active repositories to check.", tip: "Archive repositories you've finished with so the active ones stand out.", items: names(idle) });
  push({ id: "breadth", category: "activity", label: "Recent work across projects", weight: 3, ratio: nul ? null : Math.min(1, pushed180 / 3), detail: nul ? "No original repositories." : `${plural(pushed180, "repository", "repositories")} pushed to in the last six months.`, tip: "Keep two or three projects moving at a time." });
  push({ id: "stale", category: "activity", label: "Repositories untouched for 2+ years", weight: 3, ratio: live.length ? 1 - pct(stale.length, live.length) : null, detail: live.length ? `${stale.length} of ${live.length} active repositories haven't changed in two years.` : "No active repositories to check.", tip: "Archive or tidy repositories you no longer maintain.", items: names(stale) });

  return checks;
}

export function computeScore(checks: Check[]): ScoreReport {
  const categories: CategoryScore[] = (Object.keys(CATEGORY_META) as CategoryId[]).map((id) => {
    const meta = CATEGORY_META[id];
    const mine = checks.filter((c) => c.category === id);
    const avail = mine.filter((c) => c.ratio !== null);
    const weight = avail.reduce((s, c) => s + c.weight, 0);
    const got = avail.reduce((s, c) => s + c.weight * (c.ratio ?? 0), 0);
    return {
      id, label: meta.label, description: meta.description, max: meta.max,
      earned: weight ? Math.round((got / weight) * meta.max * 10) / 10 : 0,
      available: weight > 0,
      checks: mine,
    };
  });
  const used = categories.filter((c) => c.available);
  const basis = used.reduce((s, c) => s + c.max, 0);
  const overall = basis ? Math.round((used.reduce((s, c) => s + c.earned, 0) / basis) * 100) : 0;
  const verdict = overall >= 85 ? "Healthy" : overall >= 70 ? "Mostly healthy" : overall >= 50 ? "Needs attention" : "Needs care";
  return { overall, verdict, categories, basis };
}
