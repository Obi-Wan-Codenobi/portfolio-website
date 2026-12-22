const MAX_SLUG = 120;
const MAX_DESTINATION = 2048;

export function parseDestination(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > MAX_DESTINATION) return null;
  const candidate = /^[a-z][a-z\d+.-]*:/i.test(trimmed) && !/^[^/]+:\d+/.test(trimmed) ? trimmed : `https://${trimmed}`;
  if (!URL.canParse(candidate)) return null;
  const url = new URL(candidate);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return null;
  if (!url.hostname.includes(".") && url.hostname !== "localhost") return null;
  return url.href;
}

export function cleanSlug(input: string): string {
  return input
    .trim()
    .replace(/[^\w.~/-]+/g, "-")
    .split("/")
    .map((part) => part.replace(/^[-.]+|[-.]+$/g, ""))
    .filter(Boolean)
    .join("/")
    .slice(0, MAX_SLUG)
    .replace(/[/.-]+$/, "");
}

export function suggestSlug(destination: string): string {
  const { hostname, pathname } = new URL(destination);
  let path = pathname;
  try {
    path = decodeURIComponent(pathname);
  } catch {}
  return cleanSlug(`${hostname.replace(/^www\./, "")}${path}`);
}

export const numberedSlug = (slug: string, attempt: number) => (attempt === 1 ? slug : `${slug}-${attempt}`);
