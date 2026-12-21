import { describe, it, expect } from "vitest";
import type { Chat, Options } from "../../context/types";
import {
  KNOWLEDGE_ONLY_INSTRUCTION,
  resolveCustomGptRequest,
} from "../customGptSettings";
import { SKILLS_WITH_KNOWLEDGE_INSTRUCTION } from "../skills";

const customGpt = {
  id: "gpt-1",
  name: "Tutor",
  systemPrompt: "Current prompt",
};

function buildOptions(customGpts: unknown[] = [customGpt]) {
  return {
    general: { customGpts },
    openai: {
      model: "gpt-5.4-mini",
      reasoningEffort: "medium",
      toolsEnabled: new Set(["Web Search", "File Search: Skript"]),
      tools: new Map<string, unknown>([
        ["Web Search", { type: "web_search_preview" }],
        ["Code Interpreter", { type: "code_interpreter" }],
        ["FH SWF", { type: "mcp", server_label: "FH_SWF" }],
        [
          "File Search: Skript",
          { type: "file_search", vector_store_ids: ["vs_skript"] },
        ],
        [
          "File Search: Folien",
          { type: "file_search", vector_store_ids: ["vs_folien"] },
        ],
      ]),
      mcpAuthConfigs: new Map([
        [
          "FH SWF",
          {
            mode: "user-data",
            userData: { scopes: [{ scope: "email" }], consentGranted: false },
          },
        ],
      ]),
    },
    account: {},
  } as unknown as Options;
}

function buildChat(app: number | string) {
  return {
    id: "chat-1",
    app,
    title: "Chat",
    ct: 0,
    messages: [
      { id: "m1", role: "system", content: "Stored copy" },
      { id: "m2", role: "user", content: "Hello" },
    ],
  } as unknown as Chat;
}

describe("resolveCustomGptRequest", () => {
  it("returns the same objects for a chat without custom GPT", () => {
    const options = buildOptions();
    const chat = buildChat(1);

    const result = resolveCustomGptRequest(options, chat);

    expect(result.options).toBe(options);
    expect(result.messages).toBe(chat.messages);
    expect(result.customGpt).toBeUndefined();
  });

  it("uses the current GPT prompt in a GPT chat", () => {
    const chat = buildChat("gpt-1");

    const result = resolveCustomGptRequest(buildOptions(), chat);

    expect(result.customGpt).toBe(customGpt);
    expect(result.messages[0].content).toBe("Current prompt");
    expect(result.messages[1]).toBe(chat.messages[1]);
  });

  it("does not change the stored chat messages", () => {
    const chat = buildChat("gpt-1");

    resolveCustomGptRequest(buildOptions(), chat);

    expect(chat.messages[0].content).toBe("Stored copy");
  });

  it("keeps the stored copy when the GPT was deleted", () => {
    const chat = buildChat("gpt-1");

    const result = resolveCustomGptRequest(buildOptions([]), chat);

    expect(result.customGpt).toBeUndefined();
    expect(result.messages).toBe(chat.messages);
  });

  it("keeps the stored copy when the GPT prompt is empty", () => {
    const options = buildOptions([{ ...customGpt, systemPrompt: "   " }]);
    const chat = buildChat("gpt-1");

    const result = resolveCustomGptRequest(options, chat);

    expect(result.customGpt?.id).toBe("gpt-1");
    expect(result.messages).toBe(chat.messages);
  });
});

describe("resolveCustomGptRequest options", () => {
  it("keeps the global options when the GPT sets no model", () => {
    const options = buildOptions();

    const result = resolveCustomGptRequest(options, buildChat("gpt-1"));

    expect(result.options).toBe(options);
  });

  it("uses the GPT model and reasoning effort", () => {
    const options = buildOptions([
      { ...customGpt, model: "gpt-6-luna", reasoningEffort: "high" },
    ]);

    const result = resolveCustomGptRequest(options, buildChat("gpt-1"));

    expect(result.options.openai.model).toBe("gpt-6-luna");
    expect(result.options.openai.reasoningEffort).toBe("high");
  });

  it("keeps the global model when the GPT sets only the effort", () => {
    const options = buildOptions([{ ...customGpt, reasoningEffort: "low" }]);

    const result = resolveCustomGptRequest(options, buildChat("gpt-1"));

    expect(result.options.openai.model).toBe("gpt-5.4-mini");
    expect(result.options.openai.reasoningEffort).toBe("low");
  });

  it("does not change the global options", () => {
    const options = buildOptions([{ ...customGpt, model: "gpt-6-luna" }]);

    resolveCustomGptRequest(options, buildChat("gpt-1"));

    expect(options.openai.model).toBe("gpt-5.4-mini");
  });

  it("applies the model even when the GPT prompt is empty", () => {
    const options = buildOptions([
      { ...customGpt, systemPrompt: "", model: "gpt-6-luna" },
    ]);

    const result = resolveCustomGptRequest(options, buildChat("gpt-1"));

    expect(result.options.openai.model).toBe("gpt-6-luna");
  });
});

