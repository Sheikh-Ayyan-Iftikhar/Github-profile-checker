import type { ProfileReadmeAnalysis, RepoReadmeSignals } from "../types";
import { countHeadings, extractLinks, headingTexts, isBadge, plainLength, stripCode } from "./markdown";

const INSTALL = /(install|installation|getting started|set ?up|quick ?start|npm (i|install|run)|pip install|yarn (add|install)|pnpm (i|add|install)|git clone|docker (run|compose)|cargo (install|add|build)|go (get|install|run)|brew install)/i;
const USAGE_HEADING = /(usage|use it|examples?|how to|features|api|commands|documentation|running)/i;
const WEB_LANGS = new Set(["JavaScript", "TypeScript", "HTML", "CSS", "SCSS", "Vue", "Svelte", "Astro", "PHP", "Dart", "Swift", "Kotlin"]);

export function analyzeRepoReadme(md: string): RepoReadmeSignals {
  const text = stripCode(md);
  const { images } = extractLinks(md);
  const contentImages = images.filter((u) => !isBadge(u));
  const heads = headingTexts(md);
  return {
    length: plainLength(md),
    headings: countHeadings(md),
    hasInstall: INSTALL.test(md),
    hasUsage: heads.some((h) => USAGE_HEADING.test(h)) || /\busage\b/i.test(text),
    hasVisuals:
      contentImages.length > 0 ||
      /\.(gif|mp4|webm)\b/i.test(md) ||
      /\b(live demo|demo|screenshots?|preview)\b[^\n]{0,40}https?:\/\//i.test(md),
  };
}

export function isVisualRelevant(repo: { homepage: string | null; language: string | null }): boolean {
  return Boolean(repo.homepage) || (repo.language !== null && WEB_LANGS.has(repo.language));
}

export interface LinkCheckResults {
  checkedLinks: number;
  brokenLinks: string[];
  checkedImages: number;
  brokenImages: string[];
}

const SOCIAL = /(linkedin\.com|twitter\.com|x\.com|mailto:|dev\.to|medium\.com|youtube\.com|instagram\.com|mastodon|bsky\.app|discord|t\.me|hashnode|@[\w.-]+\.[a-z]{2,})/i;
const TECH = /\b(javascript|typescript|react|next\.?js|node\.?js|python|java|c\+\+|c#|rust|go|golang|php|laravel|django|flask|vue|angular|svelte|tailwind|html|css|docker|aws|sql|postgres|mongodb|git|figma|flutter|swift|kotlin)\b/gi;

export function analyzeProfileReadme(
  md: string,
  login: string,
  linkResults: LinkCheckResults | null,
): ProfileReadmeAnalysis {
  const text = stripCode(md);
  const { links, images } = extractLinks(md);
  const heads = headingTexts(md);
  const length = plainLength(md);
  const badgeCount = images.filter(isBadge).length;
  const techHits = new Set((text.match(TECH) ?? []).map((t) => t.toLowerCase()));
  const repoLinks = links.filter((l) => new RegExp(`github\\.com/${login}/[^/#?]+`, "i").test(l));

  const hasIntro = length >= 80 || /\b(i'?m|i am|hi|hello|welcome|my name)\b|👋/i.test(text.slice(0, 700));
  const hasRole = /(developer|engineer|designer|student|programmer|maintainer|full[- ]?stack|front[- ]?end|back[- ]?end|devops|data scientist|researcher|founder|building|learning)/i.test(text);
  const hasSkills = heads.some((h) => /(skills|tech|stack|tools|languages|toolbox|technologies|what i use)/i.test(h)) || techHits.size >= 4;
  const hasProjects = heads.some((h) => /(projects|portfolio|featured|work|building|working on)/i.test(h)) || repoLinks.length >= 1;
  const hasContact = SOCIAL.test(md) || links.some((l) => /^https?:\/\//i.test(l) && !/github\.com/i.test(l));

  const checks: ProfileReadmeAnalysis["checks"] = [
    { id: "intro", label: "Introduction", weight: 15, ratio: hasIntro ? 1 : 0, detail: hasIntro ? "Opens with a personal introduction." : "No clear introduction found.", tip: "Open with one or two sentences on who you are and what you work on." },
    { id: "role", label: "Developer description", weight: 10, ratio: hasRole ? 1 : 0, detail: hasRole ? "Says what kind of developer you are." : "Doesn't say what you do or are learning.", tip: "State your focus, for example “frontend developer building with React”." },
    { id: "skills", label: "Skills section", weight: 15, ratio: hasSkills ? 1 : 0, detail: hasSkills ? "Lists skills or tools." : "No skills or tools listed.", tip: "Add a short list of the languages and tools you use most." },
    { id: "projects", label: "Project showcase", weight: 15, ratio: hasProjects ? 1 : 0, detail: hasProjects ? "Points to projects." : "No projects highlighted.", tip: "Link two or three of your best repositories with a line each." },
    { id: "contact", label: "Contact and social links", weight: 15, ratio: hasContact ? 1 : 0, detail: hasContact ? "Includes ways to reach you." : "No contact or social links.", tip: "Add a portfolio, LinkedIn or email link so people can reach you." },
    { id: "structure", label: "Organization", weight: 10, ratio: heads.length >= 2 ? 1 : heads.length === 1 ? 0.5 : 0, detail: `${heads.length} heading${heads.length === 1 ? "" : "s"} found.`, tip: "Split the README into short sections with headings." },
    { id: "badges", label: "Badge count", weight: 5, ratio: badgeCount <= 12 ? 1 : 0.4, detail: `${badgeCount} badge${badgeCount === 1 ? "" : "s"} found.`, tip: "Trim badges to the ones that tell a visitor something." },
    {
      id: "links", label: "Working links", weight: 5,
      ratio: linkResults && linkResults.checkedLinks > 0 ? 1 - linkResults.brokenLinks.length / linkResults.checkedLinks : null,
      detail: linkResults && linkResults.checkedLinks > 0 ? `${linkResults.checkedLinks} link${linkResults.checkedLinks === 1 ? "" : "s"} checked, ${linkResults.brokenLinks.length} broken.` : "No external links could be checked.",
      tip: "Fix or remove the broken links listed below.",
    },
    {
      id: "images", label: "Working images", weight: 5,
      ratio: linkResults && linkResults.checkedImages > 0 ? 1 - linkResults.brokenImages.length / linkResults.checkedImages : null,
      detail: linkResults && linkResults.checkedImages > 0 ? `${linkResults.checkedImages} image${linkResults.checkedImages === 1 ? "" : "s"} checked, ${linkResults.brokenImages.length} broken.` : "No external images could be checked.",
      tip: "Replace or remove the broken images listed below.",
    },
  ];

  const avail = checks.filter((c) => c.ratio !== null);
  const total = avail.reduce((s, c) => s + c.weight, 0);
  const got = avail.reduce((s, c) => s + c.weight * (c.ratio ?? 0), 0);

  return {
    score: total ? Math.round((got / total) * 100) : 0,
    length,
    headings: heads.length,
    badgeCount,
    linksChecked: linkResults?.checkedLinks ?? 0,
    brokenLinks: linkResults?.brokenLinks ?? [],
    imagesChecked: linkResults?.checkedImages ?? 0,
    brokenImages: linkResults?.brokenImages ?? [],
    checks,
  };
}
