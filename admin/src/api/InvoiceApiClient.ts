import axios, { AxiosInstance } from 'axios';

export interface Invoice {
  id: number;
  invoice_no: string;
  booking_code: string;
  status: 'unpaid' | 'partial' | 'paid' | 'overdue' | 'draft' | 'issued' | 'closed' | 'void' | 'sent' | 'cancelled' | 'refunded';
  lifecycle_status?: 'draft' | 'issued' | 'closed' | 'void';
  is_paid: boolean;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  guest_name: string;
  villa_name: string;
  unit?: string;
  sub_total: number;
  other_fees: number;
  total_price: number;
  dp_amount: number;
  paid_amount: number;
  due_amount: number;
  invoice_total?: number;
  deposit_total?: number;
  grand_total_due?: number;
  custom_weekday_price?: number;
  custom_friday_price?: number;
  custom_weekend_price?: number;
  invoice_date?: string;
  due_date?: string;
  checkin_date?: string;
  checkout_date?: string;
  pax?: number;
  daily_pricing?: Array<{
    date: string;
    day_type: 'weekday' | 'friday' | 'weekend';
    price: number;
    description?: string;
    base_price?: number;
    is_special?: boolean;
    special_note?: string;
  }>;
  special_price_dates?: Array<{ date: string; price: number; note?: string }>;
  line_items?: Array<{
    id?: number | string;
    description: string;
    quantity?: number;
    qty?: number;
    unit_price?: number;
    price?: number;
    total?: number;
    category?: string;
  }>;
  payments?: Array<any>;
  property_id?: number;
  admin_id?: number;
  admin_name?: string;
  villa_address?: string;
  void_reason?: string;
  admin_notes?: string;
  created_at: string;
  updated_at: string;
  [key: string]: any;
}

export interface InvoiceItem {
  id: number;
  invoice_id: number;
  date?: string;
  label: string;
  qty: number;
  price: number;
  total: number;
  note?: string;
  category?: string;
  item_type?: string;
  payment_type?: 'dp' | 'pelunasan';
  is_payment: boolean;
  created_at: string;
  updated_at: string;
}

export interface InvoiceResponse {
  success: boolean;
  message: string;
  data: {
    items?: Invoice[];
    invoice?: Invoice;
    invoices?: Invoice[];
    items_list?: InvoiceItem[];
    pagination?: {
      total: number;
      per_page: number;
      current_page: number;
      last_page: number;
      from: number;
      to: number;
      has_more: boolean;
    };
  };
}

interface ListInvoicesParams {
  per_page?: number;
  page?: number;
  'filter[status]'?: string;
  'filter[booking_id]'?: number;
  'filter[created_from]'?: string;
  'filter[created_to]'?: string;
  'filter[amount_from]'?: number;
  'filter[amount_to]'?: number;
  'sort'?: string;
  'search'?: string;
}

interface UpdateInvoiceData {
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  guest_name?: string;
  villa_name?: string;
  unit?: string;
  pax?: number;
  invoice_date?: string;
  due_date?: string;
  checkin_date?: string;
  checkout_date?: string;
  custom_weekday_price?: number;
  custom_friday_price?: number;
  custom_weekend_price?: number;
  other_fees?: number;
  dp_amount?: number;
  special_price_dates?: Array<{ date: string; price: number; note?: string }>;
  line_items?: Array<{ id?: number; description: string; quantity: number; unit_price: number; total?: number }>;
  payments?: Array<{ amount: number; date?: string; note?: string }>;
  [key: string]: any;
}

export class InvoiceApiClient {
  private api: AxiosInstance;
  private baseURL = ''; // Use relative paths for same-origin requests
  private apiPath = '/api/v1/admin/invoices'; // Match Laravel apiResource route

