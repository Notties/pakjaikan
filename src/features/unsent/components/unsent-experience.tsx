"use client";

import { useEffect, useRef } from "react";
import type { Lang } from "@/i18n";
import type { Dictionary } from "@/i18n/dictionary";
import { SiteHeader } from "@/components/site-header";
import { hasDraft, useUnsent } from "../model/unsent.store";
import { ClosureScreen } from "./closure-screen";
import { ReleaseScreen } from "./release-screen";
import { ReviewScreen } from "./review-screen";
import { WelcomeScreen } from "./welcome-screen";
import { WritingScreen } from "./writing-screen";

interface Props {
  lang: Lang;
  dict: Dictionary;
}

export function UnsentExperience({ lang, dict }: Props) {
  const stage = useUnsent((state) => state.stage);
  const draftAtRisk = useUnsent(hasDraft);
  const main = useRef<HTMLElement>(null);
  const shownStage = useRef(stage);

  // Move focus with the reader when the screen changes, not on first load.
  useEffect(() => {
    if (shownStage.current === stage) return;
    shownStage.current = stage;
    window.scrollTo(0, 0);
    const find = (selector: string) =>
      main.current?.querySelector<HTMLElement>(selector);
    // On touch screens, focusing the letter would throw up the keyboard.
    const letter = window.matchMedia("(pointer: fine)").matches
      ? find("[data-letter]")
      : null;
    (letter ?? find("[data-stage-heading]"))?.focus({ preventScroll: true });
  }, [stage]);

  useEffect(() => {
    if (!draftAtRisk) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [draftAtRisk]);

  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader
        lang={lang}
        languageLabel={dict.languageLabel}
        hideLanguages={stage === "releasing"}
      />
      <main ref={main} className="flex flex-1 flex-col">
        {stage === "welcome" && (
          <WelcomeScreen lang={lang} dict={dict} />
        )}
        {stage === "writing" && <WritingScreen dict={dict} />}
        {stage === "review" && <ReviewScreen dict={dict} />}
        {stage === "releasing" && <ReleaseScreen dict={dict} />}
        {stage === "closure" && <ClosureScreen lang={lang} dict={dict} />}
      </main>
    </div>
  );
}
