import { isValidElement, type ReactNode } from "react";

/**
 * Treats an empty text like a missing one, so callers can fall back with `??`:
 * `nonEmpty(name) ?? "Default"`. A `null` (e.g. from the server) counts as
 * missing too.
 */
export function nonEmpty(value: string | null | undefined): string | undefined {
  return value === "" || value === null ? undefined : value;
}

function nodeText(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") {
    return "";
  }
  if (Array.isArray(node)) return node.map(nodeText).join("");
  if (isValidElement(node)) {
    return nodeText((node.props as { children?: ReactNode }).children);
  }
  return String(node);
}

/**
 * Text of a code element's children, without the trailing newline a fenced
 * block adds. Children are walked recursively because a code element can hold
 * markup, in which case its text is spread over several nodes.
 */
export function snippetText(children: ReactNode): string {
  return nodeText(children).replace(/\n$/, "");
}
