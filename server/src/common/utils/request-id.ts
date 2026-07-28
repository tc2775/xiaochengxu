import { randomUUID } from 'crypto';

/** Max length for inbound x-request-id */
export const REQUEST_ID_MAX_LENGTH = 64;

/** Safe chars only: letters, digits, underscore, hyphen */
const SAFE_REQUEST_ID = /^[A-Za-z0-9_-]+$/;

export function createRequestId(): string {
  return randomUUID();
}

/** Accept client id when safe; otherwise generate a new one */
export function resolveRequestId(raw: unknown): string {
  if (typeof raw !== 'string') {
    return createRequestId();
  }
  const value = raw.trim();
  if (
    !value ||
    value.length > REQUEST_ID_MAX_LENGTH ||
    !SAFE_REQUEST_ID.test(value)
  ) {
    return createRequestId();
  }
  return value;
}

/** Pathname only — strip query string */
export function pathnameOnly(url?: string): string {
  if (!url) return '';
  const noHash = url.split('#')[0] || '';
  const q = noHash.indexOf('?');
  return q >= 0 ? noHash.slice(0, q) : noHash;
}
