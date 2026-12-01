import type { CustomGpt } from "../context/types";

/** Longest name the GPT editor accepts. */
export const CUSTOM_GPT_NAME_MAX_LENGTH = 32;

/** Inserts a copy of the GPT right after the original. */
export function duplicateCustomGpt(
  customGpts: CustomGpt[],
  id: string,
  newId: string,
  copySuffix: string,
): CustomGpt[] {
  const index = customGpts.findIndex((customGpt) => customGpt.id === id);
  if (index === -1) {
    return customGpts;
  }
  const original = customGpts[index];
  const suffix = ` ${copySuffix}`;
  const baseName = original.name.slice(
    0,
    CUSTOM_GPT_NAME_MAX_LENGTH - suffix.length,
  );
  const copy: CustomGpt = { ...original, id: newId, name: baseName + suffix };
  return [
    ...customGpts.slice(0, index + 1),
    copy,
    ...customGpts.slice(index + 1),
  ];
}
