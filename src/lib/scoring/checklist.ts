import type { Check, ChecklistItem } from "../types";

export function buildChecklist(checks: Check[], limit = 12): ChecklistItem[] {
  return checks
    .filter((c) => c.ratio !== null && c.ratio < 0.99 && c.tip)
    .map((c) => ({ check: c, lost: c.weight * (1 - (c.ratio ?? 0)) }))
    .sort((a, b) => b.lost - a.lost)
    .slice(0, limit)
    .map(({ check, lost }) => ({
      id: check.id,
      title: check.tip as string,
      detail: check.detail,
      priority: lost >= 3 ? "high" : lost >= 1.5 ? "medium" : "low",
      category: check.category,
      items: check.items?.length ? check.items : undefined,
    }));
}
