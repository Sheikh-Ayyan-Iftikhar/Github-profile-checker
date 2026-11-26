import { cn } from "@/lib/utils";

const tones = {
  neutral: "border-line text-muted",
  good: "border-accent/30 text-accent",
  warn: "border-warn/30 text-warn",
  bad: "border-bad/30 text-bad",
} as const;

export function Badge({ tone = "neutral", className, children }: { tone?: keyof typeof tones; className?: string; children: React.ReactNode }) {
  return <span className={cn("inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium", tones[tone], className)}>{children}</span>;
}
