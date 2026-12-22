import { beforeEach, describe, expect, test } from "bun:test";
import { createStore, type StoreApi } from "zustand/vanilla";
import {
  canRelease,
  createUnsentState,
  hasDraft,
  MAX_LETTER_LENGTH,
  type LetterTrace,
  type UnsentState,
} from "./unsent.store";

const LETTER = "A fictional letter\nจดหมายสมมติ 💌";
const TRACE: LetterTrace = {
  sheet: { x: 0, y: 0, width: 600, height: 800 },
  lines: [{ x: 40, y: 60, width: 300, height: 30 }],
};

let store: StoreApi<UnsentState>;
const state = () => store.getState();

beforeEach(() => {
  store = createStore<UnsentState>()(createUnsentState);
});

describe("unsent store", () => {
  test("opens ready to write", () => {
    expect(state()).toMatchObject({ stage: "writing", content: "", trace: null });
  });

  test("walks the whole journey and back to an empty sheet", () => {
    state().setContent(LETTER);
    expect(state().content).toBe(LETTER);
    state().release(TRACE);
    expect(state().stage).toBe("releasing");
    state().finishRelease();
    expect(state().stage).toBe("closing");
    state().writeAnother();
    expect(state()).toMatchObject({ stage: "writing", content: "", trace: null });
  });

  test.each(["", "   ", "\n\t \n"])("cannot release a blank letter %#", (text) => {
    state().setContent(text);
    state().release(TRACE);
    expect(canRelease(text)).toBe(false);
    expect(state().stage).toBe("writing");
  });

  test("clears the letter the moment it is released", () => {
    state().setContent(LETTER);
    state().release(TRACE);
    expect(state().content).toBe("");
    expect(JSON.stringify(state())).not.toContain("fictional");
    expect(state().trace).toEqual(TRACE);
    state().finishRelease();
    expect(state().trace).toBeNull();
  });

  test("ignores repeated and out-of-order actions", () => {
    state().finishRelease();
    state().writeAnother();
    expect(state()).toMatchObject({ stage: "writing", closingIndex: 0 });

    state().setContent(LETTER);
    state().release(TRACE);
    state().release({ ...TRACE, lines: [] });
    state().setContent("Too late");
    expect(state()).toMatchObject({ content: "", trace: TRACE });

    state().finishRelease();
    state().finishRelease();
    expect(state().closingIndex).toBe(1);
  });

  test("caps very long letters", () => {
    state().setContent("ก".repeat(MAX_LETTER_LENGTH + 50));
    expect(state().content.length).toBe(MAX_LETTER_LENGTH);
  });

  test("knows when there is a draft to lose", () => {
    expect(hasDraft(state())).toBe(false);
    state().setContent("  ");
    expect(hasDraft(state())).toBe(false);
    state().setContent(LETTER);
    expect(hasDraft(state())).toBe(true);
    state().release(TRACE);
    expect(hasDraft(state())).toBe(false);
  });
});
