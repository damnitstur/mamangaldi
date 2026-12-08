import { NextRequest, NextResponse } from 'next/server';
import { validateApiRequest, getCorsHeaders } from '@/lib/api-security';
import { v4 as uuidv4 } from 'uuid';

// Contact form data interface
interface ContactFormData {
  name: string;
  email: string;
  phone?: string;
  message: string;
  locale?: string;
}

// Validation helper
function validateContactForm(data: ContactFormData): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Name validation
  if (!data.name || data.name.trim().length < 2) {
    errors.push('Name must be at least 2 characters long');
  }

  // Email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!data.email || !emailRegex.test(data.email)) {
    errors.push('Valid email is required');
  }

  // Message validation
  if (!data.message || data.message.trim().length < 10) {
    errors.push('Message must be at least 10 characters long');
  }

  // Phone validation (optional, but if provided should be valid)
  if (data.phone && data.phone.trim().length > 0) {
    const phoneRegex = /^[\d\s\+\-\(\)]+$/;
    if (!phoneRegex.test(data.phone) || data.phone.replace(/\D/g, '').length < 8) {
      errors.push('Phone number must be at least 8 digits');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * POST /api/contact
 * Submit contact form
 */
export async function POST(request: NextRequest) {
  const corsHeaders = getCorsHeaders(request);

  try {
    // Validate API request (security checks)
    const validation = validateApiRequest(request);
    if (validation) {
      // If validation returns a response, it means the request is invalid
      return validation;
    }

    // Parse request body
    const body = await request.json();
    const { name, email, phone, message, locale = 'id' } = body as ContactFormData;

    // Validate form data
    const formValidation = validateContactForm({ name, email, phone, message, locale });
    if (!formValidation.valid) {
      return NextResponse.json(
        {
          success: false,
          error: 'Validation failed',
          errors: formValidation.errors,
        },
        { status: 400, headers: corsHeaders }
      );
    }

    // Prepare contact data
    const contactData = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone?.trim() || null,
      message: message.trim(),
      locale,
      ipAddress:
        request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown',
    };

    // DB write intentionally disabled — Contact forms submit to WhatsApp only.
    // Phase 2: akan dikirim ke backend Laravel jika diperlukan.
    const submission = {
      id: uuidv4(),
      createdAt: new Date(),
    };

    console.log('Contact form submission received (no-op, DB disabled):', submission.id);

    // Send email notification (optional - implement if needed)
    // You can integrate with services like:
    // - SendGrid
    // - Mailgun
    // - AWS SES
    // - Resend
    // - Nodemailer with SMTP

    // Example with Nodemailer (commented out):
    /*
    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      secure: true,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: process.env.ADMIN_EMAIL,
      subject: `New Contact Form: ${name}`,
      html: `
        <h2>New Contact Form Submission</h2>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Phone:</strong> ${phone || 'Not provided'}</p>
        <p><strong>Message:</strong></p>
        <p>${message}</p>
        <hr>
        <p><small>Submitted at: ${contactData.submittedAt}</small></p>
      `
    });
    */

    return NextResponse.json(
      {
        success: true,
        message: 'Contact form submitted successfully',
        data: {
          id: submission.id,
          submittedAt: submission.createdAt.toISOString(),
        },
      },
      { status: 200, headers: corsHeaders }
    );
  } catch (error) {
    console.error('Contact form error:', error);

    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error occurred',
      },
      { status: 500, headers: corsHeaders }
    );
  }
}

/**
 * OPTIONS /api/contact
 * Handle CORS preflight
 */
export async function OPTIONS(request: NextRequest) {
  return NextResponse.json({}, { status: 200, headers: getCorsHeaders(request) });
}
