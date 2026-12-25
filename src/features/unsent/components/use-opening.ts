import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { getScene } from "../effects/scene/scene";
import { isSilenced, playByItself, readySound, sound, wakeSound } from "../effects/sound/sound";
import { warmUp } from "../effects/warm-up";
import { useUnsent } from "../model/unsent.store";

/**
 * Milliseconds to wait for the handwriting before starting without it, for the
 * drawings before the page opens without an opening, and for the sound before
 * it may come later.
 */
const PATIENCE = { fonts: 1800, drawings: 6000, sound: 5000 };
/** Milliseconds the question and the rest take to show. Keep in step with globals.css. */
const ARRIVING = 1400;

/**
 * - `waiting`: the page has just loaded. The name and the links are hidden.
 * - `asking`: everything is here, but the browser wants a touch before it lets
 *   the page be heard.
 * - `playing`: the scene has the page, and brings the name.
 * - `arriving`: the rest of the page comes in.
 * - `over`: nothing more to see.
 */
export type OpeningStage = "waiting" | "asking" | "playing" | "arriving" | "over";

/** In memory only, so it plays again on the next visit but not on every page. */
let played = false;

/** Plays the opening once, unless someone already has a letter here. */
export function useOpening(name: RefObject<HTMLElement | null>) {
  const [stage, setStage] = useState<OpeningStage>(() => (played ? "over" : "waiting"));
  const arriving = useRef<ReturnType<typeof setTimeout>>(undefined);

  const begin = useCallback(() => {
    if (played) return;
    played = true;
    playByItself(true);
    const { stage, content } = useUnsent.getState();
    const plays =
      stage === "writing" &&
      !content &&
      name.current &&
      getScene()?.open(name.current, {
        onCue: sound.open,
        onInvite() {
          setStage("arriving");
          arriving.current = setTimeout(() => setStage("over"), ARRIVING);
        },
        onCut() {
          clearTimeout(arriving.current);
          setStage("over");
        },
      });
    getScene()?.setVeiled(false);
    setStage(plays ? "playing" : "over");
  }, [name]);

  useEffect(() => {
    if (played) return;
    let here = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const patience = (milliseconds: number) =>
      new Promise((resolve) => timers.push(setTimeout(resolve, milliseconds)));
    getScene()?.setVeiled(true);
    const load = async () => {
      const heard = readySound();
      await Promise.all([
        Promise.race([document.fonts.ready, patience(PATIENCE.fonts)]),
        Promise.race([getScene()?.ready, patience(PATIENCE.drawings)]),
      ]);
      // Without an opening there is nothing to wait for.
      if (!here || !getScene()?.canOpen()) return here && begin();
      const silenced = await isSilenced();
      if (!here) return;
      if (silenced) return setStage("asking");
      await Promise.race([heard, patience(PATIENCE.sound)]);
      if (here) begin();
    };
    void load();
    return () => {
      here = false;
      timers.forEach(clearTimeout);
    };
  }, [begin]);

  /** Someone touched the page, so it can be heard from the first moment. */
  const start = useCallback(() => {
    setStage("waiting");
    void wakeSound().then(begin);
  }, [begin]);

  useEffect(() => () => clearTimeout(arriving.current), []);

  useEffect(() => (stage === "over" ? warmUp() : undefined), [stage]);

  return { stage, start };
}
