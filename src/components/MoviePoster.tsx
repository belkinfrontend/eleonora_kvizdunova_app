import Image from "next/image";

interface MoviePosterProps {
  src: string | null;
  /** Empty when the movie title is already next to the poster. */
  alt: string;
  sizes: string;
  /** Small thumbnail: no placeholder caption and no image optimization. */
  thumbnail?: boolean;
}

export function MoviePoster({
  src,
  alt,
  sizes,
  thumbnail = false,
}: MoviePosterProps) {
  return (
    <div className="relative aspect-2/3 bg-placeholder">
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          unoptimized={thumbnail}
          className="object-cover"
        />
      ) : (
        <div
          aria-hidden="true"
          className="flex h-full flex-col items-center justify-center gap-2 text-sm text-muted"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className={thumbnail ? "size-6" : "size-10"}
          >
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <path d="M7.5 4v16M16.5 4v16M3 9.3h4.5M3 14.7h4.5M16.5 9.3H21M16.5 14.7H21" />
          </svg>
          {thumbnail ? null : "No poster"}
        </div>
      )}
    </div>
  );
}
