import type { Metadata } from "next";

/** Set NEXT_PUBLIC_SITE_URL when deploying so share links are absolute. */
export const SITE_URL = new URL(
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
);

export const languageAlternates = (
  lang: string,
  path = "",
): Metadata["alternates"] => ({
  canonical: `/${lang}/${path}`,
  languages: {
    th: `/th/${path}`,
    en: `/en/${path}`,
    ...(path ? {} : { "x-default": "/" }),
  },
});
