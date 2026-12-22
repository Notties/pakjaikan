import Link from "next/link";
import { LANGS, type Lang } from "@/i18n";

const NAMES: Record<Lang, string> = { th: "ไทย", en: "English" };

/** The same page in the other language. */
export function LanguageLink({
  lang,
  path = "",
}: {
  lang: Lang;
  /** Path after the language, for example "privacy/". */
  path?: string;
}) {
  return LANGS.filter((option) => option !== lang).map((option) => (
    <Link
      key={option}
      href={`/${option}/${path}`}
      lang={option}
      hrefLang={option}
      scroll={false}
      replace
    >
      {NAMES[option]}
    </Link>
  ));
}
