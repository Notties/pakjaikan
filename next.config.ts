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
  // The front door is Thai for everyone. English is behind the three dots.
  redirects: async () => [{ source: "/", destination: "/th", permanent: false }],
};

export default nextConfig;
