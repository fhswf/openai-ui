import { describe, it, expect, vi, beforeEach } from "vitest";

// vi.mock() is hoisted above all imports, so anything it references must be
// created with vi.hoisted() to exist at that point.
const { create, searchVectorStore } = vi.hoisted(() => ({
  create: vi.fn(),
  searchVectorStore: vi.fn(),
}));

vi.mock("openai", () => {
  class OpenAI {
    responses = { create };
  }
  class APIError extends Error {}
  return { default: OpenAI, APIError };
});
vi.mock("../vectorStores", () => ({ searchVectorStore }));
vi.mock("../../../components/ui/toaster", () => ({
  toaster: { create: vi.fn() },
}));
vi.mock("../../component/McpToast", () => ({ showMcpApprovalToast: vi.fn() }));
vi.mock("@sentry/react", () => ({ captureException: vi.fn() }));

import { createResponse } from "../openai";
import { toaster } from "../../../components/ui/toaster";

/**
 * Stands in for the abortable stream of the OpenAI client. "for await" also
 * reads plain iterables.
 */
function streamOf(events: unknown[]) {
  return {
    controller: { abort: vi.fn() },
    [Symbol.iterator]: () => events[Symbol.iterator](),
  };
}

const created = (id: string) => ({
  type: "response.created",
  response: { id },
});

const completed = (id: string, outputTokens: number) => ({
  type: "response.completed",
  response: { id, usage: { input_tokens: 1, output_tokens: outputTokens } },
});

const textDelta = (delta: string) => ({
  type: "response.output_text.delta",
  delta,
});

/** The model calls a function: announced first, complete with "done". */
function functionCall(callId: string, name: string, args: string) {
  const item = {
    type: "function_call",
    id: `fc_${callId}`,
    call_id: callId,
    name,
    arguments: args,
  };
  return [
    { type: "response.output_item.added", item: { ...item, arguments: "" } },
    { type: "response.output_item.done", item },
  ];
}

function buildGlobal() {
  return {
    options: {
      account: {},
      general: { customGpts: [] },
      openai: {
        apiKey: "test-key",
        baseUrl: "https://api.example.test/v1",
        model: "gpt-5.4-mini",
        reasoningEffort: "medium",
        tools: new Map<string, unknown>([
          [
            "File Search: Skript",
            { type: "file_search", vector_store_ids: ["vs_skript"] },
          ],
        ]),
        toolsEnabled: new Set(["File Search: Skript"]),
      },
    },
    chat: [
      {
        id: "chat-1",
        app: 0,
        messages: [{ id: "m1", role: "user", content: "Was ist ein Graph?" }],
      },
    ],
    currentChat: 0,
    setState: vi.fn(),
    setIs: vi.fn(),
    setOptions: vi.fn(),
  };
}

type TestGlobal = ReturnType<typeof buildGlobal>;

/** Sends the chat and waits until the last response has been processed. */
async function runChat(global: TestGlobal) {
  await createResponse(
    global as unknown as Parameters<typeof createResponse>[0],
    null,
  );
  await vi.waitFor(() => {
    expect(global.setIs).toHaveBeenLastCalledWith({
      thinking: false,
      tool: null,
    });
  });
}

/** Body of the n-th request sent to the mocked `responses.create`. */
function sentRequest(index: number) {
  const calls = create.mock.calls as unknown[][];
  return calls.at(index)?.[0] as {
    input: { type: string; call_id: string; output: string }[];
    tools: unknown[];
    previous_response_id?: string;
  };
}

/** The chat's messages; assistant answers also carry the tools they used. */
function messagesOf(global: TestGlobal) {
  return global.chat[0].messages as {
    role: string;
    content: string;
    toolsUsed?: Record<string, unknown>[];
    usage?: unknown;
  }[];
}

/** The model loads a skill and searches at once, then answers with text. */
function mockSkillAndSearchAnswer() {
  create
    .mockResolvedValueOnce(
      streamOf([
        created("resp_1"),
        ...functionCall("call_1", "load_skill", '{"name":"apa"}'),
        ...functionCall("call_2", "search_documents", '{"query":"Graph"}'),
        completed("resp_1", 5),
      ]),
    )
    .mockResolvedValue(
      streamOf([
        created("resp_2"),
        textDelta("Antwort"),
        completed("resp_2", 7),
      ]),
    );
}

