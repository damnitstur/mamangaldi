import React, { useEffect } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { InvoicePreview } from '@/components/Invoice';
import { useAuth } from '@/context/AuthContext';
import { ProtectedPage } from '@/components/ProtectedPage';
import { Loader2 } from 'lucide-react';

export default function InvoicePreviewPage() {
  const { id } = useParams<{ id: string }>();
  const { user, isLoading: authLoading } = useAuth();

  // Auth check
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

  if (!id) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-red-50 border border-red-300 text-red-700 px-6 py-4 rounded-lg">
          <p className="font-semibold">Invalid Invoice</p>
          <p className="text-sm">Invoice ID not provided</p>
        </div>
      </div>
    );
  }

  useEffect(() => {
    // For backwards compatibility - also set window.INVOICE_ID if needed
    if (id) {
      (window as any).INVOICE_ID = id;
    }
  }, [id]);

  // Pass invoiceId as prop (updated InvoicePreview now supports this)
  return (
    <ProtectedPage requiredPermissions={['ViewAny:Invoice']}>
      <div id="invoice-preview" className="bg-gray-100 min-h-screen">
        <InvoicePreview invoiceId={id} pdfMode={false} />
      </div>
    </ProtectedPage>
  );
}
