/**
 * EMAIL DRAWER REFACTORING EXAMPLE
 * 
 * BEFORE: EmailDrawer mengimport InvoicePdfService secara eager
 * AFTER: EmailDrawer menggunakan useLazyPdfExport hook
 * 
 * Hasil: @react-pdf/renderer hanya di-load saat user click "Send PDF"
 */

import { useState } from 'react';
import { toast } from 'react-hot-toast';
import { useLazyPdfExport } from '@/modules/pdf-export';
import { InvoicePdfDocument } from '@/components/Invoice/PdfDocument';

interface EmailDrawerProps {
  invoice: any;
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Enhanced EmailDrawer with lazy PDF loading
 */
export function EmailDrawer({ invoice, isOpen, onClose }: EmailDrawerProps) {
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState(`Invoice #${invoice.id}`);
  
  // ✨ Hook ini lazy-loads PDF functionality
  // @react-pdf/renderer akan di-import hanya saat generateAndUploadPdf di-call
  const { generateAndUploadPdf, downloadPdf, isLoading, error } = useLazyPdfExport();

  /**
   * Step 1: Generate PDF
   * Step 2: Send to email via API
   */
  const handleSendPdfViaEmail = async () => {
    if (!email) {
      toast.error('Please enter an email address');
      return;
    }

    try {
      // Trigger dynamic import of @react-pdf/renderer here
      // Network tab akan menunjukkan feature-pdf-export-*.js di-load
      const pdfResult = await generateAndUploadPdf(InvoicePdfDocument, { 
        invoice,
        // Pass additional options if needed
      });

      if (!pdfResult.success) {
        toast.error(pdfResult.message || 'Failed to generate PDF');
        return;
      }

      // API call untuk send email (di backend)
      const response = await fetch(`/api/invoices/${invoice.id}/send-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient_email: email,
          subject: subject,
          pdf_file_path: pdfResult.data?.file_path,
        }),
      });

      if (response.ok) {
        toast.success(`Invoice sent to ${email}`);
        onClose();
      } else {
        toast.error('Failed to send email');
      }
    } catch (err) {
      console.error('Error sending PDF via email:', err);
      toast.error('An error occurred');
    }
  };

  /**
   * Direct download - juga trigger lazy load
   */
  const handleDirectDownload = async () => {
    try {
      // Ini juga trigger dynamic import jika belum loaded
      await downloadPdf(invoice.id, `invoice-${invoice.id}.pdf`);
      toast.success('PDF downloaded');
    } catch (err) {
      toast.error('Download failed');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="drawer drawer-end">
      <input id="email-drawer" type="checkbox" className="drawer-toggle" onChange={() => !isOpen && onClose()} />
      <div className="drawer-side">
        <div className="drawer-overlay" onClick={onClose} />
        <div className="w-80 bg-base-100 p-4 space-y-4">
          <h2 className="text-lg font-bold">Send Invoice</h2>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Recipient Email</span>
            </label>
            <input
              type="email"
              placeholder="user@example.com"
              className="input input-bordered"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
            />
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Subject</span>
            </label>
            <input
              type="text"
              className="input input-bordered"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              disabled={isLoading}
            />
          </div>

          {error && (
            <div className="alert alert-error text-sm">
              {error.message}
            </div>
          )}

          <div className="flex gap-2">
            <button
              className="btn btn-primary flex-1"
              onClick={handleSendPdfViaEmail}
              disabled={isLoading || !email}
            >
              {isLoading ? (
                <>
                  <span className="loading loading-spinner loading-sm"></span>
                  Sending...
                </>
              ) : (
                'Send Email'
              )}
            </button>
            
            <button
              className="btn btn-secondary flex-1"
              onClick={handleDirectDownload}
              disabled={isLoading}
            >
              {isLoading ? 'Loading...' : 'Download'}
            </button>
          </div>

          <button
            className="btn btn-ghost w-full"
            onClick={onClose}
            disabled={isLoading}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * NOTES:
 * 
 * 1. BEFORE:
 *    import { InvoicePdfService } from '@/services/InvoicePdfService';
 *    -> @react-pdf/renderer bundled immediately
 *    -> All users download 2.5MB even if they don't use PDF
 * 
 * 2. AFTER:
 *    import { useLazyPdfExport } from '@/modules/pdf-export';
 *    -> Hook returns functions that trigger dynamic import
 *    -> @react-pdf/renderer loaded ONLY when user clicks button
 *    -> Chunk: feature-pdf-export-*.js loaded asynchronously
 * 
 * 3. PERFORMANCE:
 *    - No blocking on app start
 *    - Faster initial page load
 *    - Users who don't use PDF feature: 0 impact
 *    - Users who use PDF: ~2s delay on first click (network + parsing)
 */
