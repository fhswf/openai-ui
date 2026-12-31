/**
 * Treats an empty text like a missing one, so callers can fall back with `??`:
 * `nonEmpty(name) ?? "Default"`. A `null` (e.g. from the server) counts as
 * missing too.
 */
export function nonEmpty(value: string | null | undefined): string | undefined {
  return value === "" || value === null ? undefined : value;
}
