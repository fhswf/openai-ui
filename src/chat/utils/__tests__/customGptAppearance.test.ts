import { describe, it, expect } from "vitest";
import { resolveCustomGptAppearance } from "../customGptAppearance";

describe("resolveCustomGptAppearance", () => {
  it("keeps a valid icon and color", () => {
    expect(resolveCustomGptAppearance({ icon: "book", color: "teal" })).toEqual(
      { icon: "book", color: "teal" },
    );
  });

  it("uses the defaults when nothing is set", () => {
    expect(resolveCustomGptAppearance({})).toEqual({
      icon: "sparkles",
      color: "gray",
    });
  });

  it("ignores unknown values, e.g. from an import", () => {
    expect(
      resolveCustomGptAppearance({ icon: "rocket", color: "#ff0000" }),
    ).toEqual({ icon: "sparkles", color: "gray" });
  });
});
