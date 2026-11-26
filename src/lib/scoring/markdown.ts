const BADGE_HOST = /shields\.io|badgen\.net|forthebadge|badge\.fury|img\.shields|\/badge[/.?]/i;

export function stripCode(md: string): string {
  return md.replace(/```[\s\S]*?```/g, "").replace(/~~~[\s\S]*?~~~/g, "").replace(/<!--[\s\S]*?-->/g, "");
}

export function extractLinks(md: string): { links: string[]; images: string[] } {
  const text = stripCode(md);
  const images = new Set<string>();
  const links = new Set<string>();
  for (const m of text.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)/g)) images.add(m[1]);
  for (const m of text.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)) images.add(m[1]);
  for (const m of text.matchAll(/(?<!!)\[[^\]]*\]\(\s*<?([^)\s>]+)/g)) links.add(m[1]);
  for (const m of text.matchAll(/<a[^>]+href=["']([^"']+)["']/gi)) links.add(m[1]);
  return { links: [...links], images: [...images] };
}

export function countHeadings(md: string): number {
  const text = stripCode(md);
  const atx = text.match(/^\s{0,3}#{1,6}\s+\S/gm)?.length ?? 0;
  const html = text.match(/<h[1-6][\s>]/gi)?.length ?? 0;
  return atx + html;
}

export function headingTexts(md: string): string[] {
  const text = stripCode(md);
  const out: string[] = [];
  for (const m of text.matchAll(/^\s{0,3}#{1,6}\s+(.+)$/gm)) out.push(m[1]);
  for (const m of text.matchAll(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi)) out.push(m[1]);
  return out;
}

export function isBadge(url: string): boolean {
  return BADGE_HOST.test(url);
}

export function plainLength(md: string): number {
  return stripCode(md)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`|-]/g, "")
    .replace(/\s+/g, " ")
    .trim().length;
}
