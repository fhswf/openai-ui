import React, { act } from "react";
import { ChakraProvider, defaultSystem } from "@chakra-ui/react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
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

  beforeAll(() => {
    // jsdom does not implement `innerText`, which the copy button reads.
    Reflect.defineProperty(HTMLElement.prototype, "innerText", {
      configurable: true,
      get() {
        return this.textContent ?? "";
      },
    });
  });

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
    act(() => {
      root.render(
        <ChakraProvider value={defaultSystem}>
          <MessageRender>{markdown}</MessageRender>
        </ChakraProvider>
      );
    });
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

  async function clickCopyButton(button: HTMLElement | undefined) {
    expect(button).toBeDefined();
    await act(async () => {
      button?.click();
      await Promise.resolve();
    });
  }

  it("copies the snippet that owns the clicked button", async () => {
    const [firstButton, secondButton] = copyButtons();
    expect(firstButton).toBeDefined();
    expect(secondButton).toBeDefined();

    await clickCopyButton(firstButton);

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0][0]).toContain("const first = 1;");
    expect(writeText.mock.calls[0][0]).not.toContain("const second = 2;");
  });

  it("copies the last snippet when its own button is clicked", async () => {
    const [firstButton, secondButton] = copyButtons();
    expect(firstButton).toBeDefined();
    expect(secondButton).toBeDefined();

    await clickCopyButton(secondButton);

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0][0]).toContain("const second = 2;");
  });
});
