/**
 * Common utilities placeholder.
 * Shared helpers will be added in later tasks.
 */
export function isDefined<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}
