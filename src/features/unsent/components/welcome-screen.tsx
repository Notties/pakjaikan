import Link from "next/link";
import { useEffect } from "react";
import type { Lang } from "@/i18n";
import type { Dictionary } from "@/i18n/dictionary";
import { moveSheet } from "../effects/sheet-transition";
import { takeEarlyBegin } from "../early-begin";
import { useUnsent } from "../model/unsent.store";

export function WelcomeScreen({ lang, dict }: { lang: Lang; dict: Dictionary }) {
  const begin = useUnsent((state) => state.begin);
  const { welcome, writing } = dict;

  useEffect(() => {
    if (takeEarlyBegin()) begin();
  }, [begin]);

  return (
    <div className="welcome">
      <div className="welcome-words">
        <h1 data-stage-heading tabIndex={-1} className="display">
          {welcome.heading}
        </h1>
        <p className="lede">{welcome.description}</p>
        <button
          type="button"
          data-begin
          className="button-primary"
          onClick={() => {
            takeEarlyBegin();
            moveSheet(begin);
          }}
        >
          {welcome.begin}
        </button>
        <p className="note">{welcome.note}</p>
        <nav className="quiet-links">
          <Link href={`/${lang}/privacy/`}>{welcome.privacyLink}</Link>
          <Link href={`/${lang}/privacy/#support`}>{welcome.supportLink}</Link>
        </nav>
      </div>

      {/* A letter to no one yet. It becomes the page you write on. */}
      <div className="welcome-sheet sheet" aria-hidden="true">
        <p className="salutation">
          <span>{writing.salutation}</span>
          <span className="blank-name" />
        </p>
      </div>
    </div>
  );
}
