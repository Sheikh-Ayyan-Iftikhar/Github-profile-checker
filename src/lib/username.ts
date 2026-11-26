import { z } from "zod";

const usernameSchema = z
  .string()
  .regex(
    /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i,
    "GitHub usernames use letters, numbers and single hyphens, up to 39 characters.",
  );

export type ParsedUsername =
  | { ok: true; username: string }
  | { ok: false; message: string };

/** Accepts `octocat`, `@octocat`, `github.com/octocat`, or a full profile/repo URL. */
export function parseUsername(input: string): ParsedUsername {
  const value = input.trim();
  if (!value) {
    return { ok: false, message: "Enter a GitHub username or profile URL." };
  }

  let candidate = value.replace(/^@/, "");

  if (/[/.]/.test(candidate) || /^https?:/i.test(candidate)) {
    let url: URL;
    try {
      url = new URL(/^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`);
    } catch {
      return { ok: false, message: "That doesn't look like a GitHub profile URL." };
    }
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (host !== "github.com") {
      return { ok: false, message: "That doesn't look like a GitHub profile URL." };
    }
    candidate = url.pathname.split("/").filter(Boolean)[0] ?? "";
    if (!candidate) {
      return { ok: false, message: "Add your username after github.com/." };
    }
  }

  const parsed = usernameSchema.safeParse(candidate);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid username." };
  }
  return { ok: true, username: parsed.data };
}
