import Link from "next/link";

export function Header() {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center text-lg font-bold tracking-tight"
        >
          CinemaQuiz Tracker
        </Link>
        <nav aria-label="Main">
          <ul role="list" className="flex flex-wrap gap-x-6">
            <li>
              <Link
                href="/"
                className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
              >
                Quiz events
              </Link>
            </li>
            <li>
              <Link
                href="/manage"
                className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
              >
                Manage movies
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
