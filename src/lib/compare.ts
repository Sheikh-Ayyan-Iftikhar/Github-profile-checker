import type { Check, ScanResult } from "./types";

export type Side = "a" | "b";
export type Leader = Side | "tie" | null;

export interface CategoryDelta { id: string; label: string; max: number; a: number | null; b: number | null; leader: Leader }
export interface StatRow { label: string; a: string; b: string; leader: Leader }
export interface Gap { side: Side; label: string; tip: string; theirs: string; yours: string }
export interface Comparison {
  overall: { a: number; b: number; leader: Leader; diff: number };
  sameBasis: boolean;
  categories: CategoryDelta[];
  stats: StatRow[];
  gaps: Gap[];
}

const lead = (a: number | null, b: number | null): Leader => (a === null || b === null ? null : a === b ? "tie" : a > b ? "a" : "b");
const stars = (s: ScanResult) => s.repos.reduce((n, r) => n + r.stars, 0);
const topLang = (s: ScanResult) => {
  const counts = new Map<string, number>();
  for (const r of s.repos) if (r.language) counts.set(r.language, (counts.get(r.language) ?? 0) + 1);
  return [...counts.entries()].sort((x, y) => y[1] - x[1]).slice(0, 3).map(([l]) => l).join(", ") || "None";
};
const allChecks = (s: ScanResult) => s.score.categories.flatMap((c) => c.checks);

export function compareScans(a: ScanResult, b: ScanResult): Comparison {
  const categories: CategoryDelta[] = a.score.categories.map((ca, i) => {
    const cb = b.score.categories[i];
    const av = ca.available ? ca.earned : null;
    const bv = cb.available ? cb.earned : null;
    return { id: ca.id, label: ca.label, max: ca.max, a: av, b: bv, leader: lead(av, bv) };
  });

  const num = (label: string, x: number, y: number): StatRow => ({ label, a: x.toLocaleString(), b: y.toLocaleString(), leader: lead(x, y) });
  const stats: StatRow[] = [
    num("Original repositories", a.totals.originals, b.totals.originals),
    num("Total stars", stars(a), stars(b)),
    num("Followers", a.profile.followers, b.profile.followers),
    { label: "Top languages", a: topLang(a), b: topLang(b), leader: null },
  ];

  const gaps: Gap[] = [];
  const collect = (side: Side, mine: Check[], theirs: Check[]) => {
    const found = mine
      .map((m) => ({ m, t: theirs.find((t) => t.id === m.id) }))
      .filter((x): x is { m: Check; t: Check } => Boolean(x.t) && x.m.ratio !== null && x.t!.ratio !== null && (x.t!.ratio as number) - (x.m.ratio as number) >= 0.5 && Boolean(x.m.tip))
      .sort((p, q) => q.m.weight - p.m.weight)
      .slice(0, 4);
    for (const { m, t } of found) gaps.push({ side, label: m.label, tip: m.tip as string, yours: m.detail, theirs: t.detail });
  };
  collect("a", allChecks(a), allChecks(b));
  collect("b", allChecks(b), allChecks(a));

  return {
    overall: { a: a.score.overall, b: b.score.overall, leader: lead(a.score.overall, b.score.overall), diff: Math.abs(a.score.overall - b.score.overall) },
    sameBasis: a.score.basis === b.score.basis,
    categories,
    stats,
    gaps,
  };
}
