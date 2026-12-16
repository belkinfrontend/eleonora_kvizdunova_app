import type { Metadata } from "next";
import { SITE_NAME, truncate } from "@/lib/site";

interface PageMetadataOptions {
  title: string;
  description: string;
  /** The page's own path, for the canonical URL and og:url. */
  path: string;
  /** Shows the title without the " | site name" ending (the home page). */
  absoluteTitle?: boolean;
}

/**
 * Metadata for a public page. A page's openGraph replaces the layout's
 * entirely, so the shared fields are repeated here.
 */
export function publicPage({
  title,
  description,
  path,
  absoluteTitle = false,
}: PageMetadataOptions): Metadata {
  const text = truncate(description);
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description: text,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en_US",
      title,
      description: text,
      url: path,
      // The site-wide image; a segment's own opengraph-image file wins.
      images: [DEFAULT_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: text,
      images: [DEFAULT_IMAGE],
    },
  };
}

const DEFAULT_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  type: "image/png",
  alt: `${SITE_NAME}: movies from our team's movie quizzes`,
};

/** Pages that are personal or only a form: kept out of search results. */
export function privatePage(title: string): Metadata {
  return { title, robots: { index: false, follow: true } };
}
