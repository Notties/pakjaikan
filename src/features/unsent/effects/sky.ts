import { create } from "zustand";

/** Hours. The lamp is lit from dusk to dawn, by the clock of this device. */
const DUSK = 18.5;
const DAWN = 5.5;
const PAPER = { day: "#ffffff", night: "#262d4a" };

const hourNow = () => {
  const now = new Date();
  return now.getHours() + now.getMinutes() / 60;
};

/** Runs in the head of the page, so that a night never starts with a white flash. */
export const NIGHT_BEFORE_PAINT = `{const d=new Date(),h=d.getHours()+d.getMinutes()/60;if(h>=${DUSK}||h<${DAWN})document.documentElement.dataset.night=""}`;

/** In memory only. The styles follow the same thing on the `html` element. */
export const useSky = create<{ night: boolean }>()(() => ({ night: false }));

/** Looks at the clock, and lets the page and the scene know if it got dark. */
export function lookOutside() {
  const hour = hourNow();
  const night = hour >= DUSK || hour < DAWN;
  document.documentElement.toggleAttribute("data-night", night);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", night ? PAPER.night : PAPER.day);
  if (useSky.getState().night !== night) useSky.setState({ night });
}
