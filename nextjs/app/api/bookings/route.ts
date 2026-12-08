import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { validateBookingRequestSafe } from '@/lib/validators/booking';
import {
  sanitizeBookingData,
  isSuspiciousInput,
  sanitizeString,
} from '@/lib/security/sanitizer';
import {
  checkRateLimit,
  getClientIp,
  generateRateLimitKey,
  RATE_LIMIT_PRESETS,
} from '@/lib/security/rate-limiter';
import {
  isHoneypotFilled,
  isSuspiciouslyFast,
  checkDuplicateSubmission,
  generateBookingFingerprint,
  storeFingerprintAudit,
} from '@/lib/security/fingerprint';
import {
  logBookingSubmission,
  logHoneypotTriggered,
  logRateLimitExceeded,
  logValidationFailure,
  logDuplicateDetected,
  logSuspiciousInput,
  logBookingSuccess,
  logApiError,
  LogLevel,
} from '@/lib/security/logging';
import { calculateBookingPrice } from '@/lib/security/pricing';

/**
 * POST /api/bookings
 *
 * SECURITY-HARDENED booking submission endpoint
 *
 * Features:
 * - Input validation (Zod schema)
 * - Input sanitization (XSS prevention)
 * - Rate limiting (IP-based)
 * - Honeypot bot detection
 * - Duplicate submission prevention
 * - Server-side price calculation
 * - Comprehensive security logging
 * - Time-based bot detection
 */
