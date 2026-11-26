import Link from "next/link";
import { ScanForm } from "@/components/landing/scan-form";
import { Pulse } from "@/components/landing/pulse";
import type { ScanFailure } from "@/lib/types";

export function ReportSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8" role="status" aria-live="polite">
      <p className="text-lg font-medium">Scanning public profile…</p>
      <p className="mt-1 text-sm text-muted">Reading the profile, repositories and READMEs from GitHub.</p>
      <Pulse scanning className="mt-6 h-10 w-full max-w-2xl" />
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="skeleton h-32 rounded-[14px]" />)}
      </div>
    </div>
  );
}

const TITLES: Record<ScanFailure["code"], string> = {
  invalid: "That username isn't valid",
  not_found: "User not found",
  rate_limit: "GitHub rate limit reached",
  network: "Couldn't reach GitHub",
  repos_failed: "Couldn't load repositories",
  unknown: "The scan didn't finish",
};

export function ErrorPanel({ error, username }: { error: ScanFailure; username?: string }) {
  let hint = "Check the spelling and try again.";
  if (error.code === "rate_limit") {
    const at = error.resetAt ? new Date(error.resetAt).toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) : null;
    hint = `Unauthenticated requests are limited to 60 an hour.${at ? ` The limit resets at ${at} UTC.` : ""} If you host this app, set GITHUB_TOKEN on the server for a higher limit.`;
  } else if (error.code === "network" || error.code === "repos_failed" || error.code === "unknown") {
    hint = "This is usually temporary. Try again in a moment.";
  } else if (error.code === "not_found") {
    hint = `There's no GitHub account named “${username ?? ""}”. Check the spelling, or paste the full profile URL.`;
  }
  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-20 sm:px-8">
      <h1 className="text-3xl font-semibold tracking-tight">{TITLES[error.code]}</h1>
      <p className="mt-3 text-muted">{error.message}</p>
      <p className="mt-1 text-muted">{hint}</p>
      <div className="mt-8"><ScanForm initial={username} compact /></div>
      <Link href="/" className="text-sm text-muted underline underline-offset-4 hover:text-ink">Back to start</Link>
    </div>
  );
}
