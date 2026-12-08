"use client";

import { useActionState, useEffect, useRef } from "react";
import { logIn, signUp, type AuthState } from "@/app/login/actions";
import { Field } from "@/components/FormField";
import { panel, primaryButton } from "@/components/manage/styles";
import { MIN_PASSWORD_LENGTH } from "@/lib/users";

const initialState: AuthState = { errors: {}, username: "" };

interface AuthFormProps {
  mode: "login" | "signup";
  next: string;
}

export function AuthForm({ mode, next }: AuthFormProps) {
  const isSignup = mode === "signup";
  const [state, formAction, pending] = useActionState(
    isSignup ? signUp : logIn,
    initialState,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const { errors } = state;

  // Moves focus to the first field with an error, or to the form error.
  useEffect(() => {
    if (!pending) {
      formRef.current
        ?.querySelector<HTMLElement>("[aria-invalid='true'], [data-form-error]")
        ?.focus();
    }
  }, [state, pending]);

  return (
    <form
      ref={formRef}
      action={formAction}
      noValidate
      className={`mt-8 max-w-md space-y-4 ${panel}`}
    >
      <input type="hidden" name="next" value={next} />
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
      <Field
        name="username"
        label="Username"
        autoComplete="username"
        defaultValue={state.username}
        hint={
          isSignup
            ? "3 to 30 characters: Latin letters, digits, dots, hyphens or underscores."
            : undefined
        }
        error={errors.username}
      />
      <Field
        name="password"
        label="Password"
        type="password"
        autoComplete={isSignup ? "new-password" : "current-password"}
        hint={
          isSignup ? `At least ${MIN_PASSWORD_LENGTH} characters.` : undefined
        }
        error={errors.password}
      />
      {isSignup ? (
        <Field
          name="confirm"
          label="Repeat password"
          type="password"
          autoComplete="new-password"
          error={errors.confirm}
        />
      ) : null}
      <button
        type="submit"
        aria-disabled={pending}
        className={`${primaryButton} aria-disabled:opacity-60`}
      >
        {pending
          ? isSignup
            ? "Creating account…"
            : "Logging in…"
          : isSignup
            ? "Sign up"
            : "Log in"}
      </button>
    </form>
  );
}
