import { type Butterfly, newButterfly } from "./butterfly";
import { type Cat, newCat } from "./cat";
import { type Garden, newGarden } from "./garden";
import { type Guest, newGuest } from "./guest";
import { newPair, type Pair } from "./pair";
import { newWind, type Wind } from "./wind";

/** Everyone in the scene, and what they need to know about each other. */
export interface Life {
  /** Seconds. */
  time: number;
  /** Nobody gets up before the drawings of it are here. */
  awake: boolean;
  /** Seconds into the opening, or null when that is over. */
  opening: number | null;
  /** How far the lamp is on. */
  lamp: number;
  wind: Wind;
  garden: Garden;
  pair: Pair;
  cat: Cat;
  butterfly: Butterfly;
  guest: Guest;
}

export const newLife = (): Life => ({
  time: 0,
  awake: false,
  opening: null,
  lamp: 1,
  wind: newWind(),
  garden: newGarden(),
  pair: newPair(),
  cat: newCat(),
  butterfly: newButterfly(),
  guest: newGuest(),
});

export const TURN = Math.PI * 2;
export const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
