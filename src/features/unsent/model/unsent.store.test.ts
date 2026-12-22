import { beforeEach, describe, expect, test } from "bun:test";
import { createStore, type StoreApi } from "zustand/vanilla";
import {
  canReview,
  createUnsentState,
  hasDraft,
  MAX_LETTER_LENGTH,
  type LetterTrace,
  type UnsentState,
} from "./unsent.store";

const TRACE: LetterTrace = {
  sheet: { x: 0, y: 0, width: 600, height: 800 },
  lines: [{ x: 40, y: 60, width: 300, height: 30 }],
};

let store: StoreApi<UnsentState>;
const state = () => store.getState();

const writeLetter = () => {
  state().begin();
  state().setRecipient("Test Person");
  state().setContent("A fictional letter\nจดหมายสมมติ 💌");
};

beforeEach(() => {
  store = createStore<UnsentState>()(createUnsentState);
});

describe("unsent store", () => {
  test("starts on the welcome stage with nothing written", () => {
    expect(state()).toMatchObject({
      stage: "welcome",
      recipient: "",
      content: "",
      trace: null,
    });
  });

  test("walks the whole journey", () => {
    writeLetter();
    expect(state().stage).toBe("writing");
    state().review();
    expect(state().stage).toBe("review");
    state().release(TRACE);
    expect(state().stage).toBe("releasing");
    state().finishRelease();
    expect(state().stage).toBe("closure");
    state().goHome();
    expect(state().stage).toBe("welcome");
  });

  test.each(["", "   ", "\n\t \n"])("cannot review a blank letter %#", (text) => {
    state().begin();
    state().setContent(text);
    state().review();
    expect(canReview(text)).toBe(false);
    expect(state().stage).toBe("writing");
  });

  test("keeps the draft when going back to writing", () => {
    writeLetter();
    state().review();
    state().keepWriting();
    expect(state()).toMatchObject({
      stage: "writing",
      recipient: "Test Person",
      content: "A fictional letter\nจดหมายสมมติ 💌",
    });
  });

  test("clears every written field the moment a letter is released", () => {
    writeLetter();
    state().review();
    state().release(TRACE);
    expect(state().recipient).toBe("");
    expect(state().content).toBe("");
    expect(JSON.stringify(state())).not.toContain("fictional");
    expect(state().trace).toEqual(TRACE);
    state().finishRelease();
    expect(state().trace).toBeNull();
  });

  test("ignores repeated and out-of-order actions", () => {
    state().release(TRACE);
    state().finishRelease();
    state().review();
    expect(state().stage).toBe("welcome");

    writeLetter();
    state().release(TRACE);
    expect(state().stage).toBe("writing");
    expect(state().content).not.toBe("");

    state().review();
    state().release(TRACE);
    state().release({ ...TRACE, lines: [] });
    expect(state().trace).toEqual(TRACE);
    state().finishRelease();
    const { closingIndex } = state();
    state().finishRelease();
    expect(state().closingIndex).toBe(closingIndex);
  });

  test("discarding clears the letter and returns home", () => {
    writeLetter();
    state().discard();
    expect(state()).toMatchObject({
      stage: "welcome",
      recipient: "",
      content: "",
    });
  });

  test("another letter starts empty", () => {
    writeLetter();
    state().review();
    state().release(TRACE);
    state().finishRelease();
    state().writeAnother();
    expect(state()).toMatchObject({
      stage: "writing",
      recipient: "",
      content: "",
    });
  });

  test("caps very long letters", () => {
    state().begin();
    state().setContent("ก".repeat(MAX_LETTER_LENGTH + 50));
    expect(state().content.length).toBe(MAX_LETTER_LENGTH);
  });

  test("knows when there is a draft to lose", () => {
    expect(hasDraft(state())).toBe(false);
    state().begin();
    expect(hasDraft(state())).toBe(false);
    state().setRecipient("Test Person");
    expect(hasDraft(state())).toBe(true);
    state().setContent("Hello");
    state().review();
    expect(hasDraft(state())).toBe(true);
    state().release(TRACE);
    expect(hasDraft(state())).toBe(false);
  });
});
