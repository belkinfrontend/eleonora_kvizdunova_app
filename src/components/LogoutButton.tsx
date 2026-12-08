"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { logOut } from "@/app/login/actions";
import { secondaryButton } from "@/components/manage/styles";
import { refreshMe } from "@/lib/client-session";

export function LogoutButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleClick() {
    if (pending) {
      return;
    }
    startTransition(async () => {
      await logOut();
      await refreshMe();
      router.push("/");
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-disabled={pending}
      className={`${secondaryButton} aria-disabled:opacity-60`}
    >
      {pending ? "Logging out…" : "Log out"}
    </button>
  );
}
