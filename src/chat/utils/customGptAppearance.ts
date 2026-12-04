import type { CustomGpt } from "../context/types";

export const CUSTOM_GPT_ICON_KEYS = [
  "sparkles",
  "book",
  "graduation",
  "code",
  "pen",
  "flask",
  "globe",
  "message",
] as const;

export type CustomGptIconKey = (typeof CUSTOM_GPT_ICON_KEYS)[number];

export const CUSTOM_GPT_COLORS = [
  "gray",
  "blue",
  "teal",
  "green",
  "purple",
  "pink",
  "orange",
  "red",
] as const;

export type CustomGptColor = (typeof CUSTOM_GPT_COLORS)[number];

/** Valid icon and color for a GPT, falling back to the defaults. */
export function resolveCustomGptAppearance(
  customGpt: Pick<CustomGpt, "icon" | "color">,
): { icon: CustomGptIconKey; color: CustomGptColor } {
  const icon =
    CUSTOM_GPT_ICON_KEYS.find((key) => key === customGpt.icon) ?? "sparkles";
  const color =
    CUSTOM_GPT_COLORS.find((key) => key === customGpt.color) ?? "gray";
  return { icon, color };
}
