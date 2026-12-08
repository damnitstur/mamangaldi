import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { enrichInvoiceWithVillaMeta, prefetchVillaEmailMeta } from '@/hooks/useVillaEmailMeta';
import { Loader2, Mail, X } from 'lucide-react';
import React, { FC, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { renderToStaticMarkup } from 'react-dom/server';
import InvoiceEmailTemplate from './Email/InvoiceEmailTemplate';

interface Invoice {
  id?: number;
  invoice_no?: string;
  villa_name?: string;
  checkin_date?: string;
  checkout_date?: string;
  customer_email?: string;
  customer_name?: string;
  guest_name?: string;
  status?: 'unpaid' | 'partial' | 'paid' | 'overdue' | 'draft' | 'sent' | 'cancelled' | 'refunded';
  total_price?: number;
  paid_amount?: number;
  due_amount?: number;
  payment_link?: string;
  payment_method?: string;
}

interface EmailPayload {
  email: string;
  customer_name: string;
  subject: string;
  cc: string | null;
  body: string;
  attach_pdf: boolean;
  manual_pdf_base64: string | null;
  html_content?: string;
  html_content_base64?: string;
}

interface EmailDrawerProps {
  invoice: Invoice | null;
  isOpen: boolean;
  onClose: () => void;
  onSend: (payload: EmailPayload) => Promise<void>;
  PdfDocumentComponent?: React.ComponentType<any>;
}

const EmailDrawer: FC<EmailDrawerProps> = ({ invoice, isOpen, onClose, onSend, PdfDocumentComponent }) => {
  const [subject, setSubject] = useState<string>('');
  const [cc, setCc] = useState<string>('');
  const [body, setBody] = useState<string>('');
  const [attachPdf, setAttachPdf] = useState<boolean>(true);
  const [sending, setSending] = useState<boolean>(false);
  const [generatingPdf, setGeneratingPdf] = useState<boolean>(false);
  const [midtransEnabled, setMidtransEnabled] = useState<boolean>(true);
  const popoverRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Fetch Midtrans config from backend
  useEffect(() => {
    const fetchMidtransConfig = async () => {
      try {
        const token = localStorage.getItem('auth_token');
        const response = await fetch('/api/v1/admin/config/midtrans', {
          headers: {
            'Accept': 'application/json',
            ...(token && { 'Authorization': `Bearer ${token}` }),
          },
        });

        if (response.ok) {
          const data = await response.json();
          setMidtransEnabled(data.enabled === true);
        }
      } catch (e) {
        console.warn('Failed to fetch Midtrans config, defaulting to true:', e);
        setMidtransEnabled(true); // Default to true if fetch fails
      }
    };

    fetchMidtransConfig();
  }, []);

  // Initialize default values when drawer opens
  useEffect(() => {
    if (isOpen && invoice) {
      // Pre-fetch villa meta in background (warms cache for handleSend)
      prefetchVillaEmailMeta();

      // Set default subject — natural transactional format
      const villaName = invoice.villa_name || 'Villa';
      setSubject(`Reservasi Anda di ${villaName} — Invoice ${invoice.invoice_no || ''}`);

      // Generate default body - simple greeting only
      // Details are already shown in the email template
      let defaultBody = `Terima kasih atas reservasi Anda di Kuy Village. Berikut adalah detail invoice untuk pemesanan Anda:`;

      setBody(defaultBody);
      // Default to attach PDF
      setAttachPdf(true);
      setCc('');
    }
  }, [isOpen, invoice]);

  // Close on outside click - using passive listeners for better performance
  useEffect(() => {
    if (!isOpen) return;

    // Delay to avoid immediate close when clicking the button
    const timeoutId = setTimeout(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
          // Check if click is not on the chat button (which is outside this component)
          const chatButton = document.querySelector('[data-chat-button]');
          if (chatButton && chatButton.contains(event.target as Node)) {
            return;
          }
          onClose();
        }
      };

      // Use capture phase for faster detection
      document.addEventListener('mousedown', handleClickOutside, { capture: true, passive: true });

      return () => {
        document.removeEventListener('mousedown', handleClickOutside, { capture: true });
      };
    }, 100);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [isOpen, onClose]);

  const handleSend = async (): Promise<void> => {
    if (!invoice?.customer_email) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Email customer tidak tersedia',
      });
      return;
    }

    if (!subject.trim()) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Subject email harus diisi',
      });
      return;
    }

    if (!body.trim()) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Body email harus diisi',
      });
      return;
    }

    const isPaid = invoice?.status === 'paid';

    setSending(true);

    try {
      let htmlContent = '';
      let invoiceWithPaymentLink = { ...invoice }; // Copy for local modification

      // STEP 0: Generate payment method if needed (before rendering email template)
      try {
        if (invoice?.id) {
          // Get auth token from localStorage (same as other API calls)
          const token = localStorage.getItem('auth_token');

          const paymentResponse = await fetch(`/api/v1/admin/invoices/${invoice.id}/generate-payment-method`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json',
              ...(token && { 'Authorization': `Bearer ${token}` }),
            },
          });

          if (paymentResponse.ok) {
            const paymentData = await paymentResponse.json();
            console.log('Payment method generated:', paymentData);

            // Update invoice with payment link for template rendering
            invoiceWithPaymentLink.payment_link = paymentData.data?.payment_link || null;
            invoiceWithPaymentLink.payment_method = paymentData.data?.payment_method || null;
          } else {
            console.warn('Failed to generate payment method:', paymentResponse.status);
          }
        }
      } catch (e) {
        console.warn('Error generating payment method:', e);
        // Continue anyway - email can still be sent without payment link
      }

      // Generate HTML content from React Template
      // Enrich invoice with villa meta (thumbnail, detail_url, bedrooms, bathrooms)
      // from kuyvillapuncak.com/api/villas/email-meta before rendering.
      try {
        if (invoice) {
          const enrichedInvoice = await enrichInvoiceWithVillaMeta(invoiceWithPaymentLink);
          htmlContent = renderToStaticMarkup(
            <InvoiceEmailTemplate
              invoice={enrichedInvoice}
              customMessage={body}
              midtransEnabled={midtransEnabled}
            />
          );
        }
      } catch (e) {
        console.error('Failed to generate HTML email:', e);
      }

      console.log('Generated HTML Email Content Length:', htmlContent.length);
      if (htmlContent.length > 0) {
        console.log('HTML Preview (first 100 chars):', htmlContent.substring(0, 100));
      } else {
        console.warn('HTML Content is EMPTY - Backend will use Blade fallback!');
      }



      // Minify HTML to reduce size and prevent truncation issues
      const minifyHtml = (html: string) => {
        return html
          .replace(/>\s+</g, '><') // Remove whitespace between tags
          .replace(/\s+/g, ' ') // Collapse multiple spaces
          .replace(/\s+=/g, '=') // Remove spaces before attributes
          .replace(/=\s+/g, '=') // Remove spaces after attributes
          .trim();
      };

      const minifiedHtml = htmlContent ? minifyHtml(htmlContent) : '';
      console.log('Original HTML Length:', htmlContent.length);
      console.log('Minified HTML Length:', minifiedHtml.length);

      // Encode HTML to Base64 to avoid JSON parsing issues or string truncation
      const htmlBase64 = minifiedHtml ? btoa(unescape(encodeURIComponent(minifiedHtml))) : '';
      console.log('Encoded HTML Base64 Length:', htmlBase64.length);

      // Step 2: Send email with payload
      const payload: EmailPayload = {
        email: invoice.customer_email,
        customer_name: invoice.customer_name || invoice.guest_name || '',
        subject: subject.trim(),
        cc: cc.trim() || null,
        body: body.trim(),
        attach_pdf: attachPdf || isPaid, // Always attach if paid or checkbox is enabled
        manual_pdf_base64: null, // No longer used
        html_content_base64: htmlBase64, // Send Base64 version
        html_content: htmlContent, // Keep original for debug/backup
      };

      await onSend(payload);
    } catch (error) {
      console.error('Error sending email:', error);
      toast({
        variant: 'destructive',
        title: 'Gagal Mengirim Email',
        description: error instanceof Error ? error.message : 'Terjadi kesalahan saat mengirim email',
      });
    } finally {
      setSending(false);
    }
  };

  // Use useLayoutEffect to prevent flicker by syncing DOM updates
  useLayoutEffect(() => {
    if (isOpen && popoverRef.current) {
      // Force synchronous layout calculation to prevent flicker
      const element = popoverRef.current;
      element.offsetHeight; // Force reflow
      element.style.opacity = '1'; // Set opacity synchronously
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const dropdownContent = (
    <div
      ref={popoverRef}
      className='fixed inset-0 sm:inset-auto sm:bottom-[3.5rem] sm:right-10 z-[60] w-full sm:w-96 sm:max-w-md h-full sm:h-auto sm:max-h-[calc(100vh-10rem)] bg-background border-0 sm:border rounded-none sm:rounded-lg shadow-2xl flex flex-col'
      style={{
        isolation: 'isolate',
        contain: 'layout style paint',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
        transform: 'translateZ(0)',
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className='flex items-center justify-between border-b px-4 py-3'>
        <h2 className='text-sm font-semibold'>Send Email</h2>
        <Button
          variant='ghost'
          size='icon'
          className='h-6 w-6'
          onClick={onClose}
          disabled={sending || generatingPdf}
        >
          <X className='h-3.5 w-3.5' />
        </Button>
      </div>

      {/* Content */}
      <div className='flex-1 overflow-y-auto p-4 space-y-3'>
        {/* To (Read-only) */}
        <div className='space-y-1.5'>
          <Label htmlFor='to' className='text-xs font-medium'>
            To
          </Label>
          <Input
            id='to'
            type='email'
            value={invoice?.customer_email || ''}
            readOnly
            disabled
            className='h-8 text-xs bg-muted'
          />
        </div>

        {/* Subject */}
        <div className='space-y-1.5'>
          <Label htmlFor='subject' className='text-xs font-medium'>
            Subject <span className='text-destructive'>*</span>
          </Label>
          <Input
            id='subject'
            type='text'
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder='Email subject'
            disabled={sending || generatingPdf}
            className='h-8 text-xs'
          />
        </div>

        {/* CC */}
        <div className='space-y-1.5'>
          <Label htmlFor='cc' className='text-xs font-medium'>
            CC <span className='text-muted-foreground text-[10px]'>(comma-separated)</span>
          </Label>
          <Input
            id='cc'
            type='text'
            value={cc}
            onChange={(e) => setCc(e.target.value)}
            placeholder='email1@example.com, email2@example.com'
            disabled={sending || generatingPdf}
            className='h-8 text-xs'
          />
        </div>

        {/* Body */}
        <div className='space-y-1.5'>
          <Label htmlFor='body' className='text-xs font-medium'>
            Message <span className='text-destructive'>*</span>
          </Label>
          <Textarea
            id='body'
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder='Email body'
            disabled={sending || generatingPdf}
            className='text-xs'
            style={{ minHeight: '60px' }}
          />
        </div>

        {/* PDF Attachment */}
        <div className='flex items-center space-x-2 pt-1'>
          <input
            type='checkbox'
            id='attachPdf'
            checked={attachPdf}
            onChange={(e) => setAttachPdf(e.currentTarget.checked)}
            className='h-3.5 w-3.5 rounded border-input text-primary focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50'
            disabled={sending || generatingPdf}
          />
          <Label htmlFor='attachPdf' className='text-xs font-normal cursor-pointer'>
            Attach PDF Invoice
          </Label>
        </div>
      </div>

      {/* Footer */}
      <div className='flex items-center justify-end gap-2 border-t px-4 py-3'>
        <Button variant='outline' size='sm' onClick={onClose} disabled={sending || generatingPdf}>
          Cancel
        </Button>
        <Button
          onClick={handleSend}
          disabled={sending || generatingPdf || !subject.trim() || !body.trim()}
          size='sm'
          className='gap-1.5'
        >
          {generatingPdf ? (
            <>
              <Loader2 className='h-3.5 w-3.5 animate-spin' />
              <span>Generating PDF...</span>
            </>
          ) : sending ? (
            <>
              <Loader2 className='h-3.5 w-3.5 animate-spin' />
              <span>Sending...</span>
            </>
          ) : (
            <>
              <Mail className='h-3.5 w-3.5' />
              <span>Send</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );

  // Use portal to render outside main tree to prevent re-renders and flickering
  return createPortal(dropdownContent, document.body);
};

export default EmailDrawer;
