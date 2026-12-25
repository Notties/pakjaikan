import type { Metadata } from "next";
import { getDictionary, type Lang, LANGS } from "@/i18n";

/**
 * Where the site lives, for everything that needs a full address. Vercel says
 * so by itself. Set NEXT_PUBLIC_SITE_URL to use another domain, or another host.
 */
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE_URL = new URL(
  process.env.NEXT_PUBLIC_SITE_URL ||
    (vercel ? `https://${vercel}` : "http://localhost:3000"),
);

/** Where the maker is. The repository itself is private, so this is the profile. */
export const GITHUB = "https://github.com/Notties";

/** Every page there is, after its language. */
export const PATHS = ["", "/privacy"] as const;
export type Path = (typeof PATHS)[number];

export const absolute = (path: string) => new URL(path, SITE_URL).href;

/** The same page in each language. "/" sends people to the Thai one. */
export const translations = (path: Path) => ({
  ...Object.fromEntries(LANGS.map((lang) => [lang, absolute(`/${lang}${path}`)])),
  ...(path ? {} : { "x-default": absolute("/") }),
});

export const shareImage = (lang: Lang) => `/og-${lang}.jpg`;

/** What search engines and shared links show for one page. */
export function pageMetadata(lang: Lang, path: Path): Metadata {
  const { name, meta } = getDictionary(lang);
  const { title, description } = path ? meta.privacy : meta.home;
  const url = absolute(`/${lang}${path}`);

  return {
    title,
    description,
    alternates: { canonical: url, languages: translations(path) },
    openGraph: {
      type: "website",
      url,
      siteName: name,
      title,
      description,
      locale: lang === "th" ? "th_TH" : "en_US",
      alternateLocale: lang === "th" ? "en_US" : "th_TH",
      images: [
        { url: shareImage(lang), width: 1200, height: 630, alt: meta.imageAlt },
      ],
    },
    twitter: { card: "summary_large_image" },
  };
}
