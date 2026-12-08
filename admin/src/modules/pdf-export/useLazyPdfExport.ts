/**
 * Hook untuk lazy-load seluruh PDF Export functionality
 * Menggabungkan PdfRenderer, InvoicePdfService, dan PDF komponennya
 * 
 * Pola: Lazy-loading entire feature module
 * - Service, types, dan components hanya di-load saat hook digunakan
 * - Ideal untuk fitur optional seperti PDF export
 * - Terintegrasi dengan React Suspense
 */

import { useCallback, useState } from 'react';
import type React from 'react';

export interface PdfGenerationOptions {
  invoice: any;
  [key: string]: any;
}

export interface PdfUploadResponse {
  success: boolean;
  message: string;
  file_path?: string;
  file_size?: number;
  data?: any;
}

interface LazyPdfExportAPI {
  InvoicePdfService: any;
  generateAndUploadPdf: (
    component: React.ComponentType<any>,
    options: PdfGenerationOptions
  ) => Promise<PdfUploadResponse>;
  downloadPdfFromStorage: (invoiceId: number | string, filename?: string) => Promise<void>;
}

let pdfExportModuleCache: LazyPdfExportAPI | null = null;

/**
 * Lazy-load PDF export module
 * Memastikan PDF dependencies tidak ada di main bundle
 */
async function loadPdfExportModule(): Promise<LazyPdfExportAPI> {
  if (pdfExportModuleCache) {
    return pdfExportModuleCache;
  }

  try {
    // Dynamic import - memicu Vite code splitting
    // Path menunjuk ke file barrel di dalam modules/pdf-export
    const module = await import('./index');

    pdfExportModuleCache = {
      InvoicePdfService: module.InvoicePdfService,
      generateAndUploadPdf: module.InvoicePdfService.generateAndUploadPdf.bind(module.InvoicePdfService),
      downloadPdfFromStorage: module.InvoicePdfService.downloadPdfFromStorage.bind(module.InvoicePdfService),
    };

    return pdfExportModuleCache;
  } catch (error) {
    console.error('Failed to load PDF export module:', error);
    throw new Error(`Failed to load PDF export module: ${(error as Error).message}`);
  }
}

/**
 * Hook untuk mengakses PDF export functionality
 * 
 * Usage:
 * ```ts
 * const { generateAndUploadPdf, downloadPdf, isLoading, error } = useLazyPdfExport();
 * 
 * // Saat user click tombol "Generate PDF"
 * await generateAndUploadPdf(InvoicePdfDocument, { invoice: data });
 * ```
 */
export const useLazyPdfExport = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const generateAndUploadPdf = useCallback(
    async (
      PdfDocumentComponent: React.ComponentType<any>,
      options: PdfGenerationOptions
    ): Promise<PdfUploadResponse> => {
      setIsLoading(true);
      setError(null);

      try {
        const api = await loadPdfExportModule();
        const result = await api.generateAndUploadPdf(PdfDocumentComponent, options);

        if (!result.success) {
          throw new Error(result.message);
        }

        return result;
      } catch (err) {
        const error = err instanceof Error ? err : new Error('PDF operation failed');
        setError(error);
        return {
          success: false,
          message: error.message,
        };
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const downloadPdf = useCallback(
    async (invoiceId: number | string, filename?: string): Promise<void> => {
      setIsLoading(true);
      setError(null);

      try {
        const api = await loadPdfExportModule();
        await api.downloadPdfFromStorage(invoiceId, filename);
      } catch (err) {
        const error = err instanceof Error ? err : new Error('PDF download failed');
        setError(error);
        throw error;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  return {
    generateAndUploadPdf,
    downloadPdf,
    isLoading,
    error,
  };
};

export default useLazyPdfExport;
