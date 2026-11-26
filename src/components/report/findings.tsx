import { AlertTriangle, CheckCircle2, Lightbulb } from "lucide-react";
import type { Check } from "@/lib/types";

function Column({ title, icon, tone, items, empty }: { title: string; icon: React.ReactNode; tone: string; items: Check[]; empty: string }) {
  return (
    <div>
      <h3 className={`flex items-center gap-2 text-sm font-semibold ${tone}`}>
        {icon}
        {title} <span className="font-normal text-muted">({items.length})</span>
      </h3>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-muted">{empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {items.map((c) => (
            <li key={c.id} className="py-3 text-sm">
              <p className="font-medium">{c.label}</p>
              <p className="mt-0.5 text-muted">{c.detail}</p>
              {tone !== "text-accent" && c.tip && <p className="mt-1.5 text-ink/90">{c.tip}</p>}
              {tone !== "text-accent" && c.items?.length ? <p className="mt-1.5 text-xs text-muted">Affects: {c.items.join(", ")}</p> : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Findings({ checks }: { checks: Check[] }) {
  const read = checks.filter((c) => c.ratio !== null);
  const passed = read.filter((c) => (c.ratio ?? 0) >= 0.99);
  const warnings = read.filter((c) => (c.ratio ?? 0) >= 0.5 && (c.ratio ?? 0) < 0.99);
  const fixes = read.filter((c) => (c.ratio ?? 0) < 0.5);
  const skipped = checks.length - read.length;
  return (
    <>
      <div className="grid gap-8 lg:grid-cols-3">
        <Column title="Passed" tone="text-accent" icon={<CheckCircle2 className="size-4" aria-hidden="true" />} items={passed} empty="Nothing has fully passed yet." />
        <Column title="Warnings" tone="text-warn" icon={<AlertTriangle className="size-4" aria-hidden="true" />} items={warnings} empty="No partial results." />
        <Column title="Recommendations" tone="text-bad" icon={<Lightbulb className="size-4" aria-hidden="true" />} items={fixes} empty="No fixes needed." />
      </div>
      {skipped > 0 && <p className="mt-6 text-sm text-muted">{skipped} check{skipped === 1 ? " was" : "s were"} skipped because the data couldn&apos;t be read. They don&apos;t affect your score.</p>}
    </>
  );
}
