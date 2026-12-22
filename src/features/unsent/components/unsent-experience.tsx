"use client";

import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/i18n";
import type { Dictionary } from "@/i18n/dictionary";
import { SiteHeader } from "@/components/site-header";
import { useUnsent } from "../model/unsent.store";
import { Closing } from "./closing";
import { Letter } from "./letter";
import { ReleaseScreen } from "./release-screen";

/** Milliseconds after the last key before the rest of the page comes back. */
const QUIET = 1800;

interface Props {
  lang: Lang;
  dict: Dictionary;
}

/** One page: the letter, its release, and a few words where it used to be. */
export function UnsentExperience({ lang, dict }: Props) {
  const stage = useUnsent((state) => state.stage);
  const { finishRelease } = useUnsent.getState();
  const [quiet, setQuiet] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const main = useRef<HTMLElement>(null);
  const shownStage = useRef(stage);
  const calm = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Move focus with the reader when the page changes, not on first load.
  useEffect(() => {
    if (shownStage.current === stage) return;
    shownStage.current = stage;
    main.current
      ?.querySelector<HTMLElement>("[data-arrive]")
      ?.focus({ preventScroll: true });
  }, [stage]);

  useEffect(() => () => clearTimeout(calm.current), []);

  /** Everything but the letter steps back while someone is writing. */
  const hush = () => {
    clearTimeout(calm.current);
    setQuiet(true);
    calm.current = setTimeout(() => setQuiet(false), QUIET);
  };

  return (
    <div className="page" data-quiet={quiet || undefined}>
      <SiteHeader
        lang={lang}
        dict={dict}
        away={stage === "releasing"}
      />
      <main ref={main} className="page-main">
        <h1 className="sr-only">{dict.letter.heading}</h1>
        {stage === "writing" && (
          <Letter lang={lang} dict={dict} onWrite={hush} />
        )}
        {stage === "releasing" && (
          <ReleaseScreen
            dict={dict}
            onDone={(wasSkipped) => {
              setSkipped(wasSkipped);
              finishRelease();
            }}
          />
        )}
        {stage === "closing" && (
          <Closing lang={lang} dict={dict} unhurried={!skipped} />
        )}
      </main>
    </div>
  );
}
