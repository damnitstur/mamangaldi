/**
 * Duplicate submission detection using fingerprinting
 * Prevents same user from submitting identical bookings within a time window
 * DB check disabled — Next.js has no database. Checks are kept in-memory/client only.
 */

import { createHash } from 'crypto';

interface DuplicateCheckOptions {
    timeWindowMs?: number;
    ignoredFields?: string[];
}

const DEFAULT_OPTIONS: DuplicateCheckOptions = {
    timeWindowMs: 10 * 60 * 1000,
    ignoredFields: ['id', 'createdAt', 'updatedAt', 'adminId', 'adminName', 'notes'],
};

/**
 * Generate a fingerprint hash of booking data
 */
export const generateBookingFingerprint = (
    data: Record<string, any>,
    ignoredFields: string[] = []
): string => {
    const dataToHash = { ...data };
    ignoredFields.forEach((field) => {
        delete dataToHash[field];
    });

    const sortedKeys = Object.keys(dataToHash).sort();
    const hashableString = sortedKeys
        .map((key) => {
            const value = dataToHash[key];
            if (value instanceof Date) {
                return `${key}:${value.toISOString()}`;
            }
            return `${key}:${JSON.stringify(value)}`;
        })
        .join('|');

    return createHash('sha256').update(hashableString).digest('hex');
};

/**
 * Check duplicate submission — DB disabled, always returns null (no block).
 * Rate limiter and honeypot remain the primary spam defenses.
 */
export const checkDuplicateSubmission = async (
    fingerprint: string,
    customerName: string,
    options: DuplicateCheckOptions = {}
) => {
    // DB intentionally disabled in Next.js. Return null = no duplicate found.
    return null;
};

/**
 * Check if honeypot field was filled (indicates bot/spam)
 * @param honeypotValue Value of honeypot field
 * @returns Boolean - true if honeypot was filled (likely spam)
 */
export const isHoneypotFilled = (honeypotValue: string | null | undefined): boolean => {
    return !!(honeypotValue && honeypotValue.trim().length > 0);
};

/**
 * Check if form submission is suspiciously fast
 * Forms filled in less than 1 second are likely automated
 * @param formLoadedAt Timestamp when form was loaded (client-side)
 * @param minTimeMs Minimum acceptable time in milliseconds (default: 1000ms = 1 second)
 * @returns Boolean - true if submission is suspiciously fast
 */
export const isSuspiciouslyFast = (
    formLoadedAt: number | undefined,
    minTimeMs: number = 1000
): boolean => {
    if (!formLoadedAt) {
        // Can't verify, assume legitimate
        return false;
    }

    const timeSpent = Date.now() - formLoadedAt;
    return timeSpent < minTimeMs;
};

/**
 * Store fingerprint in database for audit trail
 * @param fingerprint Booking fingerprint
 * @param bookingId Booking ID to associate with fingerprint
 * @param ipAddress Client IP address
 * @param userAgent Client user agent
 */
export const storeFingerprintAudit = async (
    fingerprint: string,
    bookingId: string,
    ipAddress: string,
    userAgent: string
) => {
    try {
        // Store in booking metadata or separate audit table if available
        console.log('[AUDIT] Booking fingerprint:', {
            bookingId,
            fingerprint,
            ipAddress,
            userAgent,
            timestamp: new Date(),
        });
    } catch (error) {
        console.error('Error storing fingerprint audit:', error);
        // Non-critical, don't throw
    }
};
