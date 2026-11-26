import { Octokit } from "@octokit/rest";
import type { ProfileData, RawRepo, ScanFailure } from "../types";
import { parseUsername } from "../username";

const MAX_REPO_PAGES = 3; // 300 repositories
const README_LIMIT = 24;
const README_CONCURRENCY = 6;

export class ScanError extends Error {
  constructor(public failure: ScanFailure) {
    super(failure.message);
  }
}

export function mapError(e: unknown): ScanError {
  if (e instanceof ScanError) return e;
  const err = e as { status?: number; message?: string; response?: { headers?: Record<string, string | undefined> } };
  if (typeof err.status === "number") {
    const h = err.response?.headers ?? {};
    const limited =
      (err.status === 403 || err.status === 429) && (h["x-ratelimit-remaining"] === "0" || /rate limit/i.test(err.message ?? ""));
    if (limited) {
      const reset = h["x-ratelimit-reset"];
      return new ScanError({
        code: "rate_limit",
        message: "GitHub's API rate limit is used up for now.",
        resetAt: reset ? new Date(Number(reset) * 1000).toISOString() : undefined,
      });
    }
    if (err.status === 404) return new ScanError({ code: "not_found", message: "No GitHub user with that name exists." });
    if (err.status >= 500 && /fetch failed|ENOTFOUND|ECONN|ETIMEDOUT|timeout/i.test(err.message ?? "")) {
      return new ScanError({ code: "network", message: "Couldn't reach GitHub. Check the connection and try again." });
    }
    return new ScanError({ code: "unknown", message: `GitHub responded with status ${err.status}.` });
  }
  return new ScanError({ code: "network", message: "Couldn't reach GitHub. Check the connection and try again." });
}

export type ReadmeFetch = { status: "found"; text: string } | { status: "missing" } | { status: "error" };

async function fetchReadme(octo: Octokit, owner: string, repo: string): Promise<ReadmeFetch> {
  try {
    const res = await octo.rest.repos.getReadme({ owner, repo });
    return { status: "found", text: Buffer.from(res.data.content, "base64").toString("utf8") };
  } catch (e) {
    const err = e as { status?: number };
    if (err.status === 404) return { status: "missing" };
    if (mapError(e).failure.code === "rate_limit") throw e;
    return { status: "error" };
  }
}

export interface RawScan {
  profile: ProfileData;
  repos: RawRepo[];
  forks: number;
  truncated: boolean;
  profileReadme: ReadmeFetch;
  repoReadmes: Map<string, ReadmeFetch>;
  rateLimit: { remaining: number; limit: number; resetAt: string } | null;
}

export async function fetchRawScan(input: string): Promise<RawScan> {
  const parsed = parseUsername(input);
  if (!parsed.ok) throw new ScanError({ code: "invalid", message: parsed.message });
  const username = parsed.username;

  const octo = new Octokit({ auth: process.env.GITHUB_TOKEN || undefined, userAgent: "github-profile-doctor" });

  let user;
  try {
    user = (await octo.rest.users.getByUsername({ username })).data;
  } catch (e) {
    throw mapError(e);
  }

  const profile: ProfileData = {
    login: user.login,
    name: user.name,
    avatarUrl: user.avatar_url,
    htmlUrl: user.html_url,
    bio: user.bio,
    location: user.location,
    blog: user.blog?.trim() || null,
    company: user.company,
    publicRepos: user.public_repos,
    followers: user.followers,
    following: user.following,
    createdAt: user.created_at,
  };

  const all: RawRepo[] = [];
  let truncated = false;
  try {
    let pages = 0;
    for await (const res of octo.paginate.iterator(octo.rest.repos.listForUser, {
      username,
      type: "owner",
      sort: "pushed",
      per_page: 100,
    })) {
      for (const r of res.data) {
        all.push({
          name: r.name,
          htmlUrl: r.html_url,
          description: r.description ?? null,
          stars: r.stargazers_count ?? 0,
          forks: r.forks_count ?? 0,
          language: r.language ?? null,
          topics: r.topics ?? [],
          license: r.license?.spdx_id && r.license.spdx_id !== "NOASSERTION" ? r.license.spdx_id : r.license ? "Other" : null,
          homepage: r.homepage?.trim() || null,
          pushedAt: r.pushed_at ?? null,
          archived: r.archived ?? false,
          fork: r.fork,
        });
      }
      if (++pages >= MAX_REPO_PAGES) {
        truncated = all.length < user.public_repos;
        break;
      }
    }
  } catch (e) {
    const mapped = mapError(e);
    if (mapped.failure.code === "rate_limit") throw mapped;
    throw new ScanError({ code: "repos_failed", message: "Couldn't load this user's repositories." });
  }

  const originals = all.filter((r) => !r.fork);
  const forks = all.length - originals.length;

  let profileReadme: ReadmeFetch = { status: "missing" };
  const repoReadmes = new Map<string, ReadmeFetch>();
  try {
    profileReadme = await fetchReadme(octo, user.login, user.login);
    const targets = originals.filter((r) => r.name.toLowerCase() !== user.login.toLowerCase()).slice(0, README_LIMIT);
    let cursor = 0;
    await Promise.all(
      Array.from({ length: Math.min(README_CONCURRENCY, targets.length) }, async () => {
        while (cursor < targets.length) {
          const repo = targets[cursor++];
          repoReadmes.set(repo.name, await fetchReadme(octo, user.login, repo.name));
        }
      }),
    );
  } catch (e) {
    const mapped = mapError(e);
    if (mapped.failure.code !== "rate_limit") throw mapped;
    // Out of requests mid-scan: keep what we have; unread READMEs stay "unchecked".
    if (profileReadme.status === "missing" && !repoReadmes.size) profileReadme = { status: "error" };
  }

  let rateLimit: RawScan["rateLimit"] = null;
  try {
    const rl = (await octo.rest.rateLimit.get()).data.resources.core;
    rateLimit = { remaining: rl.remaining, limit: rl.limit, resetAt: new Date(rl.reset * 1000).toISOString() };
  } catch {
    /* informational only */
  }

  return { profile, repos: originals, forks, truncated, profileReadme, repoReadmes, rateLimit };
}
