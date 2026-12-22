import { create, type StateCreator } from "zustand";

export type Stage = "writing" | "releasing" | "closing";

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Where the letter sat on screen. Shapes only, never text. */
export interface LetterTrace {
  sheet: Rect;
  lines: Rect[];
}

export const MAX_LETTER_LENGTH = 10_000;
export const COUNT_VISIBLE_FROM = 9_000;

interface UnsentData {
  stage: Stage;
  content: string;
  trace: LetterTrace | null;
  /** Rotates the closing message from one letter to the next. */
  closingIndex: number;
}

interface UnsentActions {
  setContent: (value: string) => void;
  release: (trace: LetterTrace) => void;
  finishRelease: () => void;
  writeAnother: () => void;
}

export type UnsentState = UnsentData & UnsentActions;

const EMPTY = { content: "", trace: null };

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
    release: (trace) => {
      if (canRelease(get().content))
        from("writing", () => ({ ...EMPTY, trace, stage: "releasing" }));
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
