interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export interface RateLimitOptions {
  /** Maximum number of requests permitted within the window */
  limit: number;
  /** Time window duration in milliseconds */
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

const globalRateLimitStore = globalThis as unknown as {
  __voluntheusRateLimitStore?: Map<string, RateLimitEntry>;
};

const store =
  globalRateLimitStore.__voluntheusRateLimitStore ??
  (globalRateLimitStore.__voluntheusRateLimitStore = new Map<string, RateLimitEntry>());

const MAX_STORE_ENTRIES = 10_000;

function pruneExpiredEntries(now: number) {
  if (store.size < MAX_STORE_ENTRIES) return;
  for (const [key, entry] of store.entries()) {
    if (entry.resetAt <= now) {
      store.delete(key);
    }
  }
}

/**
 * Lightweight fixed-window in-memory rate limiter suitable for single-instance
 * Next.js deployments (e.g., Hostinger shared Node.js hosting).
 */
export function checkRateLimit(key: string, options: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  pruneExpiredEntries(now);

  const existing = store.get(key);
  if (!existing || existing.resetAt <= now) {
    const resetAt = now + options.windowMs;
    store.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: Math.max(0, options.limit - 1),
      resetAt,
      retryAfterSeconds: Math.ceil(options.windowMs / 1000),
    };
  }

  if (existing.count >= options.limit) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: existing.resetAt,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, options.limit - existing.count),
    resetAt: existing.resetAt,
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

/**
 * Extracts a best-effort client identifier from request headers.
 */
export function getClientIdentifier(headerSource: Headers | null | undefined): string {
  if (!headerSource) return "unknown";
  const forwarded = headerSource.get("x-forwarded-for");
  if (forwarded) {
    const firstIp = forwarded.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }
  const realIp = headerSource.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}
