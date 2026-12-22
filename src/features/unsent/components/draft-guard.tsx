"use client";

import { useEffect } from "react";
import { hasDraft, useUnsent } from "../model/unsent.store";

/** Warns before a refresh or a closed tab takes an unfinished letter. */
export function DraftGuard() {
  const draftAtRisk = useUnsent(hasDraft);

  useEffect(() => {
    if (!draftAtRisk) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [draftAtRisk]);

  return null;
}
