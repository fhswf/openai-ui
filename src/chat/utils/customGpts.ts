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
  const copy: CustomGpt = {
    ...original,
    id: newId,
    name: baseName + suffix,
    favorite: undefined,
  };
  return [
    ...customGpts.slice(0, index + 1),
    copy,
    ...customGpts.slice(index + 1),
  ];
}

export type MoveDirection = "up" | "down";

/** Swaps the GPT with its neighbour; returns the same list at the edges. */
export function moveCustomGpt(
  customGpts: CustomGpt[],
  id: string,
  direction: MoveDirection,
): CustomGpt[] {
  const index = customGpts.findIndex((customGpt) => customGpt.id === id);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index === -1 || target < 0 || target >= customGpts.length) {
    return customGpts;
  }
  const next = [...customGpts];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** Splits GPTs into favorites and the rest, keeping their order. */
export function splitFavoriteCustomGpts(customGpts: CustomGpt[]): {
  favorites: CustomGpt[];
  others: CustomGpt[];
} {
  return {
    favorites: customGpts.filter((customGpt) => customGpt.favorite),
    others: customGpts.filter((customGpt) => !customGpt.favorite),
  };
}

/** The default GPT if it still exists, otherwise the first one. */
export function getInitialShareGptId(
  customGpts: CustomGpt[],
  defaultId?: string,
): string {
  if (defaultId && customGpts.some((customGpt) => customGpt.id === defaultId)) {
    return defaultId;
  }
  return customGpts[0]?.id ?? "";
}
