// Site-wide facts for metadata: name, address and text helpers.

export const SITE_NAME = "Eleonora Kvizdunova";
export const SITE_DESCRIPTION =
  "Movies from our team's movie quizzes, with Russian titles and posters. Mark what you have watched and find films nobody in your group has seen.";

/**
 * The public address of the site, used for absolute links in previews,
 * canonical URLs and the sitemap. SITE_URL wins; on Vercel the production
 * domain is used, so previews of preview deployments point to production.
 */
export function getSiteUrl(env: Record<string, string | undefined> = process.env): URL {
  const candidates = [
    env.SITE_URL,
    env.VERCEL_PROJECT_PRODUCTION_URL &&
      `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`,
  ];
  for (const candidate of candidates) {
    const url = candidate ? parseHttpUrl(candidate.trim()) : null;
    if (url) {
      return url;
    }
  }
  return new URL("http://localhost:3000");
}

function parseHttpUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:"
      ? new URL(url.origin + url.pathname.replace(/\/+$/, "") + "/")
      : null;
  } catch {
    return null;
  }
}

/** Shortens text for a meta description without cutting a word in half. */
export function truncate(text: string, maxLength = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) {
    return clean;
  }
  const cut = clean.slice(0, maxLength - 1);
  const lastSpace = cut.lastIndexOf(" ");
  const base = lastSpace > maxLength / 2 ? cut.slice(0, lastSpace) : cut;
  return `${base.replace(/[\s,.;:–-]+$/, "")}…`;
}

/** "A, B, C and 3 more" */
export function listTitles(titles: string[], shown = 3): string {
  if (titles.length <= shown) {
    return titles.length <= 1
      ? (titles[0] ?? "")
      : `${titles.slice(0, -1).join(", ")} and ${titles.at(-1)}`;
  }
  return `${titles.slice(0, shown).join(", ")} and ${titles.length - shown} more`;
}