/** A chat with a GPT that may load the skill "apa". */
function buildGlobalWithSkill() {
  const global = buildGlobal();
  const skill = {
    id: "s1",
    name: "apa",
    description: "When citing",
    instructions: "Use APA",
  };
  Object.assign(global.options.general, {
    customGpts: [
      { id: "gpt-1", name: "Tutor", systemPrompt: "", skills: "all" },
    ],
    skills: [skill],
  });
  Object.assign(global.chat[0], { app: "gpt-1" });
  return global;
}

describe("client tool loop with the document search", () => {
  beforeEach(() => {
    create.mockReset();
    searchVectorStore.mockReset();
    vi.mocked(toaster.create).mockClear();
    searchVectorStore.mockResolvedValue([
      {
        file_id: "file-1",
        filename: "skript.pdf",
        score: 0.9,
        content: [{ type: "text", text: "Ein Graph besteht aus Knoten." }],
      },
    ]);
  });

  it("answers the call and continues the same response", async () => {
    create
      .mockResolvedValueOnce(
        streamOf([
          created("resp_1"),
          ...functionCall("call_1", "search_documents", '{"query":"Graph"}'),
          completed("resp_1", 5),
        ]),
      )
      .mockResolvedValueOnce(
        streamOf([
          created("resp_2"),
          textDelta("Ein Graph "),
          textDelta("hat Knoten."),
          completed("resp_2", 7),
        ]),
      );
    const global = buildGlobal();

    await runChat(global);

    expect(searchVectorStore).toHaveBeenCalledWith(
      global.options,
      "vs_skript",
      "Graph",
    );
    expect(create).toHaveBeenCalledTimes(2);
    const followUp = sentRequest(1);
    expect(followUp.previous_response_id).toBe("resp_1");
    expect(followUp.tools).toEqual(sentRequest(0).tools);
    expect(followUp.input).toEqual([
      {
        type: "function_call_output",
        call_id: "call_1",
        output: expect.stringContaining("Ein Graph besteht aus Knoten."),
      },
    ]);
  });

  it("puts search and answer into one assistant message", async () => {
    create
      .mockResolvedValueOnce(
        streamOf([
          created("resp_1"),
          ...functionCall("call_1", "search_documents", '{"query":"Graph"}'),
          completed("resp_1", 5),
        ]),
      )
      .mockResolvedValueOnce(
        streamOf([
          created("resp_2"),
          textDelta("Antwort"),
          completed("resp_2", 7),
        ]),
      );
    const global = buildGlobal();

    await runChat(global);

    const messages = messagesOf(global);
    expect(messages.map((message) => message.role)).toEqual([
      "user",
      "assistant",
    ]);
    const answer = messages[1];
    expect(answer.content).toBe("Antwort");
    expect(answer.usage).toEqual({ input_tokens: 1, output_tokens: 7 });
    // Only the search itself is shown, not the technical function call.
    expect(answer.toolsUsed).toEqual([
      expect.objectContaining({
        id: "fs_local_call_1",
        type: "file_search_call",
        status: "completed",
        queries: ["Graph"],
      }),
    ]);
    expect(global.setIs).toHaveBeenCalledWith({
      thinking: true,
      tool: "file_search",
    });
  });

  it("answers several calls of one response together", async () => {
    create
      .mockResolvedValueOnce(
        streamOf([
          created("resp_1"),
          ...functionCall("call_1", "search_documents", '{"query":"Graph"}'),
          ...functionCall("call_2", "search_documents", '{"query":"Baum"}'),
          completed("resp_1", 5),
        ]),
      )
      .mockResolvedValueOnce(
        streamOf([created("resp_2"), completed("resp_2", 7)]),
      );

    await runChat(buildGlobal());

    expect(create).toHaveBeenCalledTimes(2);
    expect(sentRequest(1).input.map((item) => item.call_id)).toEqual([
      "call_1",
      "call_2",
    ]);
  });

  it("supports further calls in the continued response", async () => {
    create
      .mockResolvedValueOnce(
        streamOf([
          created("resp_1"),
          ...functionCall("call_1", "search_documents", '{"query":"Graph"}'),
          completed("resp_1", 5),
        ]),
      )
      .mockResolvedValueOnce(
        streamOf([
          created("resp_2"),
          ...functionCall("call_2", "search_documents", '{"query":"Baum"}'),
          completed("resp_2", 6),
        ]),
      )
      .mockResolvedValueOnce(
        streamOf([
          created("resp_3"),
          textDelta("Fertig"),
          completed("resp_3", 7),
        ]),
      );
    const global = buildGlobal();

    await runChat(global);

    expect(create).toHaveBeenCalledTimes(3);
    expect(sentRequest(2).previous_response_id).toBe("resp_2");
    expect(messagesOf(global)).toHaveLength(2);
    expect(messagesOf(global)[1].toolsUsed).toHaveLength(2);
  });

  it("reports invalid arguments to the model instead of failing", async () => {
    create
      .mockResolvedValueOnce(
        streamOf([
          created("resp_1"),
          ...functionCall("call_1", "search_documents", '{"query":" "}'),
          completed("resp_1", 5),
        ]),
      )
      .mockResolvedValueOnce(
        streamOf([created("resp_2"), completed("resp_2", 7)]),
      );
    const global = buildGlobal();

    await runChat(global);

    expect(searchVectorStore).not.toHaveBeenCalled();
    expect(JSON.parse(sentRequest(1).input[0].output)).toEqual({
      error: "The search query must be a non-empty string.",
    });
    expect(messagesOf(global)[1].toolsUsed).toEqual([
      expect.objectContaining({ type: "file_search_call", status: "failed" }),
    ]);
  });

  it("warns when a collection cannot be searched", async () => {
    searchVectorStore.mockRejectedValue(new Error("offline"));
    create
      .mockResolvedValueOnce(
        streamOf([
          created("resp_1"),
          ...functionCall("call_1", "search_documents", '{"query":"Graph"}'),
          completed("resp_1", 5),
        ]),
      )
      .mockResolvedValueOnce(
        streamOf([created("resp_2"), completed("resp_2", 7)]),
      );

    await runChat(buildGlobal());

    expect(toaster.create).toHaveBeenCalledWith(
      expect.objectContaining({ type: "warning" }),
    );
    expect(create).toHaveBeenCalledTimes(2);
  });

  it("loads a skill and searches documents in one answer", async () => {
    mockSkillAndSearchAnswer();
    const global = buildGlobalWithSkill();

    await runChat(global);

    expect(sentRequest(1).input).toEqual([
      { type: "function_call_output", call_id: "call_1", output: "Use APA" },
      {
        type: "function_call_output",
        call_id: "call_2",
        output: expect.stringContaining("Ein Graph besteht aus Knoten."),
      },
    ]);
    expect(messagesOf(global)[1].toolsUsed).toEqual([
      expect.objectContaining({ type: "skill_call", skill_id: "s1" }),
      expect.objectContaining({ type: "file_search_call" }),
    ]);

    // The next message: the skill stays active and is not offered again.
    global.setIs.mockClear();
    messagesOf(global).push({ role: "user", content: "Kürzer bitte" });
    await runChat(global);

    const next = create.mock.calls[2][0] as {
      input: { role: string; content: string }[];
      tools: { name: string }[];
    };
    expect(next.input[0].role).toBe("system");
    expect(next.input[0].content).toContain("Use APA");
    expect(next.tools.map((tool) => tool.name)).toEqual(["search_documents"]);
    // The answer shows that the skill was active, although nothing was loaded.
    expect(messagesOf(global)[3].toolsUsed).toEqual([
      { type: "skill_active", name: "apa" },
    ]);
  });

  it("leaves other function calls alone", async () => {
    create.mockResolvedValueOnce(
      streamOf([
        created("resp_1"),
        ...functionCall("call_1", "get_weather", '{"city":"Iserlohn"}'),
        completed("resp_1", 5),
      ]),
    );
    const global = buildGlobal();

    await runChat(global);

    expect(create).toHaveBeenCalledTimes(1);
    expect(messagesOf(global)[1].toolsUsed).toEqual([
      expect.objectContaining({ type: "function_call", name: "get_weather" }),
    ]);
  });
});
