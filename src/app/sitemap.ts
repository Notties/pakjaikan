import type { MetadataRoute } from "next";
import { LANGS } from "@/i18n";
import { absolute, PATHS, translations } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.flatMap((path) =>
    LANGS.map((lang) => ({
      url: absolute(`/${lang}${path}`),
      alternates: { languages: translations(path) },
    })),
  );
}
