import { type RefObject, useEffect, useRef, useState } from "react";
import { getScene } from "../effects/scene/scene";
import { warmUp } from "../effects/warm-up";
import { useUnsent } from "../model/unsent.store";

/**
 * Milliseconds to wait for the handwriting before starting without it, and for
 * the drawings before the page opens without an opening.
 */
const PATIENCE = { fonts: 1800, drawings: 6000 };
/** Milliseconds the question and the rest take to show. Keep in step with globals.css. */
const ARRIVING = 1400;

/**
 * - `waiting`: the page has just loaded. The name and the links are hidden.
 * - `playing`: the scene has the page, and brings the name.
 * - `arriving`: the rest of the page comes in.
 * - `over`: nothing more to see.
 */
export type OpeningStage = "waiting" | "playing" | "arriving" | "over";

/** In memory only, so it plays again on the next visit but not on every page. */
let played = false;

/** Plays the opening once, unless someone already has a letter here. */
export function useOpening(name: RefObject<HTMLElement | null>) {
  const [stage, setStage] = useState<OpeningStage>(() => (played ? "over" : "waiting"));
  const arriving = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (played) return;
    const begin = () => {
      if (played) return;
      played = true;
      const { stage, content } = useUnsent.getState();
      const plays =
        stage === "writing" &&
        !content &&
        name.current &&
        getScene()?.open(name.current, {
          onInvite() {
            setStage("arriving");
            arriving.current = setTimeout(() => setStage("over"), ARRIVING);
          },
          onCut() {
            clearTimeout(arriving.current);
            setStage("over");
          },
        });
      setStage(plays ? "playing" : "over");
    };
    let here = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const patience = (milliseconds: number) =>
      new Promise((resolve) => timers.push(setTimeout(resolve, milliseconds)));
    void Promise.all([
      Promise.race([document.fonts.ready, patience(PATIENCE.fonts)]),
      Promise.race([getScene()?.ready, patience(PATIENCE.drawings)]),
    ]).then(() => here && begin());
    return () => {
      here = false;
      timers.forEach(clearTimeout);
    };
  }, [name]);

  useEffect(() => () => clearTimeout(arriving.current), []);

  useEffect(() => (stage === "over" ? warmUp() : undefined), [stage]);

  return stage;
}
