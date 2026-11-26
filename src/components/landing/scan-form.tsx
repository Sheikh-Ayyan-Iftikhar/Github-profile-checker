"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { parseUsername } from "@/lib/username";
import { Pulse } from "./pulse";

export function ScanForm({ initial = "", compact = false }: { initial?: string; compact?: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputId = useId();
  const errorId = useId();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = parseUsername(value);
    if (!parsed.ok) {
      setError(parsed.message);
      return;
    }
    setError(null);
    startTransition(() => router.push(`/report/${parsed.username}`));
  }

  return (
    <div>
      <form onSubmit={onSubmit} noValidate className="w-full">
        <label htmlFor={inputId} className="sr-only">
          GitHub username or profile URL
        </label>
        <div className="flex flex-col gap-2 rounded-[14px] border border-line bg-surface p-2 focus-within:border-accent/60 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-2 px-3">
            <span aria-hidden="true" className="hidden font-mono text-sm text-muted sm:inline">
              github.com/
            </span>
            <input
              id={inputId}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="username or profile URL"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              className="h-11 w-full min-w-0 bg-transparent font-mono text-base text-ink placeholder:text-muted/70 focus:outline-none"
            />
          </div>
          <Button type="submit" variant="primary" size="lg" disabled={pending} className="sm:w-auto">
            {pending ? "Scanning…" : "Scan profile"}
          </Button>
        </div>
        <p id={errorId} role="alert" className="mt-2 min-h-5 text-sm text-bad">
          {error}
        </p>
      </form>
      {!compact && <Pulse scanning={pending} className="mt-3 h-10 w-full" />}
    </div>
  );
}
