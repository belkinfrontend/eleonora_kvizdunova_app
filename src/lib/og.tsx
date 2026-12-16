// Shared layout for social preview images (Open Graph and X/Twitter).

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/site";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

const COLORS = {
  background: "#f7f6f3",
  surface: "#ffffff",
  foreground: "#1c1917",
  muted: "#57534e",
  line: "#d6d3d1",
  accent: "#9f1239",
};

// The default font of ImageResponse has no Cyrillic; Noto Sans (OFL) does.
// Each subset gets its own family name: with one name, letters missing from
// the Latin file fall back to a Cyrillic file of any weight.
const FONT_DIR = join(process.cwd(), "node_modules/@fontsource/noto-sans/files");
const fontsPromise = Promise.all(
  (["latin", "cyrillic"] as const).flatMap((subset) =>
    ([400, 700] as const).map(async (weight) => ({
      name: subset === "latin" ? "Noto Sans" : "Noto Sans Cyrillic",
      data: await readFile(join(FONT_DIR, `noto-sans-${subset}-${weight}-normal.woff`)),
      weight,
      style: "normal" as const,
    })),
  ),
);
const logoPromise = readFile(join(process.cwd(), "public/logo.png")).then(
  (data) => `data:image/png;base64,${data.toString("base64")}`,
);

interface OgImageOptions {
  /** Small line above the title. */
  eyebrow?: string;
  title: string;
  subtitle: string;
  /** Poster URLs; ones that fail to load are left out. */
  posters?: string[];
}

export async function renderOgImage({
  eyebrow,
  title,
  subtitle,
  posters = [],
}: OgImageOptions): Promise<ImageResponse> {
  const [fonts, logo, images] = await Promise.all([
    fontsPromise,
    logoPromise,
    loadImages(posters.slice(0, 4)),
  ]);
  const hasPosters = images.length > 0;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          background: COLORS.background,
          color: COLORS.foreground,
          fontFamily: "'Noto Sans', 'Noto Sans Cyrillic'",
          borderTop: `16px solid ${COLORS.accent}`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
          <img src={logo} width={72} height={72} style={{ borderRadius: 36 }} />
          <div style={{ fontSize: 32, fontWeight: 700 }}>{SITE_NAME}</div>
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", gap: 48 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              minWidth: 0,
            }}
          >
            {eyebrow ? (
              <div style={{ fontSize: 28, color: COLORS.accent, fontWeight: 700 }}>
                {eyebrow}
              </div>
            ) : null}
            <div
              style={{
                fontSize: hasPosters ? 64 : 76,
                fontWeight: 700,
                lineHeight: 1.1,
                marginTop: 8,
                lineClamp: 3,
                display: "block",
              }}
            >
              {title}
            </div>
            <div style={{ fontSize: 30, color: COLORS.muted, marginTop: 20 }}>
              {subtitle}
            </div>
          </div>
          {hasPosters ? (
            <div style={{ display: "flex", gap: 14 }}>
              {images.map((src) => (
                // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
                <img
                  key={src.slice(-32)}
                  src={src}
                  width={120}
                  height={180}
                  style={{
                    objectFit: "cover",
                    borderRadius: 10,
                    border: `2px solid ${COLORS.line}`,
                  }}
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts },
  );
}

/** Downloads images as data URLs, so one broken poster cannot break the image. */
async function loadImages(urls: string[]): Promise<string[]> {
  const results = await Promise.all(
    urls.map(async (url) => {
      try {
        if (!url.startsWith("https://image.tmdb.org/")) {
          return null;
        }
        const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
        const type = response.headers.get("content-type") ?? "";
        if (!response.ok || !/^image\/(jpeg|png)$/.test(type)) {
          return null;
        }
        const data = Buffer.from(await response.arrayBuffer());
        return `data:${type};base64,${data.toString("base64")}`;
      } catch {
        return null;
      }
    }),
  );
  return results.filter((result) => result !== null);
}
