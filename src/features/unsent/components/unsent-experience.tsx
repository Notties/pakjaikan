"use client";

import { useEffect, useRef, useState } from "react";
import { PrivacyText } from "@/components/about-text";
import { SiteHeader } from "@/components/site-header";
import type { Lang } from "@/i18n";
import type { Dictionary } from "@/i18n/dictionary";
import { soundWithFirstTouch } from "../effects/sound/sound";
import { useUnsent } from "../model/unsent.store";
import { About } from "./about";
import { Closing } from "./closing";
import { Doorstep } from "./doorstep";
import { Letter } from "./letter";
import { Popup } from "./popup";
import { QuietLinks } from "./quiet-links";
import { ReleaseScreen } from "./release-screen";
import { SceneCanvas } from "./scene-canvas";
import { useOpening } from "./use-opening";

/** Milliseconds after the last key before the rest of the page comes back. */
const QUIET = 2000;

interface Props {
  lang: Lang;
  dict: Dictionary;
}

/** One page: the letter, its release, and a few words where it used to be. */
export function UnsentExperience({ lang, dict }: Props) {
  const stage = useUnsent((state) => state.stage);
  const { finishRelease } = useUnsent.getState();
  const [quiet, setQuiet] = useState(false);
  const [reads, setReads] = useState<"about" | "privacy" | null>(null);
  const main = useRef<HTMLElement>(null);
  const name = useRef<HTMLSpanElement>(null);
  const { stage: opening, start } = useOpening(name);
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
  useEffect(soundWithFirstTouch, []);

  /** Everything but the letter steps back while someone is writing. */
  const hush = () => {
    clearTimeout(calm.current);
    setQuiet(true);
    calm.current = setTimeout(() => setQuiet(false), QUIET);
  };

  const links = (
    <QuietLinks
      lang={lang}
      text={dict.more}
      onAbout={() => setReads("about")}
      onPrivacy={() => setReads("privacy")}
    />
  );

  return (
    <>
      <div
        className="page"
        data-quiet={quiet || undefined}
        data-opening={opening === "over" ? undefined : opening}
      >
        {(opening === "waiting" || opening === "asking") && (
          <Doorstep text={dict.doorstep} ready={opening === "asking"} onStart={start} />
        )}
        <SiteHeader name={dict.name} nameRef={name} />
        <main ref={main} className="page-main">
          <h1 className="sr-only">{dict.letter.heading}</h1>
          <SceneCanvas />
          {stage === "writing" && (
            <Letter
              text={dict.letter}
              links={links}
              ready={opening === "over"}
              onWrite={hush}
            />
          )}
          {stage === "releasing" && (
            <ReleaseScreen text={dict.releasing} onDone={finishRelease} />
          )}
          {stage === "closing" && <Closing text={dict.closing} links={links} />}
        </main>
      </div>
      {reads && (
        <Popup
          title={dict[reads].heading}
          close={dict.closePopup}
          onClosed={() => setReads(null)}
        >
          {reads === "about" ? (
            <About text={dict.about} />
          ) : (
            <PrivacyText text={dict.privacy} />
          )}
        </Popup>
      )}
    </>
  );
}
