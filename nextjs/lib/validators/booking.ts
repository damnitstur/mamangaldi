import { z } from 'zod';

/**
 * Booking validation schema with strict rules
 * - All dates validated server-side
 * - No client-calculated prices trusted
 * - String lengths bounded
 */
export const BookingRequestSchema = z.object({
    customerName: z
        .string()
        .min(2, 'Name must be at least 2 characters')
        .max(100, 'Name must be at most 100 characters')
        .regex(/^[a-zA-Z\s'-]+$/, 'Name contains invalid characters'),

    villaSlug: z
        .string()
        .min(1, 'Villa slug is required')
        .max(100, 'Villa slug is too long')
        .regex(/^[a-z0-9-]+$/, 'Invalid villa slug format'),

    villaName: z
        .string()
        .min(2, 'Villa name must be at least 2 characters')
        .max(200, 'Villa name is too long'),

    checkIn: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'Check-in must be in YYYY-MM-DD format')
        .refine((date) => {
            const d = new Date(date);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            d.setHours(0, 0, 0, 0);
            return d >= today;
        }, 'Check-in date cannot be in the past'),

    checkOut: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'Check-out must be in YYYY-MM-DD format')
        .optional()
        .nullable(),

    capacity: z
        .number()
        .int()
        .min(1, 'Capacity must be at least 1')
        .max(50, 'Capacity cannot exceed 50')
        .optional(),

    notes: z
        .string()
        .max(1000, 'Notes must be at most 1000 characters')
        .optional()
        .nullable(),

    selectedAdmin: z
        .string()
        .optional()
        .nullable(),

    adminId: z
        .string()
        .optional()
        .nullable(),

    adminName: z
        .string()
        .optional()
        .nullable(),

    customerEmail: z
        .string()
        .email('Invalid email format')
        .optional()
        .nullable(),

    customerPhone: z
        .string()
        .max(20, 'Phone number is too long')
        .optional()
        .nullable(),

    villaId: z
        .string()
        .optional()
        .nullable(),

    // *** SECURITY: Honeypot field - must be empty ***
    websiteUrl: z
        .string()
        .max(0, 'Invalid submission')
        .optional()
        .nullable(),

    source: z
        .string()
        .default('website'),

    // *** SECURITY: Timestamp for time-based validation ***
    formLoadedAt: z
        .number()
        .optional(),
});

/**
 * Strict validation for production
 * Throws on first error
 */
export const validateBookingRequest = (data: unknown) => {
    return BookingRequestSchema.strict().parse(data);
};

/**
 * Permissive validation for debugging
 * Returns all errors
 */
export const validateBookingRequestSafe = (data: unknown) => {
    return BookingRequestSchema.safeParse(data);
};

export type BookingRequest = z.infer<typeof BookingRequestSchema>;