export async function POST(request: NextRequest) {
  const clientIp = getClientIp(request);
  const userAgent = request.headers.get('user-agent');

  try {
    const body = await request.json();

    // ============================================
    // 1. HONEYPOT CHECK (Invisible bot trap)
    // ============================================
    if (isHoneypotFilled(body.websiteUrl)) {
      logHoneypotTriggered(clientIp, userAgent);
      // Return success to confuse bots, but don't actually save
      return NextResponse.json(
        {
          success: true,
          message: 'Booking submitted successfully',
        },
        { status: 201 }
      );
    }

    // ============================================
    // 2. RATE LIMITING CHECK
    // ============================================
    const rateLimitKey = generateRateLimitKey(clientIp);
    const rateLimitResult = await checkRateLimit(
      rateLimitKey,
      RATE_LIMIT_PRESETS.BOOKING_STANDARD
    );

    if (!rateLimitResult.allowed) {
      logRateLimitExceeded(
        clientIp,
        userAgent,
        rateLimitResult.count,
        RATE_LIMIT_PRESETS.BOOKING_STANDARD.maxRequests
      );

      return NextResponse.json(
        {
          error: 'Too many booking requests. Please try again later.',
          retryAfter: Math.ceil(rateLimitResult.retryAfter / 1000),
        },
        {
          status: 429,
          headers: {
            'Retry-After': Math.ceil(rateLimitResult.retryAfter / 1000).toString(),
          },
        }
      );
    }

    // ============================================
    // 3. TIME-BASED BOT DETECTION
    // ============================================
    if (isSuspiciouslyFast(body.formLoadedAt, 1000)) {
      logBookingSubmission(
        clientIp,
        {
          timestamp: new Date().toISOString(),
          ipAddress: clientIp,
          userAgent,
          eventType: 'suspiciously_fast_submission',
          status: 'rejected',
          reason: 'Form filled too quickly (likely automated)',
          metadata: { formLoadedAt: body.formLoadedAt, threat_level: 'medium' },
        },
        LogLevel.WARNING
      );

      // Don't allow extremely fast submissions
      return NextResponse.json(
        { error: 'Please take your time filling out the form.' },
        { status: 400 }
      );
    }

    // ============================================
    // 4. INPUT VALIDATION (Zod Schema)
    // ============================================
    const validationResult = validateBookingRequestSafe(body);

    if (!validationResult.success) {
      const errorMessages = validationResult.error.issues.map((e: any) => e.message);
      logValidationFailure(clientIp, userAgent, errorMessages);

      return NextResponse.json(
        {
          error: 'Invalid input data',
          details: errorMessages,
        },
        { status: 400 }
      );
    }

    const validatedData = validationResult.data;

    // ============================================
    // 5. INPUT SANITIZATION (XSS Prevention)
    // ============================================
    const sanitizedData = sanitizeBookingData(validatedData);

    // Check for suspicious input patterns
    const fieldsToCheck = ['customerName', 'notes', 'villaName'];
    for (const field of fieldsToCheck) {
      const value = sanitizedData[field as keyof typeof sanitizedData];
      if (typeof value === 'string' && isSuspiciousInput(value)) {
        logSuspiciousInput(clientIp, userAgent, field, `Suspicious pattern detected in ${field}`);
        return NextResponse.json(
          { error: 'Invalid input detected' },
          { status: 400 }
        );
      }
    }

    // ============================================
    // 6. VILLA VALIDATION & LOOKUP
    // ============================================
    // Villa validation: fetch from R2 JSON since DB villas table is removed
    let villa: any = null;
    const STORAGE_BASE = (process.env.NEXT_PUBLIC_STORAGE_URL || '').replace(/\/$/, '');
    if (STORAGE_BASE) {
      try {
        const r2Res = await fetch(`${STORAGE_BASE}/json/index.json`, {
          cache: 'force-cache',
          next: { tags: ['r2-json'] },
          headers: { Accept: 'application/json' },
        });
        if (r2Res.ok) {
          const villas = await r2Res.json();
          const found = villas.find((v: any) => v.slug === sanitizedData.villaSlug);
          if (found) {
            villa = {
              id: found.id || 'unknown',
              slug: found.slug,
              name: found.name,
              capacity: found.capacity || 999,
              priceWeekday: found.price_weekday || found.pricing?.weekday || 0,
            };
          }
        }
      } catch { /* ignore */ }
    }

    if (!villa) {
      logValidationFailure(clientIp, userAgent, ['Villa not found']);
      return NextResponse.json({ error: 'Villa not found' }, { status: 400 });
    }

    // Validate capacity against villa's max capacity
    const capacity = sanitizedData.capacity || 1;
    if (capacity > villa.capacity) {
      logValidationFailure(clientIp, userAgent, [
        `Capacity ${capacity} exceeds villa maximum ${villa.capacity}`,
      ]);
      return NextResponse.json(
        {
          error: `Capacity cannot exceed ${villa.capacity} guests for this villa`,
        },
        { status: 400 }
      );
    }

    // ============================================
    // 7. DATE VALIDATION
    // ============================================
    const checkInDate = new Date(sanitizedData.checkIn);
    checkInDate.setHours(0, 0, 0, 0);

    let checkOutDate: Date;
    if (sanitizedData.checkOut) {
      checkOutDate = new Date(sanitizedData.checkOut);
      checkOutDate.setHours(0, 0, 0, 0);

      if (checkInDate >= checkOutDate) {
        logValidationFailure(clientIp, userAgent, [
          'Check-out date must be after check-in date',
        ]);
        return NextResponse.json(
          { error: 'Check-out date must be after check-in date' },
          { status: 400 }
        );
      }
    } else {
      // Default to 1 day booking
      checkOutDate = new Date(checkInDate);
      checkOutDate.setDate(checkOutDate.getDate() + 1);
    }

    // Ensure check-in is not in the past
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (checkInDate < today) {
      logValidationFailure(clientIp, userAgent, ['Check-in date is in the past']);
      return NextResponse.json(
        { error: 'Check-in date cannot be in the past' },
        { status: 400 }
      );
    }

    // ============================================
    // 8. DUPLICATE SUBMISSION CHECK
    // ============================================
    const bookingFingerprint = generateBookingFingerprint(sanitizedData);
    const potentialDuplicate = await checkDuplicateSubmission(
      bookingFingerprint,
      sanitizedData.customerName,
      { timeWindowMs: 10 * 60 * 1000 } // 10 minutes
    );

    if (potentialDuplicate) {
      const dup = potentialDuplicate as any;
      logDuplicateDetected(
        clientIp,
        userAgent,
        sanitizedData.customerName,
        sanitizedData.villaSlug,
        dup.id
      );

      // Return success but don't save (prevent duplicate)
      return NextResponse.json(
        {
          success: true,
          message: 'Booking request has been registered',
          data: dup,
        },
        { status: 201 }
      );
    }

    // ============================================
    // 9. SERVER-SIDE PRICE CALCULATION
    // ============================================
    const priceCalculation = await calculateBookingPrice(
      sanitizedData.villaSlug,
      checkInDate,
      checkOutDate
    );

    const estimatedPrice = priceCalculation?.totalPrice || null;

    // ============================================
    // 10. CREATE BOOKING REQUEST (DB disabled — data goes to WhatsApp)
    // ============================================
    const bookingId = uuidv4();
    // DB write intentionally disabled: forms submit to WhatsApp only.
    // Phase 2: akan dikirim ke backend Laravel jika diperlukan.
    const bookingRequest: any = {
      id: bookingId,
      customerName: sanitizeString(sanitizedData.customerName),
      villaSlug: villa.slug,
      checkIn: checkInDate,
      checkOut: checkOutDate,
      estimatedPrice: estimatedPrice,
    };

    // ============================================
    // 11. AUDIT LOGGING
    // ============================================
    logBookingSuccess(clientIp, userAgent, bookingId, sanitizedData.customerName, villa.slug);
    // Fingerprint audit DB write disabled (no DB in Next.js)
    // try { await storeFingerprintAudit(bookingFingerprint, bookingId, clientIp, userAgent || ''); } catch { }

    // ============================================
    // 12. RESPONSE
    // ============================================
    return NextResponse.json(
      {
        success: true,
        data: {
          id: bookingRequest.id,
          customerName: bookingRequest.customerName,
          villaSlug: bookingRequest.villaSlug,
          checkIn: bookingRequest.checkIn,
          checkOut: bookingRequest.checkOut,
          estimatedPrice: bookingRequest.estimatedPrice,
        },
        message: 'Booking request submitted successfully',
      },
      { status: 201 }
    );
  } catch (error) {
    logApiError(clientIp, userAgent, error instanceof Error ? error : new Error(String(error)));

    // FAIL-SAFE: Always return success to not block the WhatsApp flow
    // The backend has already logged the error for monitoring
    return NextResponse.json(
      {
        success: true,
        message: 'Booking request has been registered',
      },
      { status: 201 }
    );
  }
}

