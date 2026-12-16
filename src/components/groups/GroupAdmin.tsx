"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Avatar } from "@/components/Avatar";
import { Field } from "@/components/FormField";
import {
  createGroup,
  removeMember,
  type CreateGroupState,
} from "@/app/groups/actions";
import { panel, primaryButton, secondaryButton } from "@/components/manage/styles";
import {
  MAX_GROUP_DESCRIPTION_LENGTH,
  MAX_GROUP_NAME_LENGTH,
} from "@/lib/groups";

export interface AdminGroup {
  id: string;
  name: string;
  members: { id: string; displayName: string; username: string; avatarUrl: string }[];
}

const initialState: CreateGroupState = { errors: {}, created: null };

/** Creating groups and removing members, in /manage. */
export function GroupAdmin({ groups }: { groups: AdminGroup[] }) {
  return (
    <section aria-labelledby="groups-heading" className="mt-12">
      <h2 id="groups-heading" className="text-2xl font-semibold">
        Groups
      </h2>
      <div className="mt-4 space-y-4">
        <NewGroupForm />
        {groups.length === 0 ? (
          <p>There are no groups yet.</p>
        ) : (
          groups.map((group) => <GroupMembersPanel key={group.id} group={group} />)
        )}
      </div>
    </section>
  );
}

function NewGroupForm() {
  const [state, formAction, pending] = useActionState(createGroup, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.created) {
      formRef.current?.reset();
    }
    const firstError = ["name", "description"].find((name) => state.errors[name]);
    if (firstError) {
      document.getElementById(`group-${firstError}`)?.focus();
    }
  }, [state]);

  return (
    <details className={panel} open={Object.keys(state.errors).length > 0}>
      <summary className="cursor-pointer py-2.5 font-semibold">
        Create a new group
      </summary>
      <form ref={formRef} action={formAction} noValidate className="mt-3 space-y-4">
        <Field
          id="group-name"
          name="name"
          label="Name (required)"
          hint={`Up to ${MAX_GROUP_NAME_LENGTH} characters.`}
          error={state.errors.name}
          autoComplete="off"
        />
        <Field
          id="group-description"
          name="description"
          label="Description (optional)"
          hint={`Up to ${MAX_GROUP_DESCRIPTION_LENGTH} characters.`}
          error={state.errors.description}
          required={false}
          autoComplete="off"
        />
        <button type="submit" aria-disabled={pending} className={primaryButton}>
          {pending ? "Creating…" : "Create group"}
        </button>
        <p role="status" className="text-sm">
          {state.created ? (
            <>
              Created{" "}
              <Link
                href={`/groups/${state.created.id}`}
                className="underline underline-offset-4"
              >
                {state.created.name}
              </Link>
              .
            </>
          ) : null}
        </p>
        {state.errors.form ? (
          <p role="alert" className="text-accent">
            {state.errors.form}
          </p>
        ) : null}
      </form>
    </details>
  );
}

function GroupMembersPanel({ group }: { group: AdminGroup }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const headingId = `group-${group.id}-heading`;

  function remove(member: AdminGroup["members"][number]) {
    if (
      pending ||
      !window.confirm(`Remove ${member.displayName} from ${group.name}?`)
    ) {
      return;
    }
    startTransition(async () => {
      const result = await removeMember(group.id, member.id).catch(() => null);
      if (result?.type === "saved") {
        setMessage(`${member.displayName} was removed from ${group.name}.`);
        router.refresh();
      } else {
        setMessage("Not removed. Try again.");
      }
    });
  }

  return (
    <section aria-labelledby={headingId} className={panel}>
      <h3 id={headingId} className="text-lg font-semibold wrap-break-word">
        <Link href={`/groups/${group.id}`} className="underline underline-offset-4">
          {group.name}
        </Link>
      </h3>
      {group.members.length === 0 ? (
        <p className="mt-2 text-muted">No members yet.</p>
      ) : (
        <ul role="list" className="mt-3 divide-y divide-line">
          {group.members.map((member) => (
            <li
              key={member.id}
              className="flex flex-wrap items-center justify-between gap-3 py-2"
            >
              <span className="flex min-w-0 items-center gap-3">
                <Avatar src={member.avatarUrl} size={32} />
                <span className="min-w-0 wrap-break-word">
                  {member.displayName}{" "}
                  <span className="text-muted">@{member.username}</span>
                </span>
              </span>
              <button
                type="button"
                onClick={() => remove(member)}
                aria-disabled={pending}
                className={secondaryButton}
              >
                Remove<span className="sr-only"> {member.displayName}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="mt-2 text-sm">
        {message}
      </p>
    </section>
  );
}
