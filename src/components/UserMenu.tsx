"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Avatar } from "@/components/Avatar";
import { refreshMe, useMe } from "@/lib/client-session";

const navLink =
  "inline-flex min-h-11 items-center gap-2 underline-offset-4 hover:underline";

/** Header links that depend on who is logged in. */
export function UserMenu() {
  const me = useMe();
  const pathname = usePathname();

  // Logging in or out ends on another page, so check again on every page.
  useEffect(() => {
    void refreshMe();
  }, [pathname]);

  if (me.type === "loading") {
    return null;
  }

  if (me.type !== "user") {
    const isAuthPage = pathname === "/login" || pathname === "/signup";
    const query = isAuthPage ? "" : `?${new URLSearchParams({ next: pathname })}`;
    return (
      <>
        <li>
          <Link href={`/login${query}`} className={navLink}>
            Log in
          </Link>
        </li>
        <li>
          <Link href={`/signup${query}`} className={navLink}>
            Sign up
          </Link>
        </li>
      </>
    );
  }

  const { user } = me;
  return (
    <>
      {user.isAdmin ? (
        <li>
          <Link href="/manage" className={navLink}>
            Manage movies
          </Link>
        </li>
      ) : null}
      <li>
        <Link
          href="/account"
          aria-current={pathname === "/account" ? "page" : undefined}
          className={navLink}
        >
          <Avatar src={user.avatarUrl} size={32} />
          <span className="sr-only">Your account: </span>
          <span className="max-w-40 truncate">{user.displayName}</span>
        </Link>
      </li>
    </>
  );
}
