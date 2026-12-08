"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { updateProfile, type FormResult } from "@/app/account/actions";
import { Avatar } from "@/components/Avatar";
import { Field } from "@/components/FormField";
import {
  panel,
  primaryButton,
  secondaryButton,
} from "@/components/manage/styles";
import { refreshMe } from "@/lib/client-session";
import {
  AVATAR_STYLES,
  createAvatarSeed,
  getAvatarUrl,
  MAX_DISPLAY_NAME_LENGTH,
  type Avatar as AvatarValue,
} from "@/lib/users";

const initialResult: FormResult = { errors: {}, savedAt: null };

interface ProfileFormProps {
  displayName: string;
  avatar: AvatarValue;
}

export function ProfileForm({ displayName, avatar }: ProfileFormProps) {
  const [result, formAction, pending] = useActionState(
    updateProfile,
    initialResult,
  );
  const [name, setName] = useState(displayName);
  const [style, setStyle] = useState(avatar.style);
  const [seed, setSeed] = useState(avatar.seed);
  const formRef = useRef<HTMLFormElement>(null);
  const { errors, savedAt } = result;

  useEffect(() => {
    if (savedAt !== null) {
      // The header shows the new name and avatar.
      void refreshMe();
    }
  }, [savedAt]);

  useEffect(() => {
    if (!pending) {
      formRef.current
        ?.querySelector<HTMLElement>("[aria-invalid='true'], [data-form-error]")
        ?.focus();
    }
  }, [result, pending]);

  return (
    <form
      ref={formRef}
      action={formAction}
      noValidate
      aria-labelledby="profile-heading"
      className={`space-y-5 ${panel}`}
    >
      <h2 id="profile-heading" className="text-2xl font-semibold">
        Profile
      </h2>
      <div className="flex items-center gap-4">
        <Avatar src={getAvatarUrl({ style, seed })} size={96} />
        <p className="min-w-0 text-lg font-semibold wrap-break-word">
          {name || displayName}
        </p>
      </div>

      <Field
        name="displayName"
        label="Display name"
        autoComplete="nickname"
        value={name}
        onChange={setName}
        maxLength={200}
        hint={`Shown on this site. Up to ${MAX_DISPLAY_NAME_LENGTH} characters.`}
        error={errors.displayName}
      />

      <fieldset>
        <legend className="font-semibold">Avatar style</legend>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {AVATAR_STYLES.map((option) => (
            <label
              key={option.value}
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-line p-2 has-checked:border-accent has-checked:font-semibold"
            >
              <input
                type="radio"
                name="style"
                value={option.value}
                checked={style === option.value}
                onChange={() => setStyle(option.value)}
                className="size-4 accent-accent"
              />
              <Avatar src={getAvatarUrl({ style: option.value, seed })} size={40} />
              <span className="min-w-0 text-sm">{option.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <input type="hidden" name="seed" value={seed} />

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => setSeed(createAvatarSeed())}
          className={secondaryButton}
        >
          Other variant
        </button>
        <button
          type="submit"
          aria-disabled={pending}
          className={`${primaryButton} aria-disabled:opacity-60`}
        >
          {pending ? "Saving…" : "Save profile"}
        </button>
      </div>

      {errors.form ? (
        <p
          role="alert"
          tabIndex={-1}
          data-form-error
          className="border-l-4 border-accent pl-4"
        >
          {errors.form}
        </p>
      ) : null}
      <p role="status" className="text-muted">
        {savedAt !== null && !pending ? "Profile saved." : ""}
      </p>
    </form>
  );
}
