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

describe("MessageRender code snippet copy buttons", () => {
  let container: HTMLDivElement;
  let root: Root;
  let writeText: ReturnType<typeof vi.fn>;

  function render(source: string) {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => {
      root.render(
        <ChakraProvider value={defaultSystem}>
          <MessageRender>{source}</MessageRender>
        </ChakraProvider>,
      );
    });
  }

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(markdown);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.unstubAllGlobals();
  });

  function copyButtons() {
    return Array.from(container.querySelectorAll<HTMLElement>(".copy"));
  }

  async function clickCopyButton(index: number) {
    const button = copyButtons().at(index);
    if (!button) {
      throw new Error(`Copy button ${index} not found`);
    }
    await act(async () => {
      button.click();
      await Promise.resolve();
    });
  }

  it("renders one copy button per fenced code block", () => {
    expect(copyButtons()).toHaveLength(2);
  });

  it("copies the snippet that owns the clicked button", async () => {
    await clickCopyButton(0);

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0][0]).toBe("const first = 1;");
  });

  it("copies the last snippet when its own button is clicked", async () => {
    await clickCopyButton(1);

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0][0]).toBe("const second = 2;");
  });

  it("copies each snippet from a message with three code blocks", async () => {
    act(() => {
      root.unmount();
    });
    container.remove();

    render(
      [
        "```js",
        "const a = 1;",
        "```",
        "",
        "```js",
        "const b = 2;",
        "```",
        "",
        "```js",
        "const c = 3;",
        "```",
      ].join("\n"),
    );

    expect(copyButtons()).toHaveLength(3);

    await clickCopyButton(0);
    expect(writeText).toHaveBeenLastCalledWith("const a = 1;");

    await clickCopyButton(1);
    expect(writeText).toHaveBeenLastCalledWith("const b = 2;");

    await clickCopyButton(2);
    expect(writeText).toHaveBeenLastCalledWith("const c = 3;");
  });
});
