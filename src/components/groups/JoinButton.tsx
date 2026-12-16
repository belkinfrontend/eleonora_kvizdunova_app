"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { joinGroup, leaveGroup } from "@/app/groups/actions";
import { primaryButton, secondaryButton } from "@/components/manage/styles";
import { refreshCircle } from "@/lib/client-session";

interface JoinButtonProps {
  groupId: string;
  groupName: string;
  joined: boolean;
}

export function JoinButton({ groupId, groupName, joined }: JoinButtonProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick() {
    if (pending) {
      return;
    }
    setError(null);
    startTransition(async () => {
      const action = joined ? leaveGroup : joinGroup;
      const result = await action(groupId).catch(() => null);
      if (result?.type === "saved") {
        refreshCircle();
        router.refresh();
      } else if (result?.type === "loggedOut") {
        router.push(`/login?${new URLSearchParams({ next: pathname })}`);
      } else {
        setError("Not saved. Try again.");
      }
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleClick}
        aria-disabled={pending}
        className={`${joined ? secondaryButton : primaryButton} aria-disabled:opacity-60`}
      >
        {pending ? (joined ? "Leaving…" : "Joining…") : joined ? "Leave" : "Join"}
        <span className="sr-only"> {groupName}</span>
      </button>
      {error ? (
        <p role="alert" className="mt-1 text-sm text-accent">
          {error}
        </p>
      ) : null}
    </div>
  );
}
