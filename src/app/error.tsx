"use client";

import { primaryButton } from "@/components/manage/styles";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
        Something went wrong
      </h1>
      <p className="mt-2 text-muted">
        The page could not be loaded. Try again in a moment.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className={`mt-4 ${primaryButton}`}
      >
        Try again
      </button>
    </>
  );
}
