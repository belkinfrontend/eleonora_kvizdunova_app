// Rules for accounts. Pure functions, used by both the browser and the server.

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;
export const MAX_DISPLAY_NAME_LENGTH = 40;
const USERNAME = /^[a-z0-9_.-]{3,30}$/;

export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase();
}

/** An error message, or null if the username is valid. */
export function validateUsername(username: string): string | null {
  return USERNAME.test(username)
    ? null
    : "Use 3 to 30 characters: Latin letters, digits, dots, hyphens or underscores.";
}

export function validatePassword(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return `Use at most ${MAX_PASSWORD_LENGTH} characters.`;
  }
  return null;
}

export function normalizeDisplayName(value: string): string {
  return value.normalize("NFC").replace(/\s+/g, " ").trim();
}

export function validateDisplayName(name: string): string | null {
  if (name === "") {
    return "Enter a name.";
  }
  // Counts characters as people see them; an emoji family is one.
  const characters = [...new Intl.Segmenter().segment(name)].length;
  if (characters > MAX_DISPLAY_NAME_LENGTH || name.length > 200) {
    return `Use at most ${MAX_DISPLAY_NAME_LENGTH} characters.`;
  }
  // Control characters and text-direction overrides can disguise a name.
  if (/[\p{Cc}‪-‮⁦-⁩]/u.test(name)) {
    return "Remove the special characters.";
  }
  return null;
}

/** Where to go after logging in: a path on this site, otherwise home. */
export function safeNextPath(value: unknown): string {
  return typeof value === "string" &&
    value.length <= 200 &&
    /^\/(?![/\\])[^\\\s]*$/.test(value)
    ? value
    : "/";
}

/** Logins from a comma-separated list, such as ADMIN_USERNAMES. */
export function parseUsernameList(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map(normalizeUsername)
    .filter((username) => username !== "");
}

/** Safe to send to the browser: no IDs, no password hash. */
export interface PublicUser {
  username: string;
  displayName: string;
  avatarUrl: string;
  isAdmin: boolean;
}

// Avatars

/** DiceBear styles under CC0: free to use without attribution. */
export const AVATAR_STYLES = [
  { value: "lorelei", label: "Lorelei" },
  { value: "notionists", label: "Notionists" },
  { value: "open-peeps", label: "Open Peeps" },
  { value: "pixel-art", label: "Pixel art" },
  { value: "thumbs", label: "Thumbs" },
  { value: "shapes", label: "Shapes" },
] as const;

export type AvatarStyle = (typeof AVATAR_STYLES)[number]["value"];

export interface Avatar {
  style: AvatarStyle;
  /** Random, so the username is never sent to DiceBear. */
  seed: string;
}

export function isAvatar(value: unknown): value is Avatar {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const { style, seed } = value as Record<string, unknown>;
  return (
    AVATAR_STYLES.some((option) => option.value === style) &&
    typeof seed === "string" &&
    /^[a-z0-9]{8,32}$/.test(seed)
  );
}

export function createAvatarSeed(): string {
  return crypto.randomUUID().replaceAll("-", "").slice(0, 16);
}

export function getAvatarUrl({ style, seed }: Avatar): string {
  return `https://api.dicebear.com/11.x/${style}/svg?seed=${seed}`;
}
