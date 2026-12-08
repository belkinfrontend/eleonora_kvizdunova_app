"use server";

import { revalidatePath } from "next/cache";
import {
  deleteOtherSessions,
  findUserById,
  updatePasswordHash,
  updateUserProfile,
} from "@/lib/account-store";
import { getCurrentUser } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import {
  isAvatar,
  normalizeDisplayName,
  validateDisplayName,
  validatePassword,
} from "@/lib/users";

export interface FormResult {
  /** Field name, or "form", to message. */
  errors: Record<string, string>;
  /** Time of the last successful save, so each save is announced. */
  savedAt: number | null;
}

const loggedOut: FormResult = {
  errors: { form: "You are logged out. Log in again to save." },
  savedAt: null,
};
const unavailable: FormResult = {
  errors: { form: "Not saved. Try again later." },
  savedAt: null,
};

export async function updateProfile(
  _previous: FormResult,
  formData: FormData,
): Promise<FormResult> {
  const displayName = normalizeDisplayName(readText(formData, "displayName"));
  const avatar = {
    style: readText(formData, "style"),
    seed: readText(formData, "seed"),
  };
  const nameError = validateDisplayName(displayName);
  if (nameError) {
    return { errors: { displayName: nameError }, savedAt: null };
  }
  if (!isAvatar(avatar)) {
    return { errors: { form: "Choose an avatar style." }, savedAt: null };
  }

  try {
    const user = await getCurrentUser();
    if (!user) {
      return loggedOut;
    }
    await updateUserProfile(user.id, { displayName, avatar });
  } catch (error) {
    logError("Saving a profile", error);
    return unavailable;
  }
  revalidatePath("/account");
  return { errors: {}, savedAt: Date.now() };
}

export async function changePassword(
  _previous: FormResult,
  formData: FormData,
): Promise<FormResult> {
  const current = readText(formData, "currentPassword");
  const next = readText(formData, "newPassword");
  const errors: Record<string, string> = {};

  const nextError = validatePassword(next);
  if (current === "") {
    errors.currentPassword = "Enter your current password.";
  }
  if (nextError) {
    errors.newPassword = nextError;
  } else if (readText(formData, "confirmPassword") !== next) {
    errors.confirmPassword = "The passwords do not match.";
  }
  if (Object.keys(errors).length > 0) {
    return { errors, savedAt: null };
  }

  try {
    const user = await getCurrentUser();
    const stored = user && (await findUserById(user.id));
    if (!user || !stored) {
      return loggedOut;
    }
    if (!(await verifyPassword(current, stored.passwordHash))) {
      return {
        errors: { currentPassword: "This is not your current password." },
        savedAt: null,
      };
    }
    await updatePasswordHash(user.id, await hashPassword(next));
    // Anyone who knew the old password is logged out everywhere else.
    await deleteOtherSessions(user.id, user.sessionId);
  } catch (error) {
    logError("Changing a password", error);
    return unavailable;
  }
  return { errors: {}, savedAt: Date.now() };
}

function readText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.slice(0, 200) : "";
}

function logError(action: string, error: unknown) {
  const reason = error instanceof Error ? error.message : String(error);
  console.error(`${action} failed: ${reason}`);
}
