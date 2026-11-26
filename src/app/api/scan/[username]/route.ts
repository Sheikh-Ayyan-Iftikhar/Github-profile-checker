import { scanProfile } from "@/lib/scan";

const STATUS = { invalid: 400, not_found: 404, rate_limit: 429, network: 502, repos_failed: 502, unknown: 502 } as const;

export async function GET(_req: Request, ctx: { params: Promise<{ username: string }> }) {
  const { username } = await ctx.params;
  const outcome = await scanProfile(decodeURIComponent(username));
  if (outcome.ok) return Response.json(outcome.data);
  return Response.json({ error: outcome.error }, { status: STATUS[outcome.error.code] });
}
