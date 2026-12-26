// Rate limit window helpers. Shared by the Worker (D1) and the mock API (JSON store).

export const RATE_WINDOW_SECONDS = 3600;

export const RATE_LIMITS = {
  booking: 5,
  contact: 10,
  unsubscribe: 10,
  workload: 5,
} as const;

export type RateLimitAction = keyof typeof RATE_LIMITS;

/** Start of the current fixed one-hour window, in epoch seconds. */
export function rateWindowStart(nowMs: number): number {
  return Math.floor(nowMs / 1000 / RATE_WINDOW_SECONDS) * RATE_WINDOW_SECONDS;
}

/** Decide whether a request is allowed, given the current count in this window. */
export function isAllowed(count: number, limit: number): boolean {
  return count < limit;
}

export function rateLimitKey(action: RateLimitAction, clientKeyValue: string): string {
  return `${action}:${clientKeyValue}`;
}

/**
 * In-memory limiter for tests and local tooling. Fixed hourly windows.
 */
export class MemoryRateLimiter {
  private counts = new Map<string, number>();

  hit(key: string, nowMs: number, limit: number): boolean {
    const bucket = `${key}:${rateWindowStart(nowMs)}`;
    const current = this.counts.get(bucket) ?? 0;
    if (current >= limit) return false;
    this.counts.set(bucket, current + 1);
    return true;
  }
}
