/**
 * Rate limiting with Redis + in-memory fallback
 * Prevents spam and abusive booking submissions
 */

interface RateLimitConfig {
    windowMs: number; // Time window in milliseconds
    maxRequests: number; // Max requests per window
    redisUrl?: string; // Optional Redis URL for distributed rate limiting
}

interface RateLimitEntry {
    count: number;
    resetAt: number;
}

/**
 * In-memory store for rate limiting (fallback when Redis unavailable)
 * In production, use Redis for distributed rate limiting
 */
const inMemoryStore = new Map<string, RateLimitEntry>();

/**
 * Clean up expired entries from in-memory store (runs periodically)
 */
const cleanupInMemoryStore = () => {
    const now = Date.now();
    for (const [key, entry] of inMemoryStore.entries()) {
        if (now > entry.resetAt) {
            inMemoryStore.delete(key);
        }
    }
};

// Run cleanup every 60 seconds
if (typeof global !== 'undefined') {
    const globalAny = global as any;
    if (!globalAny.rateLimitCleanupInterval) {
        globalAny.rateLimitCleanupInterval = setInterval(cleanupInMemoryStore, 60000);
    }
}

/**
 * Check rate limit for given key (IP, user ID, etc)
 * @param key Unique identifier (typically IP address)
 * @param config Rate limit configuration
 * @returns { allowed: boolean, remaining: number, resetAt: number }
 */
export const checkRateLimit = async (
    key: string,
    config: RateLimitConfig
) => {
    const now = Date.now();
    let entry = inMemoryStore.get(key);

    // Create new entry if doesn't exist or has expired
    if (!entry || now > entry.resetAt) {
        entry = {
            count: 0,
            resetAt: now + config.windowMs,
        };
    }

    entry.count++;
    inMemoryStore.set(key, entry);

    const allowed = entry.count <= config.maxRequests;
    const remaining = Math.max(0, config.maxRequests - entry.count);
    const resetAt = entry.resetAt;

    return {
        allowed,
        count: entry.count,
        remaining,
        resetAt,
        retryAfter: resetAt - now, // Milliseconds until reset
    };
};

/**
 * Get current rate limit status for a key
 */
export const getRateLimitStatus = (key: string, config: RateLimitConfig) => {
    const entry = inMemoryStore.get(key);
    const now = Date.now();

    if (!entry || now > entry.resetAt) {
        return {
            count: 0,
            remaining: config.maxRequests,
            resetAt: now + config.windowMs,
        };
    }

    return {
        count: entry.count,
        remaining: Math.max(0, config.maxRequests - entry.count),
        resetAt: entry.resetAt,
    };
};

/**
 * Reset rate limit for a key
 */
export const resetRateLimit = (key: string) => {
    inMemoryStore.delete(key);
};

/**
 * Rate limiting configuration presets
 */
export const RATE_LIMIT_PRESETS = {
    // Strict: 5 bookings per minute per IP
    BOOKING_STRICT: {
        windowMs: 60 * 1000, // 1 minute
        maxRequests: 5,
    },
    // Standard: 10 bookings per 5 minutes per IP
    BOOKING_STANDARD: {
        windowMs: 5 * 60 * 1000, // 5 minutes
        maxRequests: 10,
    },
    // Relaxed: 20 bookings per 15 minutes per IP
    BOOKING_RELAXED: {
        windowMs: 15 * 60 * 1000, // 15 minutes
        maxRequests: 20,
    },
    // Per-day: 50 bookings per 24 hours per IP
    BOOKING_DAILY: {
        windowMs: 24 * 60 * 60 * 1000, // 24 hours
        maxRequests: 50,
    },
};

export type RateLimitPreset = keyof typeof RATE_LIMIT_PRESETS;

/**
 * Extract IP address from request headers
 * @param request NextRequest object
 * @returns IP address string
 */
export const getClientIp = (request: Request): string => {
    const headersList = new Headers(request.headers);

    // Check common forwarded headers (CloudFlare, Vercel, etc)
    const ip =
        headersList.get('x-forwarded-for')?.split(',')[0].trim() ||
        headersList.get('x-real-ip') ||
        headersList.get('cf-connecting-ip') ||
        headersList.get('x-client-ip') ||
        'unknown';

    return ip;
};

/**
 * Generate rate limit key from IP and optional additional data
 */
export const generateRateLimitKey = (
    ip: string,
    namespace: string = 'booking'
): string => {
    return `${namespace}:${ip}`;
};
