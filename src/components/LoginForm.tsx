"use client";

import { useActionState, useEffect, useRef } from "react";
import { logIn } from "@/app/login/actions";
import { field, panel, primaryButton } from "@/components/manage/styles";

export function LoginForm() {
  const [error, formAction, pending] = useActionState(logIn, null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (error && !pending) {
      inputRef.current?.focus();
    }
  }, [error, pending]);

  return (
    <form action={formAction} className={`mt-8 max-w-md ${panel}`}>
      <label htmlFor="password" className="font-semibold">
        Team password
      </label>
      <input
        ref={inputRef}
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        aria-invalid={error !== null}
        aria-describedby={error ? "password-error" : undefined}
        className={field}
      />
      {error ? (
        <p id="password-error" role="alert" className="mt-2 text-accent">
          {error}
        </p>
      ) : null}
      <button type="submit" className={`mt-4 ${primaryButton}`}>
        {pending ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}
