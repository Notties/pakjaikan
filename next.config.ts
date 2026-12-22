import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  experimental: {
    // Needed because the only root layout is inside "/[lang]".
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
  // The front door. Thai goes to people whose browser puts Thai first.
  redirects: async () => [
    {
      source: "/",
      has: [{ type: "header", key: "accept-language", value: "th.*" }],
      destination: "/th",
      permanent: false,
    },
    { source: "/", destination: "/en", permanent: false },
  ],
};

export default nextConfig;
