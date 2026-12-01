import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_SECONDS = 30 * 24 * 60 * 60;
const MIN_PASSWORD_LENGTH = 16;
const MIN_SECRET_LENGTH = 32;

export interface SessionConfig {
  password: string;
  secret: string;
}

/** Null if the values are missing or too weak to be safe. */
export function readSessionConfig(
  env: Record<string, string | undefined>,
): SessionConfig | null {
  const password = env.TEAM_PASSWORD ?? "";
  const secret = env.SESSION_SECRET ?? "";
  return password.length >= MIN_PASSWORD_LENGTH &&
    secret.length >= MIN_SECRET_LENGTH
    ? { password, secret }
    : null;
}

export function isCorrectPassword(
  input: string,
  config: SessionConfig,
): boolean {
  // Hashes have equal length, which timingSafeEqual requires.
  return timingSafeEqual(sha256(input), sha256(config.password));
}

export function createToken(now: number, config: SessionConfig): string {
  const expires = String(now + SESSION_SECONDS * 1000);
  return `${expires}.${sign(expires, config)}`;
}

export function isValidToken(
  token: string,
  now: number,
  config: SessionConfig,
): boolean {
  const [expires, signature, ...rest] = token.split(".");
  if (!signature || rest.length > 0) {
    return false;
  }
  return (
    timingSafeEqual(sha256(signature), sha256(sign(expires, config))) &&
    Number(expires) > now
  );
}

/** The password is part of the key, so changing it ends every session. */
function sign(text: string, { secret, password }: SessionConfig): string {
  return createHmac("sha256", `${secret}\0${password}`)
    .update(text)
    .digest("base64url");
}

function sha256(text: string): Buffer {
  return createHash("sha256").update(text).digest();
}
