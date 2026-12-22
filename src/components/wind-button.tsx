"use client";

import { toggleWind, useWind } from "@/features/unsent/effects/wind";

export function WindButton({ label }: { label: string }) {
  const on = useWind((state) => state.on);
  return (
    <button
      type="button"
      className="wind"
      aria-pressed={on}
      aria-label={label}
      title={label}
      onClick={toggleWind}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 9h10.5a2.75 2.75 0 1 0-2.6-3.6M3 13h15a2.75 2.75 0 1 1-2.6 3.6M3 17h7.5a2.2 2.2 0 1 1-2 3" />
        {!on && <path d="M4 3l17 18" />}
      </svg>
    </button>
  );
}
