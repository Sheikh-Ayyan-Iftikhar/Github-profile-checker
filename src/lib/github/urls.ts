const BLOCKED_HOST = /^(localhost|.*\.local|.*\.internal|.*\.localhost)$/i;

function isPrivateIp(host: string): boolean {
  if (host.startsWith("[")) return true; // IPv6 literals: skip
  const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224;
}

/** Returns a URL only for public http(s) addresses on default ports. */
export function toPublicUrl(raw: string): URL | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.port && url.port !== "80" && url.port !== "443") return null;
  if (url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  if (!host.includes(".") || BLOCKED_HOST.test(host) || isPrivateIp(host)) return null;
  return url;
}

type Probe = "ok" | "broken" | "unknown";

async function probe(url: URL): Promise<Probe> {
  const attempt = async (method: "HEAD" | "GET"): Promise<Probe> => {
    try {
      const res = await fetch(url, {
        method,
        redirect: "manual",
        signal: AbortSignal.timeout(4000),
        headers: { "user-agent": "github-profile-doctor/0.1 (link check)" },
      });
      if (method === "HEAD" && (res.status === 405 || res.status === 501)) return "unknown";
      if (res.status === 404 || res.status === 410) return "broken";
      return "ok"; // 3xx, 401, 403 and 429 are treated as alive: sites often block bots.
    } catch (e) {
      if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) return "unknown";
      return "broken";
    }
  };
  const first = await attempt("HEAD");
  return first === "unknown" ? attempt("GET") : first;
}

/** Checks up to `limit` public URLs in parallel. Unreachable-by-policy URLs are skipped, not reported. */
export async function checkUrls(urls: string[], limit = 10) {
  const targets = urls.map((u) => ({ raw: u, url: toPublicUrl(u) })).filter((t): t is { raw: string; url: URL } => t.url !== null).slice(0, limit);
  const results = await Promise.all(targets.map(async (t) => ({ raw: t.raw, result: await probe(t.url) })));
  const checked = results.filter((r) => r.result !== "unknown");
  return { checked: checked.length, broken: checked.filter((r) => r.result === "broken").map((r) => r.raw) };
}
