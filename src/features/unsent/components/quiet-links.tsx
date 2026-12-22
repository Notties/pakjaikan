import Link from "next/link";
import { LanguageLink } from "@/components/language-link";
import type { Lang } from "@/i18n";
import type { Dictionary } from "@/i18n/dictionary";

interface Props {
  lang: Lang;
  text: Dictionary["links"];
  onOpen: () => void;
}

/** Privacy is a real page, which opens over the letter once this one has loaded. */
export function QuietLinks({ lang, text, onOpen }: Props) {
  return (
    <nav className="quiet-links">
      <Link
        href={`/${lang}/privacy/`}
        prefetch={false}
        onNavigate={(event) => {
          event.preventDefault();
          onOpen();
        }}
      >
        {text.privacy}
      </Link>
      <LanguageLink lang={lang} />
    </nav>
  );
}