describe("resolveCustomGptRequest tools", () => {
  it("keeps the global tools when the GPT sets no tools", () => {
    const options = buildOptions();

    const result = resolveCustomGptRequest(options, buildChat("gpt-1"));

    expect(result.options.openai.toolsEnabled).toBe(
      options.openai.toolsEnabled,
    );
  });

  it("uses the GPT tools instead of the global tools", () => {
    const options = buildOptions([
      { ...customGpt, tools: ["Code Interpreter"] },
    ]);

    const result = resolveCustomGptRequest(options, buildChat("gpt-1"));

    expect(result.options.openai.toolsEnabled.has("Code Interpreter")).toBe(
      true,
    );
    expect(result.options.openai.toolsEnabled.has("Web Search")).toBe(false);
  });

  it("disables all tools for an empty GPT tool list", () => {
    const options = buildOptions([{ ...customGpt, tools: [] }]);

    const result = resolveCustomGptRequest(options, buildChat("gpt-1"));

    expect(result.options.openai.toolsEnabled.has("Web Search")).toBe(false);
  });

  it("keeps enabled document collections", () => {
    const options = buildOptions([{ ...customGpt, tools: [] }]);

    const result = resolveCustomGptRequest(options, buildChat("gpt-1"));

    expect(result.options.openai.toolsEnabled.has("File Search: Skript")).toBe(
      true,
    );
  });
});

describe("resolveCustomGptRequest fallbacks", () => {
  it("falls back to the global model for an unavailable model", () => {
    const options = buildOptions([{ ...customGpt, model: "unknown-model" }]);

    const result = resolveCustomGptRequest(options, buildChat("gpt-1"));

    expect(result.options.openai.model).toBe("gpt-5.4-mini");
    expect(result.warnings).toEqual([
      { type: "model_unavailable", model: "unknown-model" },
    ]);
  });

  it("falls back to the global model for a retired model", () => {
    const options = buildOptions([{ ...customGpt, model: "gpt-4.1-nano" }]);

    const result = resolveCustomGptRequest(options, buildChat("gpt-1"));

    expect(result.options.openai.model).toBe("gpt-5.4-mini");
  });

  it("reports no warnings for an available model", () => {
    const options = buildOptions([{ ...customGpt, model: "gpt-6-luna" }]);

    const result = resolveCustomGptRequest(options, buildChat("gpt-1"));

    expect(result.warnings).toEqual([]);
  });

  it("skips tools that no longer exist", () => {
    const options = buildOptions([
      { ...customGpt, tools: ["Code Interpreter", "Deleted Tool"] },
    ]);

    const result = resolveCustomGptRequest(options, buildChat("gpt-1"));

    expect(result.options.openai.toolsEnabled.has("Deleted Tool")).toBe(false);
    expect(result.options.openai.toolsEnabled.has("Code Interpreter")).toBe(
      true,
    );
    expect(result.warnings).toEqual([
      { type: "tool_missing", tool: "Deleted Tool" },
    ]);
  });

  it("skips MCP tools that still need a login", () => {
    const options = buildOptions([{ ...customGpt, tools: ["FH SWF"] }]);

    const result = resolveCustomGptRequest(options, buildChat("gpt-1"));

    expect(result.options.openai.toolsEnabled.has("FH SWF")).toBe(false);
    expect(result.warnings).toEqual([
      { type: "mcp_login_required", tool: "FH SWF" },
    ]);
  });
});

