/**
 * Invoice PDF Service
 * Mengambil PDF yang dibuat oleh Backend (pdfkit) via endpoint /api/v1/admin/invoices/:id/pdf
 */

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

export class InvoicePdfService {
  private static getAuthToken(): string {
    return localStorage.getItem('auth_token') || '';
  }

  private static getHeaders(): HeadersInit {
    const token = this.getAuthToken();
    return {
      Accept: 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    };
  }

  /**
   * Mengambil PDF dari backend dan mengubahnya ke Base64
   */
  static async getPdfBase64FromBackend(invoiceId: number | string): Promise<string> {
    try {
      const response = await fetch(`/api/v1/admin/invoices/${invoiceId}/pdf`, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch PDF from backend: ${response.status}`);
      }

      const blob = await response.blob();
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          try {
            const base64 = (reader.result as string).split(',')[1];
            resolve(base64);
          } catch (error) {
            reject(new Error('Failed to extract base64 from PDF'));
          }
        };
        reader.onerror = () => {
          reject(new Error('Failed to read PDF blob'));
        };
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error('PDF fetch failed:', error);
      throw error;
    }
  }

  /**
   * Kompatibilitas dengan pemanggil lama generatePdfBase64
   */
  static async generatePdfBase64(
    _componentOrInvoice: any,
    options?: PdfGenerationOptions
  ): Promise<string> {
    const invoiceId = options?.invoice?.id || _componentOrInvoice?.id || _componentOrInvoice;
    if (!invoiceId) {
      throw new Error('Invoice ID is required for PDF retrieval');
    }
    return this.getPdfBase64FromBackend(invoiceId);
  }

  static async uploadPdfToStorage(
    _invoiceId: number | string,
    _pdfBase64?: string
  ): Promise<PdfUploadResponse> {
    return {
      success: true,
      message: 'PDF managed by backend',
    };
  }

  static async generateAndUploadPdf(
    _component?: any,
    _options?: PdfGenerationOptions
  ): Promise<PdfUploadResponse> {
    return {
      success: true,
      message: 'PDF handled directly by backend',
    };
  }

  static async downloadPdfFromStorage(invoiceId: number | string, filename?: string): Promise<void> {
    try {
      const response = await fetch(`/api/v1/admin/invoices/${invoiceId}/pdf`, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Download failed with status ${response.status}`);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename || `invoice-${invoiceId}.pdf`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('PDF download failed:', error);
      throw error;
    }
  }
}

export default InvoicePdfService;
