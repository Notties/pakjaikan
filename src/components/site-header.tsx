import Link from "next/link";
import { LANGS, type Lang } from "@/i18n";
import type { Dictionary } from "@/i18n/dictionary";
import { WindButton } from "./wind-button";

const NAMES: Record<Lang, string> = { th: "ไทย", en: "English" };

interface Props {
  lang: Lang;
  dict: Dictionary;
  /** Path after the language, for example "privacy/". */
  path?: string;
  homeLink?: boolean;
  /** Steps out of the way. Kept in place, so nothing below it moves. */
  away?: boolean;
}

export function SiteHeader({
  lang,
  dict,
  path = "",
  homeLink = false,
  away = false,
}: Props) {
  return (
    <header className="site-header">
      <nav
        aria-label={dict.languageLabel}
        className={away ? "languages invisible" : "languages"}
      >
        {LANGS.filter((option) => option !== lang).map((option) => (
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
        ))}
      </nav>
      {homeLink ? (
        <Link href={`/${lang}/`} className="wordmark">
          unsent
        </Link>
      ) : (
        <span className={away ? "wordmark invisible" : "wordmark"}>unsent</span>
      )}
      <WindButton label={dict.windLabel} />
    </header>
  );
}
