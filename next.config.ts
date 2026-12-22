import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static files only: there is no server that could receive a letter.
  // cacheComponents and partialPrefetching are not supported with this mode.
  output: "export",
  trailingSlash: true,
  reactCompiler: true,
  experimental: {
    // Needed because "/" and "/[lang]" have separate root layouts.
    globalNotFound: true,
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
