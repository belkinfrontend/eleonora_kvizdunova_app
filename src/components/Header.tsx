import Image from "next/image";
import Link from "next/link";
import { UserMenu } from "@/components/UserMenu";

export function Header() {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-3 text-lg font-bold tracking-tight"
        >
          {/* Empty alt: the name is right next to it. */}
          <Image
            src="/logo.png"
            alt=""
            width={56}
            height={56}
            loading="eager"
            className="size-14"
          />
          Eleonora Kvizdunova
        </Link>
        <nav aria-label="Main">
          <ul role="list" className="flex flex-wrap items-center gap-x-6">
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
                href="/groups"
                className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
              >
                Groups
              </Link>
            </li>
            <UserMenu />
          </ul>
        </nav>
      </div>
    </header>
  );
}
