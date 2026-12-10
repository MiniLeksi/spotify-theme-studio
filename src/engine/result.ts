// A success-or-failure value, so expected failures (a damaged theme file, a refused path) are data, not exceptions.
// Same shape the adapters use (docs/explanation/architecture.md).

/** Either `{ ok: true, value }` or `{ ok: false, error }`. */
export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

/** @example return ok(theme); */
export function ok<T>(value: T): { ok: true; value: T } {
  return { ok: true, value };
}

/** @example return err(['colours.text is missing']); */
export function err<E>(error: E): { ok: false; error: E } {
  return { ok: false, error };
}
