import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchRawScan } from "../src/lib/github/client";
import { buildChecklist } from "../src/lib/scoring/checklist";
import { analyzeProfileReadme, analyzeRepoReadme } from "../src/lib/scoring/readme";
import { auditRepo } from "../src/lib/scoring/repos";
import { computeChecks, computeScore } from "../src/lib/scoring/score";
import { reportMarkdown } from "../src/lib/report";
import { ReportView } from "../src/components/report/report-view";
import type { ScanResult } from "../src/lib/types";

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });
const b64 = (s: string) => Buffer.from(s).toString("base64");

const user = { login: "demo", name: "Demo Dev", avatar_url: "https://x/a.png", html_url: "https://github.com/demo", bio: "Frontend dev", location: "Karachi", blog: "https://demo.dev", company: null, public_repos: 2, followers: 3, following: 1, created_at: "2020-01-01T00:00:00Z" };
const repo = (name: string, extra = {}) => ({ name, html_url: `https://github.com/demo/${name}`, description: name === "bare" ? null : "A project", stargazers_count: 4, forks_count: 0, language: "TypeScript", topics: name === "bare" ? [] : ["react"], license: name === "bare" ? null : { spdx_id: "MIT" }, homepage: "", pushed_at: new Date().toISOString(), archived: false, fork: false, ...extra });

function mockGithub() {
  vi.stubGlobal("fetch", vi.fn(async (input: Request | string | URL) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    const p = url.pathname;
    if (p === "/users/demo") return json(user);
    if (p === "/users/demo/repos") return json([repo("site"), repo("bare"), repo("old-fork", { fork: true })]);
    if (p === "/repos/demo/demo/readme") return json({ content: b64("# Hi, I'm Demo\nI'm a frontend developer building with React.\n## Skills\nReact, TypeScript, Node.js, CSS\n## Projects\n[site](https://github.com/demo/site)\n[LinkedIn](https://linkedin.com/in/demo)") });
    if (p === "/repos/demo/site/readme") return json({ content: b64("# Site\nA site.\n## Install\nnpm install\n## Usage\nnpm run dev\n![x](https://example.com/x.png)") });
    if (p.endsWith("/readme")) return json({ message: "Not Found" }, 404);
    if (p === "/rate_limit") return json({ resources: { core: { limit: 60, remaining: 40, reset: 1_800_000_000 } } });
    if (p === "/users/ghost") return json({ message: "Not Found" }, 404);
    if (p === "/users/limited") return json({ message: "API rate limit exceeded" }, 403, { "x-ratelimit-remaining": "0", "x-ratelimit-reset": "1800000000" });
    return json({ message: "unexpected " + p }, 500);
  }));
}
afterEach(() => vi.unstubAllGlobals());

describe("scan pipeline (mocked GitHub)", () => {
  it("fetches, scores, and renders a report", async () => {
    mockGithub();
    const raw = await fetchRawScan("https://github.com/demo");
    expect(raw.profile.login).toBe("demo");
    expect(raw.repos.map((r) => r.name)).toEqual(["site", "bare"]);
    expect(raw.forks).toBe(1);
    expect(raw.profileReadme.status).toBe("found");
    expect(raw.repoReadmes.get("bare")?.status).toBe("missing");

    const repos = raw.repos.map((r) => {
      const f = raw.repoReadmes.get(r.name)!;
      return f.status === "found" ? auditRepo(r, "found", analyzeRepoReadme(f.text)) : auditRepo(r, f.status, null);
    });
    const analysis = analyzeProfileReadme((raw.profileReadme as { text: string }).text, "demo", null);
    const profileReadme = { status: "found" as const, analysis };
    const checks = computeChecks({ profile: raw.profile, profileReadme, repos });
    const score = computeScore(checks);
    expect(score.overall).toBeGreaterThan(0);
    expect(score.overall).toBeLessThanOrEqual(100);
    expect(repos.find((r) => r.name === "bare")?.missing).toContain("README");

    const scan: ScanResult = { scannedAt: new Date().toISOString(), profile: raw.profile, profileReadme, repos, totals: { publicRepos: 2, fetched: 3, originals: 2, forks: 1, readmesChecked: 2, truncated: false }, rateLimit: raw.rateLimit, score, checklist: buildChecklist(checks) };
    const html = renderToString(<ReportView scan={scan} />);
    expect(html).toContain("Health score");
    expect(html).toContain("Demo Dev");
    expect(reportMarkdown(scan)).toContain("@demo");
  });

  it("maps errors", async () => {
    mockGithub();
    await expect(fetchRawScan("ghost")).rejects.toMatchObject({ failure: { code: "not_found" } });
    await expect(fetchRawScan("limited")).rejects.toMatchObject({ failure: { code: "rate_limit" } });
    await expect(fetchRawScan("bad--name")).rejects.toMatchObject({ failure: { code: "invalid" } });
  });
});
