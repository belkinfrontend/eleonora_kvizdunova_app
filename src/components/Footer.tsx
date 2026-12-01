import Image from "next/image";

export function Footer() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-6 text-sm text-muted sm:px-6">
        <h2 className="font-semibold text-foreground">Credits</h2>
        <a
          href="https://www.themoviedb.org"
          className="mt-1 inline-flex min-h-11 items-center"
        >
          {/* Official logo: TMDB does not allow modifying it. */}
          <Image
            src="/tmdb-logo.svg"
            alt="The Movie Database (TMDB)"
            width={273}
            height={36}
            className="h-3 w-auto"
          />
        </a>
        <p className="max-w-prose">
          This application uses TMDB and the TMDB APIs but is not endorsed,
          certified, or otherwise approved by TMDB.
        </p>
      </div>
    </footer>
  );
}
