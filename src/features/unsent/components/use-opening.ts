import { type RefObject, useEffect, useRef, useState } from "react";
import { getScene } from "../effects/scene/scene";
import { useUnsent } from "../model/unsent.store";

/** Milliseconds to wait for the handwriting before starting without it. */
const PATIENCE = 1800;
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
    const patience = setTimeout(begin, PATIENCE);
    let here = true;
    void document.fonts.ready.then(() => here && begin());
    return () => {
      here = false;
      clearTimeout(patience);
    };
  }, [name]);

  useEffect(() => () => clearTimeout(arriving.current), []);

  useEffect(() => {
    if (stage !== "playing") return;
    const skip = (event: KeyboardEvent) => {
      if (event.key === "Escape") getScene()?.hurry();
    };
    document.addEventListener("keydown", skip);
    return () => document.removeEventListener("keydown", skip);
  }, [stage]);

  return stage;
}
