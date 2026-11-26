import type { ScanResult } from "./types";

export function summaryText(scan: ScanResult): string {
  const { profile, score } = scan;
  const lines = [
    `GitHub Profile Doctor: @${profile.login}`,
    `Health score: ${score.overall}/100 (${score.verdict})`,
    ...score.categories.filter((c) => c.available).map((c) => `- ${c.label}: ${c.earned}/${c.max}`),
    "",
    "Top fixes:",
    ...scan.checklist.slice(0, 5).map((i) => `- ${i.title}`),
    "",
    "The score reflects public profile presentation, not coding ability.",
  ];
  return lines.join("\n");
}

export function checklistText(scan: ScanResult, done: ReadonlySet<string>): string {
  return [
    `GitHub profile checklist for @${scan.profile.login}`,
    "",
    ...scan.checklist.map((i) => `- [${done.has(i.id) ? "x" : " "}] ${i.title}${i.items ? ` (${i.items.join(", ")})` : ""}`),
  ].join("\n");
}

export function reportMarkdown(scan: ScanResult): string {
  const { profile, score } = scan;
  const out: string[] = [
    `# GitHub Profile Doctor report: @${profile.login}`,
    "",
    `Scanned ${new Date(scan.scannedAt).toUTCString()}. Public data only.`,
    "",
    `## Health score: ${score.overall}/100 (${score.verdict})`,
    "",
    "| Category | Score |",
    "| --- | --- |",
    ...score.categories.map((c) => `| ${c.label} | ${c.available ? `${c.earned}/${c.max}` : "not enough data"} |`),
    "",
    "## Checks",
    "",
    ...score.categories.flatMap((c) => [
      `### ${c.label}`,
      ...c.checks.map((k) => `- ${k.ratio === null ? "n/a" : k.ratio >= 0.99 ? "pass" : k.ratio >= 0.5 ? "warning" : "fix"}: ${k.label}. ${k.detail}`),
      "",
    ]),
    "## Improvement plan",
    "",
    ...scan.checklist.map((i) => `- [ ] (${i.priority}) ${i.title}${i.items ? ` Affects: ${i.items.join(", ")}.` : ""}`),
    "",
    "## Repositories",
    "",
    "| Repository | Stars | Language | Health | Missing |",
    "| --- | --- | --- | --- | --- |",
    ...scan.repos.map((r) => `| ${r.name} | ${r.stars} | ${r.language ?? "-"} | ${r.health} | ${r.missing.join(", ") || "-"} |`),
    "",
    "The score reflects public profile presentation, not coding ability.",
  ];
  return out.join("\n");
}