describe("resolveCustomGptRequest knowledge", () => {
  const enabled = (options: Options) =>
    resolveCustomGptRequest(options, buildChat("gpt-1")).options.openai
      .toolsEnabled;

  it("uses the GPT collections instead of the global ones", () => {
    const options = buildOptions([
      { ...customGpt, knowledgeStoreIds: ["vs_folien"] },
    ]);

    expect(enabled(options).has("File Search: Folien")).toBe(true);
    expect(enabled(options).has("File Search: Skript")).toBe(false);
  });

  it("keeps the global regular tools when only collections are set", () => {
    const options = buildOptions([
      { ...customGpt, knowledgeStoreIds: ["vs_folien"] },
    ]);

    expect(enabled(options).has("Web Search")).toBe(true);
  });

  it("uses no collections for an empty list", () => {
    const options = buildOptions([{ ...customGpt, knowledgeStoreIds: [] }]);

    expect(enabled(options).has("File Search: Skript")).toBe(false);
  });

  it("keeps the global collections without GPT collections", () => {
    const options = buildOptions([{ ...customGpt, tools: [] }]);

    expect(enabled(options).has("File Search: Skript")).toBe(true);
  });

  it("skips deleted collections with a note", () => {
    const options = buildOptions([
      { ...customGpt, knowledgeStoreIds: ["vs_folien", "vs_deleted"] },
    ]);

    const result = resolveCustomGptRequest(options, buildChat("gpt-1"));

    expect(result.options.openai.toolsEnabled.has("File Search: Folien")).toBe(
      true,
    );
    expect(result.warnings).toEqual([
      { type: "knowledge_missing", storeId: "vs_deleted" },
    ]);
  });
});

describe("resolveCustomGptRequest skills", () => {
  const apa = {
    id: "s1",
    name: "apa",
    description: "When citing",
    instructions: "Use APA",
  };
  const code = { ...apa, id: "s2", name: "code" };
  const draft = { ...apa, id: "s3", name: "draft", instructions: "" };

  /** Resolves a chat with a GPT that uses the given skill selection. */
  function resolveWith(selection: unknown, library?: unknown[]) {
    const options = buildOptions([{ ...customGpt, skills: selection }]);
    return resolveCustomGptRequest(
      {
        ...options,
        general: { ...options.general, skills: library },
      } as unknown as Options,
      buildChat("gpt-1"),
    );
  }

  it("uses no skills when the GPT does not set them", () => {
    expect(resolveWith(undefined, [apa]).skills).toEqual([]);
  });

  it("offers the whole library for all", () => {
    expect(resolveWith("all", [apa, code]).skills).toEqual([apa, code]);
  });

  it("offers only the listed skills", () => {
    expect(resolveWith(["s2"], [apa, code]).skills).toEqual([code]);
    expect(resolveWith([], [apa, code]).skills).toEqual([]);
  });

  it("skips deleted skills with a note", () => {
    const result = resolveWith(["s1", "s9"], [apa]);

    expect(result.skills).toEqual([apa]);
    expect(result.warnings).toEqual([{ type: "skill_missing", skillId: "s9" }]);
  });

  it("skips incomplete skills without a note", () => {
    expect(resolveWith("all", [apa, draft]).skills).toEqual([apa]);
    const result = resolveWith(["s3"], [apa, draft]);

    expect(result.skills).toEqual([]);
    expect(result.warnings).toEqual([]);
  });

  it("works with settings saved before skills existed", () => {
    expect(resolveWith("all").skills).toEqual([]);
  });

  it("lists the skills in the system prompt without their instructions", () => {
    const [system] = resolveWith("all", [apa, code]).messages;

    expect(system.content).toMatch(/^Current prompt\n\n/);
    expect(system.content).toContain("- apa: When citing\n- code: ");
    expect(system.content).not.toContain("Use APA");
  });

  it("does not change the prompt without skills", () => {
    expect(resolveWith([], [apa]).messages[0].content).toBe("Current prompt");
  });

  describe("after a skill was loaded in the chat", () => {
    const skillCall = { type: "skill_call", name: "apa", skill_id: "s1" };

    function resolveLoaded(gpt: Record<string, unknown>, library: unknown[]) {
      const options = buildOptions([{ ...customGpt, ...gpt }]);
      const chat = buildChat("gpt-1");
      return resolveCustomGptRequest(
        {
          ...options,
          general: { ...options.general, skills: library },
        } as unknown as Options,
        {
          ...chat,
          messages: [
            ...chat.messages,
            {
              id: "m3",
              role: "assistant",
              content: "Hi",
              toolsUsed: [{ type: "reasoning" }, skillCall],
            },
          ],
        },
      );
    }

    it("keeps its instructions in the prompt and offers only the others", () => {
      const result = resolveLoaded({ skills: "all" }, [apa, code]);

      expect(result.skills).toEqual([code]);
      expect(result.messages[0].content).toContain(
        '<skill name="apa">\nUse APA\n</skill>',
      );
      expect(result.messages[0].content).not.toContain("- apa:");
    });

    it("uses the current instructions after an edit", () => {
      const edited = { ...apa, instructions: "Use APA 7" };

      expect(
        resolveLoaded({ skills: ["s1"] }, [edited]).messages[0].content,
      ).toContain("Use APA 7");
    });

    it("drops the skill when the GPT no longer uses it", () => {
      const result = resolveLoaded({ skills: undefined }, [apa]);

      expect(result.messages[0].content).toBe("Current prompt");
    });

    it("puts the knowledge-only instruction last", () => {
      const { content } = resolveLoaded(
        {
          skills: "all",
          knowledgeStoreIds: ["vs_skript"],
          knowledgeOnly: true,
        },
        [apa, code],
      ).messages[0];

      expect(content).toContain(SKILLS_WITH_KNOWLEDGE_INSTRUCTION);
      expect(String(content).endsWith(KNOWLEDGE_ONLY_INSTRUCTION)).toBe(true);
    });
  });

  it("has no skills in chats without a GPT", () => {
    const result = resolveCustomGptRequest(buildOptions(), buildChat(0));

    expect(result.skills).toEqual([]);
  });
});

