"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { parseUsername } from "@/lib/username";

export function CompareForm({ a = "", b = "" }: { a?: string; b?: string }) {
  const router = useRouter();
  const [va, setVa] = useState(a);
  const [vb, setVb] = useState(b);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const ida = useId();
  const idb = useId();
  const errId = useId();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const pa = parseUsername(va);
    const pb = parseUsername(vb);
    if (!pa.ok) return setError(`First profile: ${pa.message}`);
    if (!pb.ok) return setError(`Second profile: ${pb.message}`);
    if (pa.username.toLowerCase() === pb.username.toLowerCase()) return setError("Pick two different profiles to compare.");
    setError(null);
    start(() => router.push(`/compare?a=${pa.username}&b=${pb.username}`));
  }

  const field = "h-11 w-full rounded-[10px] border border-line bg-surface px-3 font-mono text-base text-ink placeholder:text-muted/70 focus:border-accent/60 focus:outline-none";
  return (
    <form onSubmit={submit} noValidate>
      <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
        <div>
          <label htmlFor={ida} className="mb-1.5 block text-sm text-muted">First profile</label>
          <input id={ida} value={va} onChange={(e) => setVa(e.target.value)} placeholder="username or URL" autoComplete="off" autoCapitalize="none" spellCheck={false} aria-describedby={error ? errId : undefined} className={field} />
        </div>
        <div>
          <label htmlFor={idb} className="mb-1.5 block text-sm text-muted">Second profile</label>
          <input id={idb} value={vb} onChange={(e) => setVb(e.target.value)} placeholder="username or URL" autoComplete="off" autoCapitalize="none" spellCheck={false} aria-describedby={error ? errId : undefined} className={field} />
        </div>
        <Button type="submit" variant="primary" size="lg" disabled={pending}>{pending ? "Comparing…" : "Compare"}</Button>
      </div>
      <p id={errId} role="alert" className="mt-2 min-h-5 text-sm text-bad">{error}</p>
    </form>
  );
}
