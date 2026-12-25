import { type RefObject, useEffect } from "react";
import { getScene } from "../effects/scene/scene";

/** The tree or the lamp steps back if these words reach it. */
export function useWordsAbove(words: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const { current } = words;
    if (!current?.parentElement) return;
    const sizes = new ResizeObserver(() =>
      getScene()?.setWords(current.offsetTop + current.offsetHeight),
    );
    sizes.observe(current.parentElement);
    return () => sizes.disconnect();
  }, [words]);
}
