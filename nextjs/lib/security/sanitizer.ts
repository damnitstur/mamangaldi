/**
 * Input sanitization to prevent stored XSS and normalize data
 */

export interface SanitizationOptions {
    trimWhitespace?: boolean;
    removeHtml?: boolean;
    normalizeWhitespace?: boolean;
    lowercase?: boolean;
}

const DEFAULT_OPTIONS: SanitizationOptions = {
    trimWhitespace: true,
    removeHtml: true,
    normalizeWhitespace: true,
    lowercase: false,
};

/**
 * Remove HTML/script tags from string
 * @param input Raw user input
 * @returns Sanitized string
 */
export const removeHtmlTags = (input: string): string => {
    if (!input) return '';

    return input
        // Remove script tags and content
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        // Remove event handlers
        .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
        // Remove HTML tags
        .replace(/<[^>]+>/g, '')
        // Decode HTML entities
        .replace(/&nbsp;/g, ' ')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'");
};

/**
 * Normalize whitespace (collapse multiple spaces to single)
 * @param input String with potential multiple spaces
 * @returns Normalized string
 */
export const normalizeWhitespace = (input: string): string => {
    return input
        .replace(/\s+/g, ' ') // Collapse multiple spaces
        .trim();
};

/**
 * Sanitize string input with multiple options
 * @param input Raw user input
 * @param options Sanitization options
 * @returns Sanitized string
 */
export const sanitizeString = (
    input: string | null | undefined,
    options: SanitizationOptions = {}
): string => {
    if (!input) return '';

    const opts = { ...DEFAULT_OPTIONS, ...options };
    let result = input;

    if (opts.removeHtml) {
        result = removeHtmlTags(result);
    }

    if (opts.trimWhitespace) {
        result = result.trim();
    }

    if (opts.normalizeWhitespace) {
        result = normalizeWhitespace(result);
    }

    if (opts.lowercase) {
        result = result.toLowerCase();
    }

    return result;
};

/**
 * Sanitize object with multiple string fields
 * @param obj Object with string fields
 * @param fieldsToSanitize Array of field names to sanitize
 * @returns Sanitized object
 */
export const sanitizeObject = <T extends Record<string, any>>(
    obj: T,
    fieldsToSanitize: (keyof T)[] = [],
    options: SanitizationOptions = {}
): T => {
    const result = { ...obj };

    fieldsToSanitize.forEach((field) => {
        if (typeof result[field] === 'string') {
            (result as any)[field] = sanitizeString(result[field] as string, options);
        }
    });

    return result;
};

/**
 * Sanitize booking form data
 * @param data Booking form data from client
 * @returns Sanitized booking data
 */
export const sanitizeBookingData = (data: Record<string, any>) => {
    return sanitizeObject(
        data,
        ['customerName', 'villaName', 'notes', 'customerEmail', 'customerPhone'] as const,
        { removeHtml: true, trimWhitespace: true, normalizeWhitespace: true }
    );
};

/**
 * Check if a string looks like it might be malicious
 * (basic heuristic check)
 * @param input String to check
 * @returns Boolean indicating if input looks suspicious
 */
export const isSuspiciousInput = (input: string): boolean => {
    if (!input) return false;

    const suspiciousPatterns = [
        /javascript:/i,
        /onerror=/i,
        /onload=/i,
        /onclick=/i,
        /onmouseover=/i,
        /<iframe/i,
        /<script/i,
        /union\s+select/i, // SQL injection attempt
        /or\s+1\s*=\s*1/i, // SQL injection attempt
        /drop\s+table/i, // SQL injection attempt
        /exec\s*\(/i, // Command injection
    ];

    return suspiciousPatterns.some((pattern) => pattern.test(input));
};
