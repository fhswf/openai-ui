/**
 * Treats an empty text like a missing one, so callers can fall back with `??`:
 * `nonEmpty(name) ?? "Default"`.
 */
export function nonEmpty(value: string | undefined): string | undefined {
  return value === "" ? undefined : value;
}
