"use client";

import { Check, Copy, Download, FileJson } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { reportMarkdown, summaryText } from "@/lib/report";
import type { ScanResult } from "@/lib/types";

function download(name: string, mime: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function ShareActions({ scan }: { scan: ScanResult }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const login = scan.profile.login;

  async function copy() {
    try {
      await navigator.clipboard.writeText(summaryText(scan));
      setCopied(true);
      setFailed(false);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setFailed(true);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={copy}>{copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}{copied ? "Copied" : "Copy summary"}</Button>
        <Button onClick={() => download(`${login}-profile-audit.json`, "application/json", JSON.stringify(scan, null, 2))}><FileJson className="size-4" aria-hidden="true" />Export JSON</Button>
        <Button onClick={() => download(`${login}-profile-audit.md`, "text/markdown", reportMarkdown(scan))}><Download className="size-4" aria-hidden="true" />Download report</Button>
      </div>
      <p role="status" className="mt-2 min-h-5 text-sm text-bad">{failed ? "Couldn't access the clipboard. Use Download report instead." : ""}</p>
      <p className="mt-1 max-w-xl text-sm text-muted">Public report links aren&apos;t available yet. They need server-side storage, so they&apos;re planned as an optional future feature.</p>
    </div>
  );
}
