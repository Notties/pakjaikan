import { create, type StateCreator } from "zustand";

export type Stage = "writing" | "releasing" | "closing";

/** What the words looked like as they went. Pixels only, never text. */
export interface LetterPicture {
  canvas: HTMLCanvasElement;
  /** Canvas pixels for each CSS pixel. */
  ratio: number;
  /** The part of the page the words were on, in CSS pixels. */
  left: number;
  top: number;
  width: number;
  height: number;
  /** Holding the button has already faded the letter this far. */
  opacity: number;
}

export const MAX_LETTER_LENGTH = 10_000;
export const COUNT_VISIBLE_FROM = 9_000;

interface UnsentData {
  stage: Stage;
  content: string;
  picture: LetterPicture | null;
  /** Rotates the closing message from one letter to the next. */
  closingIndex: number;
}

interface UnsentActions {
  setContent: (value: string) => void;
  /** Clears the letter at once. Without a picture it goes without an effect. */
  release: (picture: LetterPicture | null) => void;
  finishRelease: () => void;
  writeAnother: () => void;
}

export type UnsentState = UnsentData & UnsentActions;

const EMPTY = { content: "", picture: null };

export const canRelease = (content: string) => content.trim().length > 0;

export const hasDraft = (state: UnsentData) =>
  state.stage === "writing" && canRelease(state.content);

/**
 * Each action only runs from the stage where it makes sense, so a repeated
 * click or a late callback cannot skip or repeat a step.
 */
export const createUnsentState: StateCreator<UnsentState> = (set, get) => {
  const from = (stage: Stage, next: () => Partial<UnsentData>) => {
    if (get().stage === stage) set(next());
  };

  return {
    stage: "writing",
    closingIndex: 0,
    ...EMPTY,

    setContent: (value) =>
      from("writing", () => ({ content: value.slice(0, MAX_LETTER_LENGTH) })),
    release: (picture) => {
      if (canRelease(get().content))
        from("writing", () => ({ ...EMPTY, picture, stage: "releasing" }));
    },
    finishRelease: () =>
      from("releasing", () => ({
        ...EMPTY,
        stage: "closing",
        closingIndex: get().closingIndex + 1,
      })),
    writeAnother: () =>
      from("closing", () => ({ ...EMPTY, stage: "writing" })),
  };
};

/**
 * Memory only. Do not add the `persist` or `devtools` middleware: `persist`
 * writes to browser storage and `devtools` exposes the letter to extensions.
 */
export const useUnsent = create<UnsentState>()(createUnsentState);