  constructor() {
    this.api = axios.create({
      baseURL: this.baseURL,
      timeout: 30000,
    });

    // Add token to all requests
    this.api.interceptors.request.use((config) => {
      const token = localStorage.getItem('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Handle response errors
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Save current location before redirect
          localStorage.setItem('returnAfterLogin', window.location.pathname + window.location.search);
          localStorage.removeItem('auth_token');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  /**
   * Get list of invoices (simple pagination only)
   * Filtering, sorting, searching handled by frontend
   */
  async getInvoices(page = 1, perPage = 20) {
    try {
      const response = await this.api.get<InvoiceResponse>(this.apiPath, {
        params: { page, per_page: perPage },
      });

      const invoices = response.data.data.items || [];
      const pagination = response.data.data.pagination;

      return {
        items: invoices,
        pagination,
      };
    } catch (error: any) {
      console.error('[Invoice] Error fetching invoices:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get single invoice details
   */
  async getInvoice(invoiceId: number): Promise<Invoice> {
    try {
      const response = await this.api.get<InvoiceResponse>(
        `${this.apiPath}/${invoiceId}`
      );
      return (response.data.data.invoice || response.data.data) as Invoice;
    } catch (error: any) {
      const errorMsg = error?.response?.data?.message || error?.message || 'Unknown error';
      console.error(`[Invoice] Error fetching invoice ${invoiceId}:`, {
        status: error?.response?.status,
        message: errorMsg,
        url: error?.config?.url,
      });
      throw error;
    }
  }

  /**
   * Update invoice
   */
  async updateInvoice(invoiceId: number, data: UpdateInvoiceData) {
    try {
      const response = await this.api.put<InvoiceResponse>(
        `${this.apiPath}/${invoiceId}`,
        data
      );
      return response.data.data.invoice || response.data.data;
    } catch (error: any) {
      const errorMsg = error?.response?.data?.message || error?.message || 'Unknown error';
      const errorData = {
        status: error?.response?.status,
        message: errorMsg,
        data: error?.response?.data,
        url: error?.config?.url,
      };
      console.error(`[Invoice] Error updating invoice:`, errorData);
      throw new Error(`Failed to update invoice: ${errorMsg}`);
    }
  }

  /**
   * Regenerate invoice pricing with optional date parameters
   */
  async regeneratePricing(invoiceId: number, checkinDate?: string, checkoutDate?: string) {
    try {
      const payload = {};
      if (checkinDate) Object.assign(payload, { checkin_date: checkinDate });
      if (checkoutDate) Object.assign(payload, { checkout_date: checkoutDate });

      const response = await this.api.post<InvoiceResponse>(
        `${this.apiPath}/${invoiceId}/regenerate`,
        payload
      );
      return response.data.data.invoice || response.data.data;
    } catch (error: any) {
      console.error(`[Invoice] Error regenerating pricing:`, {
        status: error?.response?.status,
        message: error?.response?.data?.message || error?.message,
      });
      throw error;
    }
  }

  /**
   * Delete invoice
   */
  async deleteInvoice(invoiceId: number) {
    try {
      const response = await this.api.delete<InvoiceResponse>(
        `${this.apiPath}/${invoiceId}`
      );
      return response.data;
    } catch (error: any) {
      console.error(`[Invoice] Error deleting invoice:`, {
        status: error?.response?.status,
        message: error?.response?.data?.message || error?.message,
      });
      throw error;
    }
  }

  /**
   * Get invoice statistics
   */
  async getInvoiceStats(fromDate?: string, toDate?: string) {
    try {
      const response = await this.api.get<InvoiceResponse>(
        `${this.apiPath}/stats`, {
        params: {
          from_date: fromDate,
          to_date: toDate
        }
      }
      );
      return response.data.data;
    } catch (error: any) {
      console.error('[Invoice] Error fetching statistics:', {
        status: error?.response?.status,
        message: error?.response?.data?.message || error?.message,
      });
      throw error;
    }
  }

/**
    * Send invoice via email with custom subject, body, and optional PDF
    */
  async sendInvoiceEmail(
    invoiceId: number,
    emailPayload: {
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
  ) {
    try {
      const response = await this.api.post<InvoiceResponse>(
        `/api/v1/admin/invoices/${invoiceId}/send-email`,
        emailPayload
      );
      return response.data.data;
    } catch (error: any) {
      const errorMsg = error?.response?.data?.message || error?.message || 'Failed to send email';
      console.error(`[Invoice] Error sending email:`, {
        status: error?.response?.status,
        message: errorMsg,
        url: error?.config?.url,
      });
      throw new Error(errorMsg);
    }
  }

  /**
   * Record payment on invoice (transactional, recalculates totals)
   */
  async recordPayment(invoiceId: number, data: {
    amount: number;
    billingType?: string;
    note?: string;
    paymentMethod?: string;
  }) {
    try {
      const response = await this.api.post<InvoiceResponse>(
        `${this.apiPath}/${invoiceId}/record-payment`,
        data
      );
      return response.data.data;
    } catch (error: any) {
      console.error(`[Invoice] Error recording payment:`, error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Issue invoice (draft → issued, locks content)
   */
  async issueInvoice(invoiceId: number) {
    try {
      const response = await this.api.post<InvoiceResponse>(
        `${this.apiPath}/${invoiceId}/issue`
      );
      return response.data.data;
    } catch (error: any) {
      console.error(`[Invoice] Error issuing invoice:`, error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Void invoice (draft/issued → void)
   */
  async voidInvoice(invoiceId: number, reason: string) {
    try {
      const response = await this.api.post<InvoiceResponse>(
        `${this.apiPath}/${invoiceId}/void`,
        { reason }
      );
      return response.data.data;
    } catch (error: any) {
      console.error(`[Invoice] Error voiding invoice:`, error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Close invoice (issued → closed)
   */
  async closeInvoice(invoiceId: number) {
    try {
      const response = await this.api.post<InvoiceResponse>(
        `${this.apiPath}/${invoiceId}/close`
      );
      return response.data.data;
    } catch (error: any) {
      console.error(`[Invoice] Error closing invoice:`, error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get invoice PDF binary
   */
  async getInvoicePdf(invoiceId: number): Promise<Blob> {
    try {
      const response = await this.api.get<Blob>(
        `${this.apiPath}/${invoiceId}/pdf`,
        { responseType: 'blob' }
      );
      return response.data;
    } catch (error: any) {
      console.error(`[Invoice] Error fetching PDF:`, error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Download invoice PDF directly to client machine
   */
  async downloadInvoicePdf(invoiceId: number, filename?: string): Promise<void> {
    const blob = await this.getInvoicePdf(invoiceId);
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || `invoice-${invoiceId}.pdf`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    }, 100);
  }

  /**
   * Get Receipt & Voucher combined PDF binary
   */
  async getReceiptVoucherPdf(invoiceId: number): Promise<Blob> {
    try {
      const response = await this.api.get<Blob>(
        `${this.apiPath}/${invoiceId}/receipt-voucher-pdf`,
        { responseType: 'blob' }
      );
      return response.data;
    } catch (error: any) {
      console.error(`[Invoice] Error fetching Receipt & Voucher PDF:`, error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Download Receipt & Voucher PDF directly to client machine
   */
  async downloadReceiptVoucherPdf(invoiceId: number, filename?: string): Promise<void> {
    const blob = await this.getReceiptVoucherPdf(invoiceId);
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || `Receipt-Voucher-${invoiceId}.pdf`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    }, 100);
  }
}

export const invoiceApiClient = new InvoiceApiClient();
