import type { Metadata } from "next";
import Link from "next/link";

// Next.js adds noindex to this page itself.
export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
        Page not found
      </h1>
      <p className="mt-2 text-muted">This quiz or page does not exist.</p>
      <Link
        href="/"
        className="mt-4 inline-flex min-h-11 items-center underline underline-offset-4"
      >
        Back to quiz events
      </Link>
    </>
  );
}
