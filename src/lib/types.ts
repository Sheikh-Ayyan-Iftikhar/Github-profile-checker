export type CategoryId =
  | "profile"
  | "repos"
  | "docs"
  | "presentation"
  | "activity";

/** One scored rule. `ratio` is 0..1, or null when the data could not be read. */
export interface Check {
  id: string;
  category: CategoryId;
  label: string;
  weight: number;
  ratio: number | null;
  detail: string;
  tip?: string;
  /** Repository names affected by this check, when relevant. */
  items?: string[];
}

export interface CategoryScore {
  id: CategoryId;
  label: string;
  description: string;
  max: number;
  earned: number;
  /** False when none of the category's data could be read. */
  available: boolean;
  checks: Check[];
}

export interface ScoreReport {
  overall: number;
  verdict: "Healthy" | "Mostly healthy" | "Needs attention" | "Needs care";
  categories: CategoryScore[];
  /** Points the score is based on, out of 100, after excluding unreadable data. */
  basis: number;
}

export interface ProfileData {
  login: string;
  name: string | null;
  avatarUrl: string;
  htmlUrl: string;
  bio: string | null;
  location: string | null;
  blog: string | null;
  company: string | null;
  publicRepos: number;
  followers: number;
  following: number;
  createdAt: string;
}

export interface RawRepo {
  name: string;
  htmlUrl: string;
  description: string | null;
  stars: number;
  forks: number;
  language: string | null;
  topics: string[];
  license: string | null;
  homepage: string | null;
  pushedAt: string | null;
  archived: boolean;
  fork: boolean;
}

export type ReadmeStatus = "found" | "missing" | "unchecked" | "error";

export interface RepoReadmeSignals {
  length: number;
  headings: number;
  hasInstall: boolean;
  hasUsage: boolean;
  hasVisuals: boolean;
}

export interface ProfileReadmeAnalysis {
  score: number;
  length: number;
  headings: number;
  badgeCount: number;
  linksChecked: number;
  brokenLinks: string[];
  imagesChecked: number;
  brokenImages: string[];
  checks: { id: string; label: string; weight: number; ratio: number | null; detail: string; tip?: string }[];
}

export interface RepoAudit extends RawRepo {
  readmeStatus: ReadmeStatus;
  readme: RepoReadmeSignals | null;
  health: number;
  missing: string[];
  suggestions: string[];
}

export interface ScanResult {
  scannedAt: string;
  profile: ProfileData;
  profileReadme: {
    status: "found" | "missing" | "error";
    analysis: ProfileReadmeAnalysis | null;
  };
  repos: RepoAudit[];
  totals: {
    publicRepos: number;
    fetched: number;
    originals: number;
    forks: number;
    readmesChecked: number;
    truncated: boolean;
  };
  rateLimit: { remaining: number; limit: number; resetAt: string } | null;
  score: ScoreReport;
  checklist: ChecklistItem[];
}

export interface ChecklistItem {
  id: string;
  title: string;
  detail: string;
  priority: "high" | "medium" | "low";
  category: CategoryId;
  items?: string[];
}

export type ScanErrorCode =
  | "invalid"
  | "not_found"
  | "rate_limit"
  | "network"
  | "repos_failed"
  | "unknown";

export interface ScanFailure {
  code: ScanErrorCode;
  message: string;
  resetAt?: string;
}

export type ScanOutcome =
  | { ok: true; data: ScanResult }
  | { ok: false; error: ScanFailure };
