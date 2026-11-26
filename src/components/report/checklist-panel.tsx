"use client";

import { Check, Copy, RotateCcw } from "lucide-react";
import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { checklistText } from "@/lib/report";
import type { ScanResult } from "@/lib/types";
import { cn } from "@/lib/utils";

const EVENT = "gpd-checklist";
const memory = new Map<string, string>(); // used if localStorage is blocked

function read(key: string): string {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return memory.get(key) ?? "";
  }
}
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    memory.set(key, value);
  }
  window.dispatchEvent(new Event(EVENT));
}
function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

const PRIORITY = { high: "text-bad", medium: "text-warn", low: "text-muted" } as const;

export function ChecklistPanel({ scan }: { scan: ScanResult }) {
  const key = `gpd:checklist:${scan.profile.login.toLowerCase()}`;
  const raw = useSyncExternalStore(subscribe, () => read(key), () => "");
  const done = useMemo(() => new Set(raw ? raw.split(",") : []), [raw]);
  const [copied, setCopied] = useState(false);

  const total = scan.checklist.length;
  const count = scan.checklist.filter((i) => done.has(i.id)).length;

  const toggle = useCallback((id: string) => {
    const next = new Set(done);
    if (next.has(id)) next.delete(id); else next.add(id);
    write(key, [...next].join(","));
  }, [done, key]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(checklistText(scan, done));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  }

  if (total === 0) {
    return <p className="rounded-[14px] border border-line bg-surface p-5 text-sm">Nothing left to fix from the checks we could run. Rescan after your next changes.</p>;
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-48 flex-1 items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={count} aria-label="Checklist progress">
            <div className="h-full bg-accent transition-[width]" style={{ width: `${(count / total) * 100}%` }} />
          </div>
          <span className="text-sm tabular-nums text-muted" aria-live="polite">{count} of {total} done</span>
        </div>
        <Button size="sm" onClick={copy}>{copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}{copied ? "Copied" : "Copy checklist"}</Button>
        <Button size="sm" variant="ghost" onClick={() => write(key, "")} disabled={count === 0}><RotateCcw className="size-4" aria-hidden="true" />Reset</Button>
      </div>
      <ul className="mt-4 border-t border-line">
        {scan.checklist.map((item) => {
          const checked = done.has(item.id);
          const id = `task-${item.id}`;
          return (
            <li key={item.id} className="border-b border-line">
              <label htmlFor={id} className="flex cursor-pointer items-start gap-3 py-3.5">
                <input id={id} type="checkbox" checked={checked} onChange={() => toggle(item.id)} className="mt-1 size-4 shrink-0 accent-[#6ee7a8]" />
                <span className="text-sm">
                  <span className={cn("block font-medium", checked && "text-muted line-through")}>{item.title}</span>
                  <span className="mt-0.5 block text-muted">{item.detail}</span>
                  {item.items && <span className="mt-0.5 block text-xs text-muted">Affects: {item.items.join(", ")}</span>}
                  <span className={cn("mt-1 block text-xs font-medium", PRIORITY[item.priority])}>{item.priority[0].toUpperCase() + item.priority.slice(1)} priority</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-muted">Progress is saved in this browser only. No tokens or personal data are stored.</p>
    </div>
  );
}
