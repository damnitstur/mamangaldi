/**
 * Security logging for booking submissions
 * Logs for monitoring, auditing, and abuse detection
 */

interface BookingLog {
    timestamp: string;
    ipAddress: string;
    userAgent: string | null;
    eventType: string;
    status: 'success' | 'rejected' | 'error' | 'retry';
    reason?: string;
    bookingId?: string;
    customerName?: string;
    villaSlug?: string;
    metadata?: Record<string, any>;
}

/**
 * Log severity levels for monitoring
 */
export enum LogLevel {
    INFO = 'INFO',
    WARNING = 'WARNING',
    ERROR = 'ERROR',
    CRITICAL = 'CRITICAL',
}

/**
 * Format log entry as string for easy parsing
 */
const formatLogEntry = (log: BookingLog, level: LogLevel): string => {
    return JSON.stringify({
        level,
        ...log,
    });
};

/**
 * Log booking submission attempt
 */
export const logBookingSubmission = (
    ipAddress: string,
    event: BookingLog,
    level: LogLevel = LogLevel.INFO
) => {
    const logEntry = formatLogEntry(
        {
            ...event,
        },
        level
    );

    // Choose logging destination based on level
    if (level === LogLevel.CRITICAL || level === LogLevel.ERROR) {
        console.error(logEntry);
    } else if (level === LogLevel.WARNING) {
        console.warn(logEntry);
    } else {
        console.log(logEntry);
    }

    // In production: send to centralized logging service
    // e.g., Sentry, DataDog, LogRocket, etc.
};

/**
 * Log honeypot triggered (likely bot)
 */
export const logHoneypotTriggered = (ipAddress: string, userAgent: string | null) => {
    logBookingSubmission(
        ipAddress,
        {
            timestamp: new Date().toISOString(),
            ipAddress,
            userAgent,
            eventType: 'honeypot_triggered',
            status: 'rejected',
            reason: 'Honeypot field filled - likely automated bot',
            metadata: { threat_level: 'high' },
        },
        LogLevel.WARNING
    );
};

/**
 * Log rate limit exceeded
 */
export const logRateLimitExceeded = (
    ipAddress: string,
    userAgent: string | null,
    count: number,
    maxRequests: number
) => {
    logBookingSubmission(
        ipAddress,
        {
            timestamp: new Date().toISOString(),
            ipAddress,
            userAgent,
            eventType: 'rate_limit_exceeded',
            status: 'rejected',
            reason: `Rate limit exceeded: ${count} > ${maxRequests}`,
            metadata: { requests_made: count, requests_allowed: maxRequests, threat_level: 'medium' },
        },
        LogLevel.WARNING
    );
};

/**
 * Log validation failure
 */
export const logValidationFailure = (
    ipAddress: string,
    userAgent: string | null,
    errors: string[]
) => {
    logBookingSubmission(
        ipAddress,
        {
            timestamp: new Date().toISOString(),
            ipAddress,
            userAgent,
            eventType: 'validation_failed',
            status: 'rejected',
            reason: 'Input validation failed',
            metadata: { errors, threat_level: 'low' },
        },
        LogLevel.INFO
    );
};

/**
 * Log duplicate submission detected
 */
export const logDuplicateDetected = (
    ipAddress: string,
    userAgent: string | null,
    customerName: string,
    villaSlug: string,
    previousSubmissionId: string
) => {
    logBookingSubmission(
        ipAddress,
        {
            timestamp: new Date().toISOString(),
            ipAddress,
            userAgent,
            eventType: 'duplicate_detected',
            status: 'rejected',
            reason: 'Duplicate submission within time window',
            customerName,
            villaSlug,
            metadata: { previous_submission_id: previousSubmissionId, threat_level: 'medium' },
        },
        LogLevel.WARNING
    );
};

/**
 * Log suspicious input detected
 */
export const logSuspiciousInput = (
    ipAddress: string,
    userAgent: string | null,
    field: string,
    reason: string
) => {
    logBookingSubmission(
        ipAddress,
        {
            timestamp: new Date().toISOString(),
            ipAddress,
            userAgent,
            eventType: 'suspicious_input',
            status: 'rejected',
            reason,
            metadata: { affected_field: field, threat_level: 'high' },
        },
        LogLevel.CRITICAL
    );
};

/**
 * Log successful booking
 */
export const logBookingSuccess = (
    ipAddress: string,
    userAgent: string | null,
    bookingId: string,
    customerName: string,
    villaSlug: string
) => {
    logBookingSubmission(
        ipAddress,
        {
            timestamp: new Date().toISOString(),
            ipAddress,
            userAgent,
            eventType: 'booking_created',
            status: 'success',
            bookingId,
            customerName,
            villaSlug,
            metadata: { conversion: true },
        },
        LogLevel.INFO
    );
};

/**
 * Log API error
 */
export const logApiError = (
    ipAddress: string,
    userAgent: string | null,
    error: Error | string,
    context: Record<string, any> = {}
) => {
    logBookingSubmission(
        ipAddress,
        {
            timestamp: new Date().toISOString(),
            ipAddress,
            userAgent,
            eventType: 'api_error',
            status: 'error',
            reason: typeof error === 'string' ? error : error.message,
            metadata: { ...context, threat_level: 'none' },
        },
        LogLevel.ERROR
    );
};
