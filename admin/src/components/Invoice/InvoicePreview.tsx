import React, { FC, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import InvoiceTemplate from './InvoiceTemplate';
import { InvoiceData } from '../../types/invoice';
import { invoiceApiClient } from '../../api/InvoiceApiClient';

interface InvoicePreviewProps {
  texts?: Record<string, any> | null;
  pdfMode?: boolean;
  invoiceId?: string | number; // Support explicit prop
}

const InvoicePreview: FC<InvoicePreviewProps> = ({ texts = null, pdfMode = false, invoiceId: propInvoiceId }) => {
  const [invoiceData, setInvoiceData] = useState<InvoiceData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [emailSending, setEmailSending] = useState<boolean>(false);
  const [emailSent, setEmailSent] = useState<boolean>(false);

  // Support both React Router and Blade template usage
  const routeParams = useParams<{ id?: string }>();
  const routerInvoiceId = routeParams.id;

  const getInvoiceIdFromUrl = (): string => {
    // Priority: prop > route params > URL path
    if (propInvoiceId) return String(propInvoiceId);
    if (routerInvoiceId) return routerInvoiceId;

    const pathParts = window.location.pathname.split('/');
    return pathParts[pathParts.length - 1];
  };

  useEffect(() => {
    loadInvoiceData();
  }, []);

  const loadInvoiceData = async (): Promise<void> => {
    try {
      if ((window as any).INVOICE_DATA) {
        setInvoiceData((window as any).INVOICE_DATA);
        setLoading(false);
        return;
      }

      const invoiceId = getInvoiceIdFromUrl();
      const data = await invoiceApiClient.getInvoice(parseInt(invoiceId, 10));

      setInvoiceData(data as InvoiceData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = (): void => {
    window.print();
  };

  const handleViewPDF = (): void => {
    const invoiceId = invoiceData?.id || getInvoiceIdFromUrl();
    if (!invoiceId) {
      alert('Invoice ID tidak ditemukan');
      return;
    }

    const pdfUrl = `/invoices/${invoiceId}/react-pdf`;
    window.open(pdfUrl, '_blank');
  };

  const handleSendEmail = async (): Promise<void> => {
    if (!invoiceData?.customer_email) {
      alert('Email customer tidak tersedia untuk invoice ini');
      return;
    }

    const confirmed = window.confirm(
      `Kirim invoice ini ke email: ${invoiceData.customer_email}?`
    );

    if (!confirmed) return;

    setEmailSending(true);
    setEmailSent(false);

    try {
      let invoiceId: string | number | undefined = null;

      if (invoiceData?.id) {
        invoiceId = invoiceData.id;
      } else {
        invoiceId = getInvoiceIdFromUrl();
      }

      if (!invoiceId) {
        throw new Error('Invoice ID tidak ditemukan');
      }

      const apiUrl = `/api/v1/admin/invoices/${invoiceId}/send-email`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token') || ''}`,
        },
        body: JSON.stringify({
          email: invoiceData.customer_email,
          customer_name: invoiceData.customer_name || invoiceData.guest_name,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Gagal mengirim email');
      }

      setEmailSent(true);
      alert('Invoice berhasil dikirim via email!');
    } catch (err) {
      console.error('Email sending error:', err);
      console.error('Full error object:', err);
      alert(`Gagal mengirim email: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setEmailSending(false);
      setTimeout(() => setEmailSent(false), 3000);
    }
  };

  if (loading) {
    return (
      <div className='flex items-center justify-center min-h-screen'>
        <div className='text-center'>
          <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4'></div>
          <p className='text-gray-600'>Loading invoice...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className='flex items-center justify-center min-h-screen'>
        <div className='text-center'>
          <div className='text-red-600 mb-4'>
            <svg className='w-16 h-16 mx-auto' fill='currentColor' viewBox='0 0 20 20'>
              <path
                fillRule='evenodd'
                d='M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z'
                clipRule='evenodd'
              />
            </svg>
          </div>
          <h2 className='text-xl font-semibold text-gray-900 mb-2'>Error Loading Invoice</h2>
          <p className='text-gray-600 mb-4'>{error}</p>
          <button
            onClick={loadInvoiceData}
            className='px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700'
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-card'>
      {!pdfMode && (
        <div className='bg-white shadow-sm border-b px-6 py-4 print:hidden'>
          <div className='max-w-4xl mx-auto flex justify-between items-center'>
            <div>
              <h1 className='text-xl font-semibold text-gray-900'>Invoice Preview</h1>
              <p className='text-sm text-gray-600'>Invoice #{invoiceData?.invoice_no}</p>
            </div>
            <div className='flex space-x-3'>
              <button
                onClick={() => window.history.back()}
                className='px-4 py-2 border border-gray-300 text-gray-700 rounded hover:bg-gray-50'
              >
                Back
              </button>
              <button
                onClick={handleSendEmail}
                disabled={emailSending || !invoiceData?.customer_email}
                className={`px-4 py-2 rounded flex items-center space-x-2 ${emailSending
                    ? 'bg-gray-400 cursor-not-allowed'
                    : emailSent
                      ? 'bg-green-600 hover:bg-green-700'
                      : !invoiceData?.customer_email
                        ? 'bg-gray-400 cursor-not-allowed'
                        : 'bg-purple-600 hover:bg-purple-700'
                  } text-white`}
                title={!invoiceData?.customer_email ? 'Email customer tidak tersedia' : ''}
              >
                {emailSending ? (
                  <>
                    <div className='animate-spin rounded-full h-4 w-4 border-b-2 border-white'></div>
                    <span>Sending...</span>
                  </>
                ) : emailSent ? (
                  <>
                    <svg className='w-4 h-4' fill='currentColor' viewBox='0 0 20 20'>
                      <path
                        fillRule='evenodd'
                        d='M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z'
                        clipRule='evenodd'
                      />
                    </svg>
                    <span>Sent!</span>
                  </>
                ) : (
                  <>
                    <svg className='w-4 h-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                      <path
                        strokeLinecap='round'
                        strokeLinejoin='round'
                        strokeWidth={2}
                        d='M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z'
                      />
                    </svg>
                    <span>Send Email</span>
                  </>
                )}
              </button>
              <button
                onClick={handlePrint}
                className='px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center space-x-2'
              >
                <svg className='w-4 h-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                  <path
                    strokeLinecap='round'
                    strokeLinejoin='round'
                    strokeWidth={2}
                    d='M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z'
                  />
                </svg>
                <span>Print</span>
              </button>
              <button
                onClick={handleViewPDF}
                className='px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 flex items-center space-x-2'
              >
                <svg className='w-4 h-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                  <path
                    strokeLinecap='round'
                    strokeLinejoin='round'
                    strokeWidth={2}
                    d='M15 12a3 3 0 11-6 0 3 3 0 016 0z'
                  />
                  <path
                    strokeLinecap='round'
                    strokeLinejoin='round'
                    strokeWidth={2}
                    d='M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z'
                  />
                </svg>
                <span>View PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <div className={pdfMode ? 'py-0' : 'py-8'}>
        <InvoiceTemplate invoiceData={invoiceData} texts={texts as any} />
      </div>
    </div>
  );
};

export default InvoicePreview;