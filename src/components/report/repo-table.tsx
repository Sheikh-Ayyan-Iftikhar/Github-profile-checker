"use client";

import { Star } from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import type { RepoAudit } from "@/lib/types";
import { timeAgo } from "@/lib/utils";

type SortKey = "stars" | "updated" | "health" | "name";

export function RepoTable({ repos }: { repos: RepoAudit[] }) {
  const [sort, setSort] = useState<SortKey>("stars");
  const rows = useMemo(() => {
    const copy = [...repos];
    copy.sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "health") return b.health - a.health || b.stars - a.stars;
      if (sort === "updated") return (b.pushedAt ?? "").localeCompare(a.pushedAt ?? "");
      return b.stars - a.stars || (b.pushedAt ?? "").localeCompare(a.pushedAt ?? "");
    });
    return copy;
  }, [repos, sort]);

  if (repos.length === 0) {
    return (
      <div className="rounded-[14px] border border-line bg-surface p-5 text-sm">
        <p className="font-medium">No original public repositories to audit.</p>
        <p className="mt-1 text-muted">Forks aren&apos;t scored. Publish a project and rescan to see repository findings.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-end gap-2 text-sm">
        <label htmlFor="repo-sort" className="text-muted">Sort by</label>
        <select id="repo-sort" value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="h-9 rounded-[10px] border border-line bg-surface-2 px-3 text-ink">
          <option value="stars">Stars</option>
          <option value="updated">Recently updated</option>
          <option value="health">Repository health</option>
          <option value="name">Name</option>
        </select>
      </div>
      <div className="overflow-x-auto rounded-[14px] border border-line">
        <table className="w-full min-w-[820px] text-left text-sm">
          <caption className="sr-only">Repository audit</caption>
          <thead className="bg-surface text-muted">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Repository</th>
              <th scope="col" className="px-3 py-3 font-medium">Stars</th>
              <th scope="col" className="px-3 py-3 font-medium">Language</th>
              <th scope="col" className="px-3 py-3 font-medium">Health</th>
              <th scope="col" className="px-3 py-3 font-medium">Missing</th>
              <th scope="col" className="px-3 py-3 font-medium">Next step</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const tone = r.health >= 80 ? "bg-accent" : r.health >= 50 ? "bg-warn" : "bg-bad";
              return (
                <tr key={r.name} className="border-t border-line align-top">
                  <td className="max-w-[280px] px-4 py-3">
                    <a href={r.htmlUrl} target="_blank" rel="noreferrer" className="font-mono text-[13px] font-medium text-ink underline-offset-4 hover:text-accent hover:underline">{r.name}</a>
                    <p className="mt-0.5 line-clamp-2 text-muted">{r.description ?? "No description"}</p>
                    <p className="mt-1 text-xs text-muted">
                      Updated {timeAgo(r.pushedAt)}{r.archived ? " · Archived" : ""}{r.license ? ` · ${r.license}` : ""}{r.readmeStatus === "unchecked" ? " · README not checked" : ""}
                    </p>
                  </td>
                  <td className="px-3 py-3 tabular-nums"><span className="inline-flex items-center gap-1"><Star className="size-3.5 text-muted" aria-hidden="true" />{r.stars}</span></td>
                  <td className="px-3 py-3">{r.language ?? <span className="text-muted">None</span>}</td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-line" aria-hidden="true"><div className={`h-full ${tone}`} style={{ width: `${r.health}%` }} /></div>
                      <span className="tabular-nums">{r.health}</span>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-1">
                      {r.missing.length ? r.missing.map((m) => <Badge key={m} tone="warn">{m}</Badge>) : <Badge tone="good">Complete</Badge>}
                    </div>
                  </td>
                  <td className="max-w-[240px] px-3 py-3 text-muted">{r.suggestions[0] ?? "Looks good."}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-muted">Health is based on metadata (description, topics, license, README, recent activity). It says nothing about code quality.</p>
    </div>
  );
}
