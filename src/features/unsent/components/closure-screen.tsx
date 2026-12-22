import Link from "next/link";
import type { Lang } from "@/i18n";
import type { Dictionary } from "@/i18n/dictionary";
import { moveSheet } from "../effects/sheet-transition";
import { useUnsent } from "../model/unsent.store";

export function ClosureScreen({ lang, dict }: { lang: Lang; dict: Dictionary }) {
  const closingIndex = useUnsent((state) => state.closingIndex);
  const { writeAnother, goHome } = useUnsent.getState();
  const { messages, another, home } = dict.closure;

  return (
    <div className="closure">
      <h1 data-stage-heading tabIndex={-1} className="closing-words">
        {messages[(closingIndex - 1 + messages.length) % messages.length]}
      </h1>
      <div className="closure-actions">
        <button
          type="button"
          className="button-quiet"
          onClick={() => moveSheet(writeAnother)}
        >
          {another}
        </button>
        <button
          type="button"
          className="button-quiet"
          onClick={() => moveSheet(goHome)}
        >
          {home}
        </button>
      </div>
      <nav className="quiet-links closure-support">
        <Link href={`/${lang}/privacy/#support`}>
          {dict.welcome.supportLink}
        </Link>
      </nav>
    </div>
  );
}
