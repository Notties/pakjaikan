"use client";

import { useEffect, useRef, useState } from "react";
import { PrivacyText } from "@/components/about-text";
import { SiteHeader } from "@/components/site-header";
import type { Lang } from "@/i18n";
import type { Dictionary } from "@/i18n/dictionary";
import { getScene } from "../effects/scene/scene";
import { useUnsent } from "../model/unsent.store";
import { Closing } from "./closing";
import { Letter } from "./letter";
import { QuietLinks } from "./quiet-links";
import { ReleaseScreen } from "./release-screen";
import { SceneCanvas } from "./scene-canvas";
import { Sheet } from "./sheet";
import { SoundButton } from "./sound-button";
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
  const [readsPrivacy, setReadsPrivacy] = useState(false);
  const main = useRef<HTMLElement>(null);
  const name = useRef<HTMLSpanElement>(null);
  const opening = useOpening(name);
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

  const links = (
    <QuietLinks lang={lang} text={dict.links} onOpen={() => setReadsPrivacy(true)} />
  );

  return (
    <>
      <div
        className="page"
        data-quiet={quiet || undefined}
        data-opening={opening === "over" ? undefined : opening}
      >
        <SiteHeader name={dict.name} nameRef={name}>
          {opening === "playing" && (
            <button
              type="button"
              className="button-small skip-opening"
              onClick={() => getScene()?.hurry()}
            >
              {dict.releasing.skip}
            </button>
          )}
          <SoundButton label={dict.sound} />
        </SiteHeader>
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
      {readsPrivacy && (
        <Sheet
          title={dict.privacy.heading}
          close={dict.closeSheet}
          onClosed={() => setReadsPrivacy(false)}
        >
          <PrivacyText text={dict.privacy} />
        </Sheet>
      )}
    </>
  );
}
