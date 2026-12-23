import Link from "next/link";
import type { ReactNode } from "react";
import { LANGS, type Lang } from "@/i18n";
import type { Path } from "@/lib/site";

const NAMES: Record<Lang, string> = { th: "ไทย", en: "English" };

/** The same page in the other language. */
export function LanguageLink({
  lang,
  path = "",
  icon,
}: {
  lang: Lang;
  path?: Path;
  icon?: ReactNode;
}) {
  return LANGS.filter((option) => option !== lang).map((option) => (
    <Link
      key={option}
      href={`/${option}${path}`}
      lang={option}
      hrefLang={option}
      scroll={false}
      replace
    >
      {icon}
      {NAMES[option]}
    </Link>
  ));
}
