import { describe, expect, it } from "vitest";
import { nonEmpty } from "../text";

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
