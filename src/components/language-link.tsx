import Link from "next/link";
import { LANG_NAMES, LANGS, type Lang } from "@/i18n";
import type { Path } from "@/lib/site";

/** The same page in the other language. */
export function LanguageLink({ lang, path }: { lang: Lang; path: Path }) {
  return LANGS.filter((option) => option !== lang).map((option) => (
    <Link
      key={option}
      href={`/${option}${path}`}
      lang={option}
      hrefLang={option}
      scroll={false}
      replace
    >
      {LANG_NAMES[option]}
    </Link>
  ));
}
