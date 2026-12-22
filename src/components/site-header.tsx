import Link from "next/link";
import { LANGS, type Lang } from "@/i18n";

const NAMES: Record<Lang, string> = { th: "ไทย", en: "English" };

interface Props {
  lang: Lang;
  languageLabel: string;
  /** Path after the language, for example "privacy/". */
  path?: string;
  homeLink?: boolean;
  hideLanguages?: boolean;
}

export function SiteHeader({
  lang,
  languageLabel,
  path = "",
  homeLink = false,
  hideLanguages = false,
}: Props) {
  return (
    <header className="site-header">
      {homeLink ? (
        <Link href={`/${lang}/`} className="wordmark">
          unsent.
        </Link>
      ) : (
        <span className="wordmark">unsent.</span>
      )}
      {/* Hidden, not removed, so the header keeps its height. */}
      <nav
        aria-label={languageLabel}
        className={hideLanguages ? "languages invisible" : "languages"}
      >
        {LANGS.map((option) => (
          <Link
            key={option}
            href={`/${option}/${path}`}
            lang={option}
            hrefLang={option}
            scroll={false}
            replace
            aria-current={option === lang ? "true" : undefined}
          >
            {NAMES[option]}
          </Link>
        ))}
      </nav>
    </header>
  );
}
