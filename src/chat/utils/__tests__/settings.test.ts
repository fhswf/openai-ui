import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Chat, GlobalState } from "../../context/types";
import { initState } from "../../context/initState";
import { toaster } from "../../../components/ui/toaster";
import { CHAT_HISTORY_KEY, SESSION_KEY, saveState } from "../settings";

vi.mock("../../../components/ui/toaster", () => ({
  toaster: { create: vi.fn() },
}));

function buildState(zkLazyHistory: boolean, chat: Chat[]): GlobalState {
  return {
    ...initState,
    chat,
    options: {
      ...initState.options,
      general: { ...initState.options.general, zkLazyHistory },
    },
  };
}

function makeVaultChat(): Chat {
  return {
    id: "c1",
    title: "Chat",
    app: 0,
    ct: 1,
    messages: [
      { id: "m1", role: "user", content: "hello" },
      { id: "m2", role: "assistant", content: "hi" },
    ],
    vault: {
      rev: 1,
      ownerId: "user-1",
      messageCount: 2,
      preview: "hello",
      updatedAt: 1,
    },
  };
}

describe("saveState with lazy vault history", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("drops the transcripts of vault chats from localStorage", () => {
    saveState(buildState(true, [makeVaultChat()]));

    const stored = JSON.parse(localStorage.getItem(CHAT_HISTORY_KEY)!);
    expect(stored[0].messages).toEqual([]);
    expect(stored[0].vault).toMatchObject({ rev: 1, messageCount: 2 });
  });

  it("keeps transcripts when lazy history is disabled", () => {
    saveState(buildState(false, [makeVaultChat()]));

    const stored = JSON.parse(localStorage.getItem(CHAT_HISTORY_KEY)!);
    expect(stored[0].messages).toHaveLength(2);
  });

  it("keeps local-only chats untouched", () => {
    const localChat: Chat = {
      id: "local",
      title: "Local",
      app: 0,
      ct: 1,
      messages: [{ id: "m1", role: "user", content: "keep me" }],
    };
    saveState(buildState(true, [localChat]));

    const stored = JSON.parse(localStorage.getItem(CHAT_HISTORY_KEY)!);
    expect(stored[0].messages).toHaveLength(1);
  });
});

describe("saveState when the settings cannot be saved", () => {
  const save = () => {
    saveState(buildState(false, []));
  };

  /** Only the settings fail; everything else is still saved. */
  function failForSettings(error: Error) {
    return vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(function (this: Storage, key, value) {
        if (key === SESSION_KEY) throw error;
        // Works like setItem, which is replaced here.
        Reflect.set(this, key, value);
      });
  }

  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    // A successful save resets the "already reported" state.
    save();
    vi.mocked(toaster.create).mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("tells the user once and again after a successful save", () => {
    const quotaError = new DOMException("full", "QuotaExceededError");
    let spy = failForSettings(quotaError);
    save();
    save();
    expect(toaster.create).toHaveBeenCalledTimes(1);
    expect(toaster.create).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error" }),
    );
    // The chats are saved nevertheless.
    expect(localStorage.getItem(CHAT_HISTORY_KEY)).toBe("[]");

    spy.mockRestore();
    save();
    spy = failForSettings(quotaError);
    save();
    expect(toaster.create).toHaveBeenCalledTimes(2);
    spy.mockRestore();
  });

  it("also reports errors other than a full storage", () => {
    failForSettings(new Error("blocked"));
    save();
    expect(toaster.create).toHaveBeenCalledTimes(1);
  });
});
