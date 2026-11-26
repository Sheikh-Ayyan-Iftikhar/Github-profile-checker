import Link from "next/link";
import { ScoreRing } from "@/components/report/score-ring";
import { compareScans, type Leader, type Side } from "@/lib/compare";
import type { ScanResult } from "@/lib/types";
import { cn } from "@/lib/utils";

function Head({ scan }: { scan: ScanResult }) {
  const p = scan.profile;
  return (
    <div className="flex items-center gap-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={p.avatarUrl} alt="" width={56} height={56} className="size-14 rounded-full border border-line" />
      <div className="min-w-0">
        <p className="truncate font-semibold">{p.name ?? p.login}</p>
        <Link href={`/report/${p.login}`} className="font-mono text-sm text-muted underline-offset-4 hover:text-accent hover:underline">@{p.login}</Link>
      </div>
    </div>
  );
}

const win = (l: Leader, side: Side) => l === side;

function Bar({ value, max, leading }: { value: number | null; max: number; leading: boolean }) {
  if (value === null) return <span className="text-sm text-muted">Not enough data</span>;
  return (
    <div className="flex items-center gap-3">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <div className={cn("h-full", leading ? "bg-accent" : "bg-muted/60")} style={{ width: `${(value / max) * 100}%` }} />
      </div>
      <span className={cn("w-14 text-right text-sm tabular-nums", leading ? "font-semibold text-accent" : "text-muted")}>{value} / {max}</span>
    </div>
  );
}

export function CompareView({ a, b }: { a: ScanResult; b: ScanResult }) {
  const c = compareScans(a, b);
  const names = { a: a.profile.login, b: b.profile.login };
  const summary = c.overall.leader === "tie" ? "Both profiles have the same score." : `@${names[c.overall.leader as Side]} leads by ${c.overall.diff} point${c.overall.diff === 1 ? "" : "s"}.`;

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pb-8 sm:px-8">
      <section aria-label="Overall result" className="grid gap-8 border-t border-line py-10 md:grid-cols-2">
        {([["a", a], ["b", b]] as const).map(([side, scan]) => (
          <div key={side} className="flex items-center justify-between gap-4">
            <div>
              <Head scan={scan} />
              <p className="mt-3 text-sm text-muted">{scan.score.verdict}{win(c.overall.leader, side) ? " · Higher score" : ""}</p>
            </div>
            <ScoreRing score={scan.score.overall} size={112} />
          </div>
        ))}
      </section>
      <p className="-mt-4 mb-8 text-lg font-medium" role="status">{summary}</p>
      {!c.sameBasis && <p className="mb-8 max-w-2xl text-sm text-muted">The two scores rest on different amounts of readable data (for example, one profile has no original repositories), so each is out of the points that could be checked.</p>}

      <section aria-labelledby="cat-h" className="border-t border-line py-10">
        <h2 id="cat-h" className="text-xl font-semibold tracking-tight">Category by category</h2>
        <div className="mt-6 divide-y divide-line border-y border-line">
          {c.categories.map((cat) => (
            <div key={cat.id} className="grid gap-3 py-4 md:grid-cols-[200px_1fr_1fr] md:items-center md:gap-8">
              <p className="text-sm font-medium">{cat.label}</p>
              <div><p className="mb-1 text-xs text-muted md:sr-only">@{names.a}</p><Bar value={cat.a} max={cat.max} leading={win(cat.leader, "a")} /></div>
              <div><p className="mb-1 text-xs text-muted md:sr-only">@{names.b}</p><Bar value={cat.b} max={cat.max} leading={win(cat.leader, "b")} /></div>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="stats-h" className="border-t border-line py-10">
        <h2 id="stats-h" className="text-xl font-semibold tracking-tight">Profile numbers</h2>
        <p className="mt-2 text-sm text-muted">Context only. These don&apos;t affect the score.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="text-muted"><tr><th scope="col" className="py-2 pr-4 font-medium"><span className="sr-only">Measure</span></th><th scope="col" className="py-2 pr-4 font-medium">@{names.a}</th><th scope="col" className="py-2 font-medium">@{names.b}</th></tr></thead>
            <tbody>
              {c.stats.map((s) => (
                <tr key={s.label} className="border-t border-line">
                  <th scope="row" className="py-3 pr-4 font-medium">{s.label}</th>
                  <td className={cn("py-3 pr-4 tabular-nums", win(s.leader, "a") && "font-semibold text-accent")}>{s.a}</td>
                  <td className={cn("py-3 tabular-nums", win(s.leader, "b") && "font-semibold text-accent")}>{s.b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="gaps-h" className="border-t border-line py-10">
        <h2 id="gaps-h" className="text-xl font-semibold tracking-tight">What each can borrow from the other</h2>
        <div className="mt-6 grid gap-10 md:grid-cols-2">
          {(["a", "b"] as const).map((side) => {
            const mine = c.gaps.filter((g) => g.side === side);
            const other = side === "a" ? "b" : "a";
            return (
              <div key={side}>
                <h3 className="text-sm font-semibold">@{names[side]} can learn from @{names[other]}</h3>
                {mine.length === 0 ? <p className="mt-3 text-sm text-muted">No clear gaps. @{names[side]} matches or beats @{names[other]} on every check.</p> : (
                  <ul className="mt-3 divide-y divide-line border-y border-line">
                    {mine.map((g) => (
                      <li key={g.label} className="py-3 text-sm">
                        <p className="font-medium">{g.label}</p>
                        <p className="mt-0.5 text-muted">@{names[side]}: {g.yours}</p>
                        <p className="text-muted">@{names[other]}: {g.theirs}</p>
                        <p className="mt-1.5">{g.tip}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </section>
      <p className="text-xs text-muted">Scores measure how a profile is presented, not coding ability. Compare profiles at a similar career stage.</p>
    </div>
  );
}
