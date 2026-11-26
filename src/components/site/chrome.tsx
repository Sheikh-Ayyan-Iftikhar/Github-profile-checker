import { Activity } from "lucide-react";
import Link from "next/link";
import pkg from "../../../package.json";

const REPO_URL = process.env.NEXT_PUBLIC_REPO_URL;

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <Activity className="size-4 text-accent" aria-hidden="true" />
          Profile Doctor
        </Link>
        <nav aria-label="Main" className="flex items-center gap-5 text-sm text-muted">
          <Link href="/compare" className="hover:text-ink">Compare</Link>
          {REPO_URL ? (
            <a href={REPO_URL} className="hover:text-ink">Source on GitHub</a>
          ) : (
            <span className="hidden sm:inline">Open source, MIT</span>
          )}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto grid w-full max-w-6xl gap-6 px-5 py-10 text-sm text-muted sm:grid-cols-3 sm:px-8">
        <div>
          <p className="font-medium text-ink">GitHub Profile Doctor</p>
          <p className="mt-1">Version {pkg.version}</p>
        </div>
        <div>
          <p>Open source under the MIT license.</p>
          <p className="mt-1">
            {REPO_URL ? (
              <a href={REPO_URL} className="text-ink underline underline-offset-4 hover:text-accent">
                Repository
              </a>
            ) : (
              "Repository link coming soon."
            )}
          </p>
        </div>
        <p>
          Privacy: only public GitHub data is read. Nothing is stored on a server; checklist progress stays in your browser.
        </p>
      </div>
    </footer>
  );
}
