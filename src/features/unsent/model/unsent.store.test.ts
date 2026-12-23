import { beforeEach, describe, expect, test } from "bun:test";
import { createStore, type StoreApi } from "zustand/vanilla";
import {
  canRelease,
  createUnsentState,
  hasDraft,
  MAX_LETTER_LENGTH,
  type LetterPicture,
  type UnsentState,
} from "./unsent.store";

const LETTER = "A fictional letter\nจดหมายสมมติ 💌";
const PICTURE: LetterPicture = {
  canvas: {} as HTMLCanvasElement,
  ratio: 1,
  left: 0,
  top: 0,
  width: 0,
  height: 0,
  opacity: 0.55,
};

let store: StoreApi<UnsentState>;
const state = () => store.getState();

beforeEach(() => {
  store = createStore<UnsentState>()(createUnsentState);
});

describe("unsent store", () => {
  test("opens ready to write", () => {
    expect(state()).toMatchObject({ stage: "writing", content: "", picture: null });
  });

  test("walks the whole journey and back to an empty sheet", () => {
    state().setContent(LETTER);
    expect(state().content).toBe(LETTER);
    state().release(PICTURE);
    expect(state().stage).toBe("releasing");
    state().finishRelease();
    expect(state().stage).toBe("closing");
    state().writeAnother();
    expect(state()).toMatchObject({ stage: "writing", content: "", picture: null });
  });

  test.each(["", "   ", "\n\t \n"])("cannot release a blank letter %#", (text) => {
    state().setContent(text);
    state().release(PICTURE);
    expect(canRelease(text)).toBe(false);
    expect(state().stage).toBe("writing");
  });

  test("clears the letter the moment it is released", () => {
    state().setContent(LETTER);
    state().release(PICTURE);
    expect(state().content).toBe("");
    expect(JSON.stringify(state())).not.toContain("fictional");
    expect(state().picture).toBe(PICTURE);
    state().finishRelease();
    expect(state().picture).toBeNull();
  });

  test("ignores repeated and out-of-order actions", () => {
    state().finishRelease();
    state().writeAnother();
    expect(state()).toMatchObject({ stage: "writing", closingIndex: 0 });

    state().setContent(LETTER);
    state().release(PICTURE);
    state().release({ ...PICTURE, opacity: 1 });
    state().setContent("Too late");
    expect(state()).toMatchObject({ content: "", picture: PICTURE });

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
    state().release(PICTURE);
    expect(hasDraft(state())).toBe(false);
  });

  test("lets go without a picture of the words", () => {
    state().setContent(LETTER);
    state().release(null);
    expect(state()).toMatchObject({ stage: "releasing", content: "", picture: null });
  });
});
