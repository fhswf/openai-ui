import { describe, it, expect, vi, beforeEach } from "vitest";

// vi.mock() is hoisted above all imports, so anything it references must be
// created with vi.hoisted() to exist at that point.
const { create } = vi.hoisted(() => ({
  // Never resolves: we only want the request, not the streaming response.
  create: vi.fn(() => new Promise<never>(() => undefined)),
}));

vi.mock("openai", () => {
  class OpenAI {
    responses = { create };
  }
  class APIError extends Error {
    status?: number;

    // Same parameters as the real SDK class: status, error, message, headers.
    constructor(status?: number, _error?: unknown, message = "") {
      super(message);
      this.status = status;
    }
  }
  return { default: OpenAI, APIError };
});

vi.mock("../../utils/loginRetry", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../utils/loginRetry")>()),
  redirectToLogin: vi.fn(),
}));

vi.mock("../../../components/ui/toaster", () => ({
  toaster: { create: vi.fn() },
}));
vi.mock("../../component/McpToast", () => ({ showMcpApprovalToast: vi.fn() }));
vi.mock("@sentry/react", () => ({ captureException: vi.fn() }));

import { APIError } from "openai";
import { createResponse } from "../openai";
import { aiHubApiBaseUrl } from "../aiHub";
import { KNOWLEDGE_ONLY_INSTRUCTION } from "../../utils/customGptSettings";
import { redirectToLogin } from "../../utils/loginRetry";
import { toaster } from "../../../components/ui/toaster";
import { OptionActionType } from "../../context/types";

const customGpt = {
  id: "gpt-1",
  name: "Tutor",
  systemPrompt: "Current GPT prompt",
};

function buildGlobal(
  app: number | string,
  gptOverrides: Record<string, unknown> = {},
) {
  return {
    options: {
      account: {},
      general: { customGpts: [{ ...customGpt, ...gptOverrides }] },
      openai: {
        apiKey: "test-key",
        baseUrl: "https://api.example.test/v1",
        model: "gpt-5.4-mini",
        reasoningEffort: "medium",
        tools: new Map<string, unknown>([
          ["Web Search", { type: "web_search_preview" }],
          ["Code Interpreter", { type: "code_interpreter" }],
          // Known but not enabled globally, like a collection only a GPT uses.
          [
            "File Search: Skript",
            { type: "file_search", vector_store_ids: ["vs_skript"] },
          ],
        ]),
        toolsEnabled: new Set(["Web Search"]),
      },
    },
    chat: [
      {
        id: "chat-1",
        app,
        messages: [
          { id: "m1", role: "system", content: "Stored prompt copy" },
          { id: "m2", role: "user", content: "Hello" },
        ],
      },
    ],
    currentChat: 0,
    setState: vi.fn(),
    setIs: vi.fn(),
    setOptions: vi.fn(),
  } as unknown as Parameters<typeof createResponse>[0];
}

// The request every chat without a custom GPT sends today. Later changes for
// per-GPT settings must not alter it.
const globalRequest = {
  model: "gpt-5.4-mini",
  tools: [{ type: "web_search_preview" }],
  tool_choice: "auto",
  input: [
    { role: "system", content: "Stored prompt copy" },
    { role: "user", content: "Hello" },
  ],
  stream: true,
  include: ["web_search_call.action.sources", "code_interpreter_call.outputs"],
  reasoning: { effort: "medium", summary: "detailed" },
};

/** Body of the first request sent to the mocked `responses.create`. */
function sentRequest() {
  const [firstCall] = create.mock.calls as unknown[][];
  return firstCall[0] as typeof globalRequest;
}

describe("createResponse request for chats without a custom GPT", () => {
  beforeEach(() => {
    create.mockClear();
  });

  it.each([
    ["the default chatbot", 0],
    ["a built-in app", 2],
    ["an unknown app id", "deleted-gpt"],
  ])("sends the global settings for %s", async (_label, app) => {
    await createResponse(buildGlobal(app), null);

    expect(create).toHaveBeenCalledTimes(1);
    expect(sentRequest()).toEqual(globalRequest);
  });
});

