import { create, type StateCreator } from "zustand";

export type Stage = "welcome" | "writing" | "review" | "releasing" | "closure";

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
export const MAX_RECIPIENT_LENGTH = 80;

interface UnsentData {
  stage: Stage;
  recipient: string;
  content: string;
  trace: LetterTrace | null;
  /** Rotates the closing message from one letter to the next. */
  closingIndex: number;
}

interface UnsentActions {
  begin: () => void;
  setRecipient: (value: string) => void;
  setContent: (value: string) => void;
  review: () => void;
  keepWriting: () => void;
  release: (trace: LetterTrace) => void;
  finishRelease: () => void;
  discard: () => void;
  writeAnother: () => void;
  goHome: () => void;
}

export type UnsentState = UnsentData & UnsentActions;

const EMPTY = { recipient: "", content: "", trace: null };

export const canReview = (content: string) => content.trim().length > 0;

export const hasDraft = (state: UnsentData) =>
  (state.stage === "writing" || state.stage === "review") &&
  (state.content.trim().length > 0 || state.recipient.trim().length > 0);

/**
 * Each action only runs from the stages where it makes sense, so a repeated
 * click or a late callback cannot skip or repeat a step.
 */
export const createUnsentState: StateCreator<UnsentState> = (set, get) => {
  const from = (stages: Stage[], next: () => Partial<UnsentData>) => {
    if (stages.includes(get().stage)) set(next());
  };

  return {
    stage: "welcome",
    closingIndex: 0,
    ...EMPTY,

    begin: () => from(["welcome"], () => ({ ...EMPTY, stage: "writing" })),
    setRecipient: (value) =>
      from(["writing"], () => ({
        recipient: value.slice(0, MAX_RECIPIENT_LENGTH),
      })),
    setContent: (value) =>
      from(["writing"], () => ({ content: value.slice(0, MAX_LETTER_LENGTH) })),
    review: () => {
      if (canReview(get().content))
        from(["writing"], () => ({ stage: "review" }));
    },
    keepWriting: () => from(["review"], () => ({ stage: "writing" })),
    release: (trace) =>
      from(["review"], () => ({ ...EMPTY, trace, stage: "releasing" })),
    finishRelease: () =>
      from(["releasing"], () => ({
        ...EMPTY,
        stage: "closure",
        closingIndex: get().closingIndex + 1,
      })),
    discard: () =>
      from(["writing", "review"], () => ({ ...EMPTY, stage: "welcome" })),
    writeAnother: () =>
      from(["closure"], () => ({ ...EMPTY, stage: "writing" })),
    goHome: () => from(["closure"], () => ({ ...EMPTY, stage: "welcome" })),
  };
};

/**
 * Memory only. Do not add the `persist` or `devtools` middleware: `persist`
 * writes to browser storage and `devtools` exposes the letter to extensions.
 */
export const useUnsent = create<UnsentState>()(createUnsentState);
