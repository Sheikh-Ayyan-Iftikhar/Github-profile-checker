import { describe, expect, it } from "vitest";
import { parseUsername } from "../src/lib/username";
import { computeChecks, computeScore } from "../src/lib/scoring/score";
import { analyzeProfileReadme, analyzeRepoReadme } from "../src/lib/scoring/readme";
import { auditRepo } from "../src/lib/scoring/repos";
import { toPublicUrl } from "../src/lib/github/urls";
import type { ProfileData, RawRepo } from "../src/lib/types";

const profile: ProfileData = { login: "demo", name: "Demo", avatarUrl: "", htmlUrl: "", bio: "Frontend developer", location: "Karachi", blog: "https://demo.dev", company: null, publicRepos: 1, followers: 0, following: 0, createdAt: "2020-01-01" };
const repo = (o: Partial<RawRepo> = {}): RawRepo => ({ name: "app", htmlUrl: "", description: "An app", stars: 1, forks: 0, language: "TypeScript", topics: ["react"], license: "MIT", homepage: "https://app.dev", pushedAt: new Date().toISOString(), archived: false, fork: false, ...o });

describe("parseUsername", () => {
  it("accepts usernames and URLs", () => {
    expect(parseUsername("octocat")).toEqual({ ok: true, username: "octocat" });
    expect(parseUsername("@octocat")).toEqual({ ok: true, username: "octocat" });
    expect(parseUsername("https://github.com/octocat/hello-world")).toEqual({ ok: true, username: "octocat" });
    expect(parseUsername("github.com/octocat")).toEqual({ ok: true, username: "octocat" });
  });
  it("rejects bad input", () => {
    expect(parseUsername("").ok).toBe(false);
    expect(parseUsername("bad--name").ok).toBe(false);
    expect(parseUsername("https://gitlab.com/someone").ok).toBe(false);
    expect(parseUsername("-leading").ok).toBe(false);
  });
});

describe("scoring", () => {
  it("scores a complete profile highly and stays within 0..100", () => {
    const md = "# Hi, I'm Demo\nI'm a frontend developer.\n## Skills\nReact, TypeScript, Node.js, CSS\n## Projects\n[app](https://github.com/demo/app)\n## Contact\n[LinkedIn](https://linkedin.com/in/demo)";
    const analysis = analyzeProfileReadme(md, "demo", { checkedLinks: 1, brokenLinks: [], checkedImages: 0, brokenImages: [] });
    const readme = analyzeRepoReadme("# App\nA good app description that is long enough.\n## Install\nnpm install\n## Usage\nRun it.\n![shot](shot.png)\n" + "x".repeat(300));
    const r = auditRepo(repo(), "found", readme);
    const checks = computeChecks({ profile, profileReadme: { status: "found", analysis }, repos: [r] });
    const score = computeScore(checks);
    expect(score.overall).toBeGreaterThan(80);
    expect(score.overall).toBeLessThanOrEqual(100);
  });
  it("excludes unreadable data instead of penalizing it", () => {
    const checks = computeChecks({ profile, profileReadme: { status: "error", analysis: null }, repos: [] });
    const score = computeScore(checks);
    expect(score.categories.find((c) => c.id === "repos")?.available).toBe(false);
    expect(score.basis).toBeLessThan(100);
  });
  it("flags missing basics on a repository", () => {
    const r = auditRepo(repo({ description: null, topics: [], license: null }), "missing", null);
    expect(r.missing).toEqual(expect.arrayContaining(["Description", "Topics", "License", "README"]));
    expect(r.health).toBeLessThan(40);
  });
});

describe("toPublicUrl", () => {
  it("blocks private and non-http targets", () => {
    expect(toPublicUrl("http://localhost/x")).toBeNull();
    expect(toPublicUrl("http://169.254.169.254/latest")).toBeNull();
    expect(toPublicUrl("http://10.0.0.1")).toBeNull();
    expect(toPublicUrl("ftp://example.com")).toBeNull();
    expect(toPublicUrl("https://example.com:8443")).toBeNull();
    expect(toPublicUrl("https://example.com/a")?.hostname).toBe("example.com");
  });
});