describe("resolveCustomGptRequest knowledge only", () => {
  const knowledgeGpt = {
    ...customGpt,
    knowledgeStoreIds: ["vs_folien"],
    knowledgeOnly: true,
  };

  it("appends the instruction to the GPT prompt", () => {
    const result = resolveCustomGptRequest(
      buildOptions([knowledgeGpt]),
      buildChat("gpt-1"),
    );

    expect(result.messages[0].content).toBe(
      `Current prompt\n\n${KNOWLEDGE_ONLY_INSTRUCTION}`,
    );
  });

  it("adds a system message when the chat has none", () => {
    const chat = buildChat("gpt-1");
    chat.messages = [{ id: "m2", role: "user", content: "Hello" }];

    const result = resolveCustomGptRequest(buildOptions([knowledgeGpt]), chat);

    expect(result.messages[0]).toMatchObject({
      role: "system",
      content: KNOWLEDGE_ONLY_INSTRUCTION,
    });
    expect(result.messages[1]).toBe(chat.messages[0]);
  });

  it("adds its own system message when the prompt is not plain text", () => {
    const structured = [{ type: "input_text", text: "Stored prompt" }];
    const chat = buildChat("gpt-1");
    chat.messages = [
      { id: "m1", role: "system", content: structured },
      { id: "m2", role: "user", content: "Hello" },
    ];
    const options = buildOptions([{ ...knowledgeGpt, systemPrompt: "" }]);

    const result = resolveCustomGptRequest(options, chat);

    expect(result.messages[0]).toMatchObject({
      role: "system",
      content: KNOWLEDGE_ONLY_INSTRUCTION,
    });
    expect(result.messages[1].content).toBe(structured);
  });

  it("does not restrict the answer without a reachable collection", () => {
    const options = buildOptions([
      { ...knowledgeGpt, knowledgeStoreIds: ["vs_deleted"] },
    ]);

    const result = resolveCustomGptRequest(options, buildChat("gpt-1"));

    expect(result.messages[0].content).toBe("Current prompt");
  });

  it("ignores the option without own collections", () => {
    const options = buildOptions([
      { ...knowledgeGpt, knowledgeStoreIds: undefined },
    ]);

    const result = resolveCustomGptRequest(options, buildChat("gpt-1"));

    expect(result.messages[0].content).toBe("Current prompt");
  });

  it("does nothing when the option is off", () => {
    const options = buildOptions([{ ...knowledgeGpt, knowledgeOnly: false }]);

    const result = resolveCustomGptRequest(options, buildChat("gpt-1"));

    expect(result.messages[0].content).toBe("Current prompt");
  });

  it("does not change the stored chat messages", () => {
    const chat = buildChat("gpt-1");

    resolveCustomGptRequest(buildOptions([knowledgeGpt]), chat);

    expect(chat.messages[0].content).toBe("Stored copy");
  });
});
