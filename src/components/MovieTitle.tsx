import type { MovieTitles } from "@/types";

interface MovieTitleProps {
  /** Titles from TMDB, or null to show the stored title instead. */
  titles: MovieTitles | null;
  fallback: string;
}

/** The Russian title, with the original on its own line in brackets. */
export function MovieTitle({ titles, fallback }: MovieTitleProps) {
  if (!titles) {
    return <h3 className="font-semibold wrap-break-word">{fallback}</h3>;
  }
  const { title, originalTitle, originalLanguage } = titles;
  return (
    <h3 className="font-semibold wrap-break-word">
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
    </h3>
  );
}
