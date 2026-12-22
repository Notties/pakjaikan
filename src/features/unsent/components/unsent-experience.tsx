"use client";

import { useEffect, useRef } from "react";
import type { Lang } from "@/i18n";
import type { Dictionary } from "@/i18n/dictionary";
import { SiteHeader } from "@/components/site-header";
import { useUnsent } from "../model/unsent.store";
import { Closing } from "./closing";
import { Letter } from "./letter";
import { ReleaseScreen } from "./release-screen";

interface Props {
  lang: Lang;
  dict: Dictionary;
}

/** One page: the letter, its release, and a few words where it used to be. */
export function UnsentExperience({ lang, dict }: Props) {
  const stage = useUnsent((state) => state.stage);
  const main = useRef<HTMLElement>(null);
  const shownStage = useRef(stage);

  // Move focus with the reader when the page changes, not on first load.
  useEffect(() => {
    if (shownStage.current === stage) return;
    shownStage.current = stage;
    window.scrollTo(0, 0);
    main.current
      ?.querySelector<HTMLElement>("[data-arrive]")
      ?.focus({ preventScroll: true });
  }, [stage]);

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader
        lang={lang}
        languageLabel={dict.languageLabel}
        hideLanguages={stage === "releasing"}
      />
      <main ref={main} className="flex flex-1 flex-col overflow-x-clip">
        <h1 className="sr-only">{dict.letter.heading}</h1>
        {stage === "writing" && <Letter lang={lang} dict={dict} />}
        {stage === "releasing" && <ReleaseScreen dict={dict} />}
        {stage === "closing" && <Closing lang={lang} dict={dict} />}
      </main>
    </div>
  );
}
