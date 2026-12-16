import type { MovieTitles } from "@/types";

interface MovieTitleProps {
  /** Titles from TMDB, or null to show the stored title instead. */
  titles: MovieTitles | null;
  fallback: string;
  headingLevel?: "h3" | "h4";
}

/** The Russian title, with the original on its own line in brackets. */
export function MovieTitle({
  titles,
  fallback,
  headingLevel: Heading = "h3",
}: MovieTitleProps) {
  if (!titles) {
    return <Heading className="font-semibold wrap-break-word">{fallback}</Heading>;
  }
  const { title, originalTitle, originalLanguage } = titles;
  return (
    <Heading className="font-semibold wrap-break-word">
      <span lang="ru">{title}</span>
      {/* Keeps the two titles apart for screen readers. */}
      {originalTitle ? " " : null}
      {originalTitle ? (
        <span
          lang={originalLanguage ?? undefined}
          className="block text-sm font-normal text-muted"
        >
          ({originalTitle})
        </span>
      ) : null}
    </Heading>
  );
}
