import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Preview images read these files at run time when they are regenerated.
  outputFileTracingIncludes: {
    "/opengraph-image": [
      "./node_modules/@fontsource/noto-sans/files/noto-sans-{latin,cyrillic}-{400,700}-normal.woff",
      "./public/logo.png",
    ],
    "/games/[gameId]/opengraph-image": [
      "./node_modules/@fontsource/noto-sans/files/noto-sans-{latin,cyrillic}-{400,700}-normal.woff",
      "./public/logo.png",
    ],
  },
  images: {
    remotePatterns: [new URL("https://image.tmdb.org/t/p/**")],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