describe("createResponse request for chats with a custom GPT", () => {
  beforeEach(() => {
    create.mockClear();
  });

  it("uses the current GPT prompt and otherwise the global settings", async () => {
    await createResponse(buildGlobal("gpt-1"), null);

    expect(sentRequest()).toEqual({
      ...globalRequest,
      input: [
        { role: "system", content: "Current GPT prompt" },
        { role: "user", content: "Hello" },
      ],
    });
  });

  it("sends the GPT model, reasoning effort and tools", async () => {
    const global = buildGlobal("gpt-1", {
      model: "gpt-6-luna",
      reasoningEffort: "high",
      tools: ["Code Interpreter"],
    });

    await createResponse(global, null);

    const request = sentRequest();
    expect(request.model).toBe("gpt-6-luna");
    expect(request.reasoning).toEqual({ effort: "high", summary: "detailed" });
    expect(request.tools).toEqual([{ type: "code_interpreter" }]);
  });

  it("omits reasoning for a GPT model without reasoning support", async () => {
    await createResponse(buildGlobal("gpt-1", { model: "gpt-4.1-mini" }), null);

    const request = sentRequest();
    expect(request.model).toBe("gpt-4.1-mini");
    expect(request).not.toHaveProperty("reasoning");
  });

  it("falls back to the global model and skips deleted tools", async () => {
    const global = buildGlobal("gpt-1", {
      model: "unknown-model",
      tools: ["Deleted Tool"],
    });

    await createResponse(global, null);

    const request = sentRequest();
    expect(request.model).toBe("gpt-5.4-mini");
    expect(request.tools).toEqual([]);
  });
});

describe("createResponse request for a custom GPT with knowledge", () => {
  const searchTool = expect.objectContaining({
    type: "function",
    name: "search_documents",
  });

  beforeEach(() => {
    create.mockClear();
  });

  it("adds the document search for the GPT's collections", async () => {
    await createResponse(
      buildGlobal("gpt-1", { knowledgeStoreIds: ["vs_skript"] }),
      null,
    );

    const request = sentRequest();
    expect(request.tools).toEqual([{ type: "web_search_preview" }, searchTool]);
  });

  it("sends the knowledge-only instruction with the GPT prompt", async () => {
    await createResponse(
      buildGlobal("gpt-1", {
        knowledgeStoreIds: ["vs_skript"],
        knowledgeOnly: true,
      }),
      null,
    );

    const request = sentRequest();
    expect(request.input[0]).toEqual({
      role: "system",
      content: `Current GPT prompt\n\n${KNOWLEDGE_ONLY_INSTRUCTION}`,
    });
  });

  it("skips the document search when the collection was deleted", async () => {
    await createResponse(
      buildGlobal("gpt-1", {
        knowledgeStoreIds: ["vs_deleted"],
        knowledgeOnly: true,
      }),
      null,
    );

    const request = sentRequest();
    expect(request.tools).toEqual([{ type: "web_search_preview" }]);
    expect(request.input[0].content).toBe("Current GPT prompt");
  });

  it("keeps the request of chats without a GPT unchanged", async () => {
    await createResponse(buildGlobal(0), null);

    expect(sentRequest()).toEqual(globalRequest);
  });
});

describe("createResponse with an unauthorized request", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  /** Lets the rejected request run through the promise chain to handleError. */
  async function flushPromises() {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  it("turns the AI hub budget off instead of redirecting to the login when the hub rejects the key", async () => {
    create.mockRejectedValueOnce(
      new APIError(
        401,
        undefined,
        "Invalid proxy server token passed",
        undefined,
      ),
    );
    const global = buildGlobal(0);
    Object.assign(global.options.openai, {
      apiKey: "sk-deleted-hub-key",
      baseUrl: aiHubApiBaseUrl,
      aiHubEnabled: true,
      aiHubApiKey: "sk-deleted-hub-key",
    });

    await createResponse(global, null);

    await vi.waitFor(() =>
      expect(global.setOptions).toHaveBeenCalledWith({
        type: OptionActionType.OPENAI,
        data: expect.objectContaining({ aiHubEnabled: false, aiHubApiKey: "" }),
      }),
    );
    expect(toaster.create).toHaveBeenCalledWith(
      expect.objectContaining({ type: "info" }),
    );
    expect(redirectToLogin).not.toHaveBeenCalled();
  });

  it("still redirects to the login when the app's own API reports an expired session", async () => {
    create.mockRejectedValueOnce(
      new APIError(401, undefined, "Unauthorized", undefined),
    );
    const global = buildGlobal(0);
    global.options.openai.baseUrl = "/api/v1";

    await createResponse(global, null);
    await flushPromises();

    expect(redirectToLogin).toHaveBeenCalledWith({ retry: true });
    expect(global.setOptions).not.toHaveBeenCalled();
  });
});
