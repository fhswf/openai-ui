import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { nonEmpty, snippetText } from "../text";

describe("nonEmpty", () => {
  it("returns undefined for an empty text", () => {
    expect(nonEmpty("")).toBeUndefined();
  });

  it("keeps undefined", () => {
    expect(nonEmpty(undefined)).toBeUndefined();
  });

  it("turns null into undefined", () => {
    expect(nonEmpty(null)).toBeUndefined();
  });

  it("keeps any other text, including whitespace", () => {
    expect(nonEmpty("gpt-6")).toBe("gpt-6");
    expect(nonEmpty(" ")).toBe(" ");
  });
});

describe("snippetText", () => {
  it("drops the newline a fenced block adds", () => {
    expect(snippetText("const first = 1;\n")).toBe("const first = 1;");
  });

  it("keeps newlines inside the snippet", () => {
    expect(snippetText("const a = 1;\nconst b = 2;\n")).toBe(
      "const a = 1;\nconst b = 2;",
    );
  });

  it("joins children that arrive as a list", () => {
    expect(snippetText(["const first", " = 1;"])).toBe("const first = 1;");
  });

  it("reads the text of children that carry markup", () => {
    const snippet = [
      createElement("span", { key: "keyword" }, "const"),
      " nested = 1;",
    ];

    expect(snippetText(snippet)).toBe("const nested = 1;");
  });

  it("reads nested markup to any depth", () => {
    const snippet = createElement(
      "span",
      null,
      createElement("em", null, "deep"),
      " value",
    );

    expect(snippetText(snippet)).toBe("deep value");
  });

  it("skips children that render nothing", () => {
    expect(snippetText([null, undefined, false, "const first = 1;"])).toBe(
      "const first = 1;",
    );
  });
});
