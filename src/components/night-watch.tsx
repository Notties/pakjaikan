"use client";

import { useEffect, useLayoutEffect } from "react";
import { usePathname } from "next/navigation";
import { lookOutside } from "@/features/unsent/effects/sky";

const EVERY = 10_000;

/** Turns the page to night and back by the clock of this device. */
export function NightWatch() {
  const path = usePathname();

  // Another language is another document to React, which starts out by day.
  useLayoutEffect(lookOutside, [path]);

  useEffect(() => {
    const timer = setInterval(lookOutside, EVERY);
    document.addEventListener("visibilitychange", lookOutside);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", lookOutside);
    };
  }, []);

  return null;
}
