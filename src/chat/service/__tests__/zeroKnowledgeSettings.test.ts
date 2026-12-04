import { describe, it, expect, vi, beforeEach } from "vitest";

const { putSettings } = vi.hoisted(() => ({
  putSettings: vi.fn<(payload: unknown) => Promise<{ rev: number }>>(() =>
    Promise.resolve({ rev: 1 }),
  ),
}));

vi.mock("../chatVault", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../chatVault")>()),
  chatVault: { putSettings },
}));

// Wrapping needs a real public key; the sync logic is what is tested here.
vi.mock("../../utils/zeroKnowledgeCrypto", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../utils/zeroKnowledgeCrypto")>()),
  wrapChatKey: vi.fn(() => Promise.resolve({ wrappedKey: "wrapped" })),
}));

import { initState } from "../../context/initState";
import type { CustomGpt, Options } from "../../context/types";
import {
  mergeSyncedSettings,
  settingsJson,
  syncVaultSettings,
} from "../zeroKnowledgeSettings";

// A GPT that uses every field added for issue #298.
const customGpt: CustomGpt = {
  id: "gpt-1",
  name: "Mathe-Tutor",
  systemPrompt: "Du bist ein Mathe-Tutor.",
  sharePurpose: "Fasse zusammen.",
  shareTitle: "Zusammenfassung",
  botStarts: true,
  model: "gpt-6-luna",
  reasoningEffort: "high",
  tools: ["Web Search"],
  favorite: true,
  icon: "book",
  color: "teal",
  knowledgeStoreIds: ["vs_mathe"],
  knowledgeOnly: true,
};

function buildOptions(): Options {
  return {
    ...initState.options,
    general: {
      ...initState.options.general,
      zkStorage: true,
      customGpts: [customGpt],
      defaultCustomGptId: "gpt-1",
    },
    openai: {
      ...initState.options.openai,
      tools: new Map([
        ["Web Search", { type: "web_search_preview" }],
        [
          "File Search: Skript Mathe",
          { type: "file_search", vector_store_ids: ["vs_mathe"] },
        ],
      ]),
      toolsEnabled: new Set(["Web Search"]),
    },
  } as Options;
}

describe("encrypted settings sync of custom GPTs", () => {
  it("transfers every GPT field to another device", () => {
    const synced = mergeSyncedSettings(
      settingsJson(buildOptions()),
      initState.options,
    );

    expect(synced.general.customGpts).toEqual([customGpt]);
    expect(synced.general.defaultCustomGptId).toBe("gpt-1");
  });

  it("transfers the collection registry the GPT needs", () => {
    const synced = mergeSyncedSettings(
      settingsJson(buildOptions()),
      initState.options,
    );

    expect(synced.openai.tools).toBeInstanceOf(Map);
    expect(synced.openai.tools.get("File Search: Skript Mathe")).toEqual({
      type: "file_search",
      vector_store_ids: ["vs_mathe"],
    });
    expect(synced.openai.toolsEnabled).toEqual(new Set(["Web Search"]));
  });

  it("keeps the vault opt-in device-local", () => {
    const thisDevice = {
      ...initState.options,
      general: { ...initState.options.general, zkStorage: false },
    };

    const synced = mergeSyncedSettings(
      settingsJson(buildOptions()),
      thisDevice,
    );

    expect(synced.general.zkStorage).toBe(false);
  });

  it("detects a changed GPT field so the change is uploaded", () => {
    const options = buildOptions();
    const changed = {
      ...options,
      general: {
        ...options.general,
        customGpts: [{ ...customGpt, favorite: false }],
      },
    };

    expect(settingsJson(changed)).not.toBe(settingsJson(options));
  });
});

describe("syncVaultSettings", () => {
  const userKey = { userId: "user-1", publicKey: "key" } as never;

  beforeEach(() => {
    putSettings.mockClear();
  });

  it("keeps uploading GPT changes after the first upload", async () => {
    const options = buildOptions();
    let state = {
      rev: 0,
      fingerprint: settingsJson(initState.options),
      available: true,
    };

    state = await syncVaultSettings(options, userKey, state);
    const changed = {
      ...options,
      general: {
        ...options.general,
        customGpts: [{ ...customGpt, name: "Physik-Tutor" }],
      },
    };
    state = await syncVaultSettings(changed, userKey, state);

    expect(putSettings).toHaveBeenCalledTimes(2);
    expect(state.available).toBe(true);
  });

  it("skips the upload when nothing changed", async () => {
    const options = buildOptions();
    const state = {
      rev: 1,
      fingerprint: settingsJson(options),
      available: true,
    };

    await syncVaultSettings(options, userKey, state);

    expect(putSettings).not.toHaveBeenCalled();
  });
});
