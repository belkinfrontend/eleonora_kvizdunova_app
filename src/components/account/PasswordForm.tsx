"use client";

import { useActionState, useEffect, useRef } from "react";
import { changePassword, type FormResult } from "@/app/account/actions";
import { Field } from "@/components/FormField";
import { panel, primaryButton } from "@/components/manage/styles";
import { MIN_PASSWORD_LENGTH } from "@/lib/users";

const initialResult: FormResult = { errors: {}, savedAt: null };

export function PasswordForm() {
  const [result, formAction, pending] = useActionState(
    changePassword,
    initialResult,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const { errors, savedAt } = result;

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
      aria-labelledby="password-heading"
      className={`space-y-4 ${panel}`}
    >
      <h2 id="password-heading" className="text-2xl font-semibold">
        Change password
      </h2>
      {/* Lets password managers know whose password this is. */}
      <Field
        name="currentPassword"
        label="Current password"
        type="password"
        autoComplete="current-password"
        error={errors.currentPassword}
      />
      <Field
        name="newPassword"
        label="New password"
        type="password"
        autoComplete="new-password"
        hint={`At least ${MIN_PASSWORD_LENGTH} characters. You stay logged in here; other devices are logged out.`}
        error={errors.newPassword}
      />
      <Field
        name="confirmPassword"
        label="Repeat new password"
        type="password"
        autoComplete="new-password"
        error={errors.confirmPassword}
      />
      <button
        type="submit"
        aria-disabled={pending}
        className={`${primaryButton} aria-disabled:opacity-60`}
      >
        {pending ? "Saving…" : "Change password"}
      </button>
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
        {savedAt !== null && !pending ? "Password changed." : ""}
      </p>
    </form>
  );
}
