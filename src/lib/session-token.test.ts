import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createToken,
  isCorrectPassword,
  isValidToken,
  readSessionConfig,
  SESSION_SECONDS,
} from "./session-token.ts";

const config = { password: "p".repeat(16), secret: "s".repeat(32) };
const now = Date.UTC(2026, 11, 1);

describe("session token", () => {
  const token = createToken(now, config);

  it("is valid until it expires", () => {
    const end = now + SESSION_SECONDS * 1000;
    assert.equal(isValidToken(token, now, config), true);
    assert.equal(isValidToken(token, end - 1, config), true);
    assert.equal(isValidToken(token, end, config), false);
  });

  it("rejects forged tokens", () => {
    const [expires, signature] = token.split(".");
    const forged = [
      "",
      ".",
      expires,
      `${expires}.`,
      `${expires}.x`,
      `${Number(expires) + 1}.${signature}`,
      `${token}.x`,
    ];
    for (const value of forged) {
      assert.equal(isValidToken(value, now, config), false, value);
    }
  });

  it("stops working when the password or secret changes", () => {
    const password = "q".repeat(16);
    const secret = "t".repeat(32);
    assert.equal(isValidToken(token, now, { ...config, password }), false);
    assert.equal(isValidToken(token, now, { ...config, secret }), false);
  });
});

describe("password", () => {
  it("must match exactly", () => {
    assert.equal(isCorrectPassword(config.password, config), true);
    assert.equal(isCorrectPassword("", config), false);
    assert.equal(isCorrectPassword(`${config.password} `, config), false);
  });

  it("is not accepted as a setting when weak or missing", () => {
    const TEAM_PASSWORD = config.password;
    const SESSION_SECRET = config.secret;
    assert.deepEqual(readSessionConfig({ TEAM_PASSWORD, SESSION_SECRET }), config);
    assert.equal(readSessionConfig({}), null);
    assert.equal(readSessionConfig({ TEAM_PASSWORD: "short", SESSION_SECRET }), null);
    assert.equal(readSessionConfig({ TEAM_PASSWORD, SESSION_SECRET: "short" }), null);
  });
});
