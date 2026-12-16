import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getSiteUrl, listTitles, truncate } from "./site.ts";

describe("site address", () => {
  it("prefers SITE_URL, then the Vercel production domain, then localhost", () => {
    assert.equal(
      getSiteUrl({ SITE_URL: "https://kvizdunova.example/", VERCEL_PROJECT_PRODUCTION_URL: "x.vercel.app" }).href,
      "https://kvizdunova.example/",
    );
    assert.equal(
      getSiteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "app.vercel.app" }).href,
      "https://app.vercel.app/",
    );
    assert.equal(getSiteUrl({}).href, "http://localhost:3000/");
  });

  it("ignores values that are not web addresses", () => {
    assert.equal(getSiteUrl({ SITE_URL: "javascript:alert(1)" }).href, "http://localhost:3000/");
    assert.equal(getSiteUrl({ SITE_URL: "not a url" }).href, "http://localhost:3000/");
    assert.equal(
      getSiteUrl({ SITE_URL: "https://a.example/app//?q=1#x" }).href,
      "https://a.example/app/",
    );
  });
});

describe("description text", () => {
  it("keeps short text and cuts long text at a word", () => {
    assert.equal(truncate("  Short   text "), "Short text");
    const long = "word ".repeat(50);
    const result = truncate(long, 30);
    assert.ok(result.length <= 30);
    assert.ok(result.endsWith("word…"));
  });

  it("lists titles", () => {
    assert.equal(listTitles([]), "");
    assert.equal(listTitles(["Чужой"]), "Чужой");
    assert.equal(listTitles(["A", "B"]), "A and B");
    assert.equal(listTitles(["A", "B", "C"]), "A, B and C");
    assert.equal(listTitles(["A", "B", "C", "D", "E"]), "A, B, C and 2 more");
  });
});
