import React, { useEffect, useState } from 'react';
import { useParams, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { ProtectedPage } from '@/components/ProtectedPage';
import { invoiceApiClient } from '@/api/InvoiceApiClient';
import { InvoiceData } from '@/types/invoice';
import EmailDrawer from '@/components/EmailDrawer';
import { Button } from '@/components/ui/button';
import {
  ArrowLeft,
  Download,
  MessageCircle,
  Loader2,
  RefreshCw,
  FileText,
  Ticket,
  ExternalLink,
} from 'lucide-react';
import { AdminLayout } from '@/components/layouts/AdminLayout';

export default function InvoicePdfPreviewPage() {
  return (
    <ProtectedPage requiredPermissions={['ViewAny:Invoice']}>
      <InvoicePdfPreviewContent />
    </ProtectedPage>
  );
}

function InvoicePdfPreviewContent() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { user, isLoading: authLoading } = useAuth();

  const [invoiceData, setInvoiceData] = useState<InvoiceData | null>(null);
  const [docType, setDocType] = useState<'invoice' | 'receipt_voucher'>('invoice');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [emailDrawerOpen, setEmailDrawerOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      navigate(`/admin/invoice/${id}`);
    }
  };

  const fetchPdf = async (invoiceId: number, type: 'invoice' | 'receipt_voucher' = docType) => {
    try {
      setPdfLoading(true);
      const blob = type === 'receipt_voucher'
        ? await invoiceApiClient.getReceiptVoucherPdf(invoiceId)
        : await invoiceApiClient.getInvoicePdf(invoiceId);
      const url = URL.createObjectURL(blob);
      setPdfUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    } catch (err: any) {
      console.error(`Failed to load ${type} PDF preview from backend:`, err);
    } finally {
      setPdfLoading(false);
    }
  };

  const handleDocTypeChange = (newType: 'invoice' | 'receipt_voucher') => {
    setDocType(newType);
    if (id) {
      fetchPdf(parseInt(id, 10), newType);
    }
  };

  // Load invoice data and backend PDF
  useEffect(() => {
    let active = true;

    const loadInvoice = async () => {
      try {
        if (!id) {
          setError('Invoice ID not provided');
          return;
        }

        setLoading(true);
        const response = await invoiceApiClient.getInvoice(parseInt(id, 10));
        const data = 'id' in response ? response : (response as any).invoice || response;

        if (active) {
          setInvoiceData(data as InvoiceData);
          setError(null);
          // Fetch PDF binary from backend
          fetchPdf(parseInt(id, 10));
        }
      } catch (err) {
        if (active) {
          const errorMsg = err instanceof Error ? err.message : 'Failed to load invoice';
          setError(errorMsg);
          console.error('Load invoice error:', err);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadInvoice();

    return () => {
      active = false;
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
    };
  }, [id]);

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error || !invoiceData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gray-50">
        <div className="bg-red-50 border border-red-300 text-red-700 px-6 py-4 rounded-lg mb-4">
          <p className="font-semibold">Error Loading Invoice</p>
          <p className="text-sm">{error || 'Invoice not found'}</p>
        </div>
        <Button onClick={handleBack} variant="outline" className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
      </div>
    );
  }

  const isPaid =
    invoiceData?.status === 'paid' ||
    invoiceData?.is_paid === true ||
    Number(invoiceData?.due_amount || 0) <= 0;

  const handleDownloadPDF = async () => {
    if (!invoiceData || !id) return;

    try {
      setIsDownloading(true);
      setErrorMessage('');

      if (docType === 'receipt_voucher') {
        const filename = `receipt-voucher-${invoiceData.booking_code || invoiceData.invoice_no || id}.pdf`
          .replace(/[^a-z0-9._-]/gi, '-')
          .replace(/-+/g, '-')
          .toLowerCase();
        await invoiceApiClient.downloadReceiptVoucherPdf(parseInt(id, 10), filename);
      } else {
        const filename = `invoice-${invoiceData.invoice_no || id}.pdf`
          .replace(/[^a-z0-9._-]/gi, '-')
          .replace(/-+/g, '-')
          .toLowerCase();
        await invoiceApiClient.downloadInvoicePdf(parseInt(id, 10), filename);
      }

      setSuccessMessage('PDF downloaded successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to download PDF';
      setErrorMessage(errorMsg);
      console.error('PDF download error:', err);
      setTimeout(() => setErrorMessage(''), 5000);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleSendEmail = async (payload: {
    email: string;
    customer_name: string;
    subject: string;
    cc: string | null;
    body: string;
    attach_pdf: boolean;
    manual_pdf_base64: string | null;
    html_content?: string;
    html_content_base64?: string;
  }) => {
    try {
      const invoiceId = Number(invoiceData?.id);
      if (!invoiceId) {
        throw new Error('Invoice ID not found');
      }

      await invoiceApiClient.sendInvoiceEmail(invoiceId, payload);

      setSuccessMessage(`Invoice sent successfully to ${payload.email}`);
      setEmailDrawerOpen(false);
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to send email';
      setErrorMessage(errorMsg);
      console.error('Send email error:', err);
      setTimeout(() => setErrorMessage(''), 5000);
      throw err;
    }
  };

  return (
    <AdminLayout
      title={`Dokumen ${invoiceData?.invoice_no || ''}`}
      contentClassName="p-0 flex flex-col h-[calc(100vh-64px)]"
      rightContent={
        <div className="flex gap-2 items-center">
          {successMessage && (
            <div className="text-xs text-green-600 bg-green-50 px-3 py-1.5 rounded border border-green-200 whitespace-nowrap">
              ✓ {successMessage}
            </div>
          )}
          {errorMessage && (
            <div className="text-xs text-red-600 bg-red-50 px-3 py-1.5 rounded border border-red-200 whitespace-nowrap">
              ✕ {errorMessage}
            </div>
          )}

          <Button onClick={handleBack} variant="outline" size="sm" className="gap-2 hidden md:flex">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>

          {id && (
            <Button
              onClick={() => fetchPdf(parseInt(id, 10))}
              variant="ghost"
              size="sm"
              disabled={pdfLoading}
              title="Refresh PDF"
              className="gap-1 px-2"
            >
              <RefreshCw className={`h-4 w-4 ${pdfLoading ? 'animate-spin' : ''}`} />
            </Button>
          )}

          <Button
            onClick={handleDownloadPDF}
            disabled={isDownloading}
            variant="outline"
            size="sm"
            className="gap-2"
          >
            {isDownloading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Downloading...
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                Download PDF
              </>
            )}
          </Button>
        </div>
      }
    >
      {/* Document Type Switcher Bar */}
      <div className="bg-white border-b border-gray-200 px-4 md:px-6 py-2 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleDocTypeChange('invoice')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${docType === 'invoice'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Invoice (Tagihan)</span>
          </button>

          <button
            type="button"
            onClick={() => handleDocTypeChange('receipt_voucher')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${docType === 'receipt_voucher'
                ? 'bg-[#3D2517] text-white shadow-sm'
                : 'bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200/60'
              }`}
          >
            <Ticket className="w-3.5 h-3.5" />
            <span>Receipt & Voucher (E-Tiket)</span>
            {isPaid ? (
              <span className="ml-1 px-1.5 py-0.5 bg-emerald-600 text-white rounded text-[10px] font-bold tracking-wider uppercase">
                LUNAS
              </span>
            ) : (
              <span className="ml-1 px-1.5 py-0.5 bg-amber-200 text-amber-900 rounded text-[10px]">
                Preview
              </span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs text-gray-500">
          <span className="hidden sm:inline">
            {docType === 'invoice' ? 'Dokumen Tagihan 1 Halaman' : 'Dokumen Tanda Terima & Tiket (2 Halaman)'}
          </span>
          {pdfUrl && (
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-blue-600 hover:text-blue-800 font-medium"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Buka Tab Baru
            </a>
          )}
        </div>
      </div>

      {/* Floating Chat/Email Button */}
      {!emailDrawerOpen && (
        <button
          onClick={() => setEmailDrawerOpen(true)}
          disabled={!invoiceData?.customer_email}
          className={`fixed bottom-8 right-8 z-50 p-3 rounded-full shadow-lg transition-all ${!invoiceData?.customer_email
              ? 'bg-gray-400 cursor-not-allowed opacity-50'
              : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          title={
            !invoiceData?.customer_email
              ? 'Email customer not available'
              : 'Send Email'
          }
        >
          <MessageCircle className="h-5 w-5" />
        </button>
      )}

      {/* PDF Viewer using Native Browser Iframe (Zero-JS overhead) */}
      <div className="flex-1 w-full h-full overflow-hidden bg-slate-100 flex flex-col">
        {pdfLoading ? (
          <div className="flex flex-col items-center justify-center flex-1">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600 mb-2" />
            <div className="text-sm text-gray-500">Memuat PDF dari server...</div>
          </div>
        ) : pdfUrl ? (
          <iframe
            src={pdfUrl}
            title={`Preview Invoice ${invoiceData?.invoice_no || ''}`}
            className="w-full h-full border-0 flex-1"
          />
        ) : (
          <div className="flex flex-col items-center justify-center flex-1 text-gray-500 gap-3">
            <p className="text-sm">Gagal menampilkan preview PDF.</p>
            {id && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchPdf(parseInt(id, 10))}
                className="gap-2"
              >
                <RefreshCw className="h-4 w-4" /> Coba Lagi
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Email Drawer */}
      {/* <EmailDrawer
        invoice={invoiceData as any}
        isOpen={emailDrawerOpen}
        onClose={() => setEmailDrawerOpen(false)}
        onSend={handleSendEmail}
      /> */}
    </AdminLayout>
  );
}
