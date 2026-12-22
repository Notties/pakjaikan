import { useSyncExternalStore } from "react";
import { useUnsent } from "../model/unsent.store";

/** Drawn once for each load of the site, because nothing is remembered. */
const luck = Math.random();
const never = () => () => {};

/** A few easy words under the drawing. Each visit and each letter has others. */
export function Aside({ lines }: { lines: string[] }) {
  // The page is built ahead, so its first line is the same for everyone. It
  // stays hidden until this device has picked its own.
  const start = useSyncExternalStore(
    never,
    () => Math.floor(luck * lines.length),
    () => null,
  );
  const letters = useUnsent((state) => state.closingIndex);

  return (
    <p className="aside" data-picked={start !== null || undefined}>
      {lines[((start ?? 0) + letters) % lines.length]}
    </p>
  );
}
