import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";
import { CompareView } from "../src/components/compare/compare-view";
import { computeChecks, computeScore } from "../src/lib/scoring/score";
import type { ScanResult } from "../src/lib/types";

const mk = (login: string, bio: string | null): ScanResult => {
  const profile = { login, name: login, avatarUrl: "https://x/a.png", htmlUrl: "", bio, location: null, blog: null, company: null, publicRepos: 0, followers: 2, following: 0, createdAt: "" };
  const pr = { status: "missing" as const, analysis: null };
  return { scannedAt: "", profile, profileReadme: pr, repos: [], totals: { publicRepos: 0, fetched: 0, originals: 0, forks: 0, readmesChecked: 0, truncated: false }, rateLimit: null, score: computeScore(computeChecks({ profile, profileReadme: pr, repos: [] })), checklist: [] };
};

it("renders a comparison", () => {
  const html = renderToString(<CompareView a={mk("alice", "Frontend developer")} b={mk("bob", null)} />);
  expect(html).toContain("@alice leads by");
  expect(html).toContain("Category by category");
});
