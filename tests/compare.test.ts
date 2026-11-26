import { describe, expect, it } from "vitest";
import { compareScans } from "../src/lib/compare";
import { computeScore } from "../src/lib/scoring/score";
import type { Check, ScanResult } from "../src/lib/types";

const chk = (id: string, category: Check["category"], ratio: number | null, weight = 5): Check => ({ id, category, label: id, weight, ratio, detail: `${id} ${ratio}`, tip: `Fix ${id}` });
function scan(login: string, checks: Check[]): ScanResult {
  return { scannedAt: "", profile: { login, name: null, avatarUrl: "", htmlUrl: "", bio: null, location: null, blog: null, company: null, publicRepos: 0, followers: 1, following: 0, createdAt: "" }, profileReadme: { status: "missing", analysis: null }, repos: [], totals: { publicRepos: 0, fetched: 0, originals: 0, forks: 0, readmesChecked: 0, truncated: false }, rateLimit: null, score: computeScore(checks), checklist: [] };
}

describe("compareScans", () => {
  const strong = scan("a", [chk("bio", "profile", 1), chk("descriptions", "repos", 1), chk("latest-push", "activity", 1)]);
  const weak = scan("b", [chk("bio", "profile", 0), chk("descriptions", "repos", 0.2), chk("latest-push", "activity", 1)]);
  it("finds the leader and category winners", () => {
    const c = compareScans(strong, weak);
    expect(c.overall.leader).toBe("a");
    expect(c.categories.find((x) => x.id === "profile")?.leader).toBe("a");
    expect(c.categories.find((x) => x.id === "activity")?.leader).toBe("tie");
  });
  it("lists gaps for the weaker side only", () => {
    const c = compareScans(strong, weak);
    expect(c.gaps.every((g) => g.side === "b")).toBe(true);
    expect(c.gaps.map((g) => g.label)).toContain("bio");
  });
  it("gives no leader for categories without data", () => {
    const c = compareScans(strong, weak);
    expect(c.categories.find((x) => x.id === "docs")?.leader).toBeNull();
  });
});
