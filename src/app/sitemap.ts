import type { MetadataRoute } from "next";
import { listGroups } from "@/lib/group-store";
import { getGames } from "@/lib/games";
import { getSiteUrl } from "@/lib/site";

export const revalidate = 86400;

/** Public pages only: login, account and admin pages stay out. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const url = (path: string) => new URL(path.replace(/^\//, ""), base).href;
  const [games, groups] = await Promise.all([getGames(), listGroups()]);

  return [
    { url: url("/"), changeFrequency: "weekly", priority: 1 },
    ...games.map((game) => ({
      url: url(`/games/${game.id}`),
      lastModified: new Date(game.date),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    { url: url("/groups"), changeFrequency: "weekly", priority: 0.5 },
    ...groups.map((group) => ({
      url: url(`/groups/${group._id}`),
      lastModified: group.createdAt,
      changeFrequency: "monthly" as const,
      priority: 0.4,
    })),
  ];
}
