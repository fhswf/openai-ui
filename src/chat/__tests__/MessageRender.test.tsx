import React, { act } from "react";
import { ChakraProvider, defaultSystem } from "@chakra-ui/react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MessageRender } from "../MessageRender";

vi.mock("../context", () => ({
  useGlobal: () => ({ options: { general: { theme: "light" } } }),
}));

vi.mock("react-i18next", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-i18next")>();
  return {
    ...actual,
    useTranslation: () => ({ t: (key: string) => key }),
  };
});

const markdown = [
  "First snippet:",
  "",
  "```js",
  "const first = 1;",
  "```",
  "",
  "Second snippet:",
  "",
  "```js",
  "const second = 2;",
  "```",
].join("\n");

const threeSnippetMarkdown = [
  "First snippet:",
  "",
  "```js",
  "const first = 1;",
  "```",
  "",
  "- A list item with its own snippet:",
  "",
  "  ```py",
  "  second = 2",
  "  ```",
  "",
  "Third snippet:",
  "",
  "```js",
  "const third = 3;",
  "```",
].join("\n");

const nestedMarkdown = [
  "First snippet:",
  "",
  "```js",
  "const first = 1;",
  "```",
  "",
  "Nested snippet:",
  "",
  '<pre><code class="language-js"><span>const</span> nested = 1;</code></pre>',
].join("\n");

describe("MessageRender code snippet copy buttons", () => {
  let container: HTMLDivElement;
  let root: Root;
  let writeText: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.unstubAllGlobals();
  });

  function renderMarkdown(source: string) {
    act(() => {
      root.render(
        <ChakraProvider value={defaultSystem}>
          <MessageRender>{source}</MessageRender>
        </ChakraProvider>,
      );
    });
  }

  function copyButtons() {
    return Array.from(container.querySelectorAll<HTMLElement>(".copy"));
  }

  async function clickCopyButton(index: number, expectedCount = 2) {
    const buttons = copyButtons();
    expect(buttons).toHaveLength(expectedCount);
    const button = buttons.at(index);
    if (!button) {
      throw new Error(`Copy button ${index} not found`);
    }
    await act(async () => {
      button.click();
      await Promise.resolve();
    });
  }

  it("copies the snippet that owns the clicked button", async () => {
    renderMarkdown(markdown);
    await clickCopyButton(0);

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0][0]).toBe("const first = 1;");
  });

  it("copies the last snippet when its own button is clicked", async () => {
    renderMarkdown(markdown);
    await clickCopyButton(1);

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0][0]).toBe("const second = 2;");
  });

  it("binds every button to its own snippet in a message with several snippets", async () => {
    renderMarkdown(threeSnippetMarkdown);

    const expected = ["const first = 1;", "second = 2", "const third = 3;"];
    for (const [index, text] of expected.entries()) {
      await clickCopyButton(index, expected.length);
      expect(writeText).toHaveBeenLastCalledWith(text);
    }
  });

  it("copies a snippet whose content is split into nested elements", async () => {
    renderMarkdown(nestedMarkdown);
    await clickCopyButton(1);

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0][0]).toBe("const nested = 1;");
  });
});
