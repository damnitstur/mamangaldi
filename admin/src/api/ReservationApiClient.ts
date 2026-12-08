import axios, { AxiosInstance } from 'axios';
import { Reservation } from '@/types/booking';

// ─── API Response Contracts (strict, no fallbacks) ──────────

/** Reservation Request — pending booking awaiting admin approval */
export interface ReservationRequest {
  id: number;
  booking_code: string;
  guest_name: string;
  guest_email: string;
  guest_phone?: string;
  checkin_date: string;
  checkout_date: string;
  guest_count?: number;
  total_price?: number;
  status: 'submitted' | 'reviewing' | 'conflict' | 'approved' | 'rejected' | 'expired';
  property_id?: number;
  property?: { id: number; name: string };
  payment_type?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface PaginatedData<T> {
  items: T[];
  pagination: {
    total: number;
    per_page: number;
    current_page: number;
    last_page: number;
    from: number;
    to: number;
    has_more: boolean;
  };
}

/** Workspace aggregate — single request for operational view */
export interface WorkspaceData {
  reservation: Reservation;
  invoice: WorkspaceInvoice | null;
  obligations: WorkspaceObligation[];
  billings: WorkspaceBilling[];
  payments: WorkspacePayment[];
  payment_attempts: WorkspaceAttempt[];
  available_actions: string[];
  bank_account: {
    bank_name: string;
    account_name: string;
    account_number: string;
  } | null;
  email_flags: {
    confirmation_sent_at: string | null;
    receipt_sent_at: string | null;
  };
  customer_credit: CustomerCredit;
}

/** Customer credit balance — unallocated funds from overpayments */
export interface CustomerCredit {
  available: number;                     // total Rp available as credit right now
  payments_with_credit: CreditPayment[]; // source payments that hold credit
}

export interface CreditPayment {
  id: number;
  amount: number;           // original payment amount
  credit_remaining: number; // how much is still available as credit
  settled_at: string | null;
  method: string;
  payer_name: string | null;
}

export interface WorkspaceInvoice {
  id: number;
  invoice_no: string;
  payment_status: string;     // 'unpaid' | 'partial' | 'paid' | 'overdue'
  lifecycle_status: string;   // 'draft' | 'issued' | 'void' | 'closed'
  invoice_total: number;
  deposit_total: number;
  grand_total_due: number;
  paid_amount: number;
  due_amount: number;
  is_paid: boolean;
  due_date: string | null;
  issued_at: string | null;
  voided_at: string | null;
  void_reason: string | null;
  closed_at: string | null;
  admin_notes: string | null;
  created_at: string;
}

export interface ObligationPaymentEntry {
  id: number;
  amount: number;        // allocated amount to this obligation (may differ from original payment)
  method: string;
  settled_at: string | null;
}

export interface WorkspaceObligation {
  id: number;
  type: string;          // 'down_payment' | 'settlement' | 'security_deposit' | 'penalty'
  label: string;         // Human label from DB e.g. 'Down Payment', 'Full Settlement'
  status: string;        // 'pending' | 'partial' | 'fulfilled' | 'overdue' | 'held' | 'released'
  priority: number;
  target_amount: number;
  paid_amount: number;
  due_date: string | null;
  created_at: string;
  allocated_payments: ObligationPaymentEntry[];
}

export interface WorkspaceBillingPayment {
  id: number;
  amount: number;
  method: string;
  status: string;
  settled_at: string | null;
}

export interface WorkspaceBilling {
  id: number;
  uuid: string;
  label: string;
  billing_type: string;
  amount: number;
  due_date: string | null;
  status: string; // unpaid, paid, cancelled
  payment_method_mode: string;
  payment_url: string | null;
  issued_at: string | null;
  paid_at: string | null;
  cancelled_at: string | null;
  obligation_id: number | null;
  payments: WorkspaceBillingPayment[];
}

export interface WorkspacePayment {
  id: number;
  direction: 'in' | 'out' | 'none';
  category: string;                     // 'reservation' | 'credit_applied' | 'refund'
  method: string;                       // 'bank_transfer' | 'internal_credit' | etc.
  status: string;
  amount: number;
  credit_remaining: number;             // 0 = fully allocated; >0 = has unallocated credit
  billing_id: number | null;
  source_credit_payment_id: number | null; // set only on category='credit_applied'
  obligation_type: string | null;       // e.g. 'down_payment' | 'settlement' | null
  obligation_label: string | null;
  refund_parent_id: number | null;
  refundable_remaining: number | null;
  payer_name: string | null;
  reference_number: string | null;
  payment_date: string | null;
  settled_at: string | null;
  created_at: string;
  admin_notes: string | null;
}

export interface WorkspaceAttempt {
  id: number;
  gateway: string;
  gateway_order_id: string;
  gateway_transaction_id: string | null;
  payment_type: string | null;
  status: string;
  amount: number;
  attempted_at: string | null;
  completed_at: string | null;
  created_at: string;
}

// ─── Client ─────────────────────────────────────────────────

class ReservationApiClient {
  private api: AxiosInstance;
  private basePath = '/api/v1/admin/bookings';

  constructor() {
    this.api = axios.create({ timeout: 30000 });

    this.api.interceptors.request.use((config) => {
      const token = localStorage.getItem('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('auth_token');
          window.location.href = '/login';
        }
        throw error;
      }
    );
  }

  /**
   * List reservations with pagination and filters
   */
  async listReservations(
    page: number = 1,
    perPage: number = 20,
    filters?: Record<string, string | number>
  ) {
    const params = new URLSearchParams();
    params.append('page', page.toString());
    params.append('per_page', perPage.toString());

    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== null && value !== undefined && value !== '') {
          params.append(key, value.toString());
        }
      });
    }

    const response = await this.api.get<ApiResponse<PaginatedData<Reservation>>>(
      `${this.basePath}?${params.toString()}`
    );

    return {
      items: response.data.data.items,
      pagination: response.data.data.pagination,
    };
  }

  /**
   * Get reservation workspace aggregate
   *
   * Single request for all operational data.
   * This is the ONLY method workspace pages should use.
   */
  async getReservationWorkspace(reservationId: number): Promise<WorkspaceData> {
    const response = await this.api.get<ApiResponse<WorkspaceData>>(
      `${this.basePath}/${reservationId}/workspace`
    );
    return response.data.data;
  }

  /**
   * Create a billing request
   */
  async createBilling(reservationId: number, data: any) {
    const response = await this.api.post(`${this.basePath}/${reservationId}/billings`, data);
    return response.data;
  }

  /**
   * Approve a pending reservation
   */
  async approveReservation(reservationId: number) {
    const response = await this.api.post(`${this.basePath}/${reservationId}/approve`);
    return response.data;
  }

  /**
   * Cancel a reservation
   */
  async cancelReservation(reservationId: number, reason: string) {
    const response = await this.api.post(`${this.basePath}/${reservationId}/cancel`, { reason });
    return response.data;
  }

  /**
   * Apply available customer credit to a billing.
   *
   * Credit is money already received but not yet consumed by a billing.
   * This creates a real payment ledger row (category=credit_applied, method=internal_credit).
   * Backend will decrement source payment's credit_remaining via row-level lock.
   */
  async applyCreditToBilling(
    reservationId: number,
    payload: {
      source_payment_id: number;
      billing_id: number;
      amount: number;
    }
  ): Promise<{ message: string }> {
    const response = await this.api.post(
      `${this.basePath}/${reservationId}/apply-credit`,
      payload
    );
    return response.data.data;
  }

  /**
   * ═══ Reservation Requests (pending bookings awaiting approval) ═══
   */

  private requestPath = '/api/v1/admin/booking-requests';

  /**
   * List pending reservation requests
   */
  async listReservationRequests(
    page: number = 1,
    perPage: number = 20,
    filters?: Record<string, string | number>
  ) {
    const params = new URLSearchParams();
    params.append('page', page.toString());
    params.append('per_page', perPage.toString());

    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== null && value !== undefined && value !== '') {
          params.append(key, value.toString());
        }
      });
    }

    const response = await this.api.get(`${this.requestPath}?${params.toString()}`);
    return {
      items: response.data.data.items as ReservationRequest[],
      pagination: response.data.data.pagination,
    };
  }

  /**
   * Get count of pending requests (for sidebar badge)
   */
  async getRequestsCount(): Promise<number> {
    const response = await this.api.get(`${this.requestPath}/count`);
    return response.data.data?.pending_count || 0;
  }

  /**
   * Approve a reservation request → creates Reservation
   */
  async approveRequest(requestId: number) {
    const response = await this.api.post(`${this.requestPath}/${requestId}/approve`);
    return response.data;
  }

  /**
   * Reject a reservation request
   */
  async rejectRequest(requestId: number, reason: string) {
    const response = await this.api.post(`${this.requestPath}/${requestId}/reject`, { reason });
    return response.data;
  }

  /**
   * Get villas/properties for dropdown (booking links, availability checks).
   * Uses admin/villas endpoint — returns Property with id + nama_villa.
   * DO NOT use this for reservation property changes; use getDomainProperties() instead.
   */
  async getProperties() {
    const response = await this.api.get('/api/v1/admin/villas', { params: { per_page: 100 } });
    return response.data;
  }

  /**
   * Get domain properties for reservation property change dropdown.
   * Uses OTA endpoint — returns Property model with id + name that matches reservation.property_id.
   * Returns array directly (OTA response shape: { data: [...items], pagination })
   */
  async getDomainProperties(): Promise<{ id: number; name: string }[]> {
    const response = await this.api.get('/api/v1/ota/properties', { params: { per_page: 100 } });
    // OTA endpoint wraps: { data: [...items], pagination: {...} }
    const body = response.data;
    if (Array.isArray(body.data)) return body.data;
    if (Array.isArray(body))      return body;
    return [];
  }

  /**
   * Send lifecycle-aware email for a reservation (Reservation Confirmation, Receipt, Stay Confirmation).
   * React generates html_content + attachments. Laravel delivers + logs event.
   */
  async sendReservationEmail(
    reservationId: number,
    payload: {
      email: string;
      subject: string;
      html_content: string;
      cc?: string;
      email_type?: 'confirmation' | 'receipt';
      attachments?: Array<{ base64: string; filename: string; mime: string }>;
      // Legacy compat
      manual_pdf_base64?: string | null;
    }
  ) {
    const response = await this.api.post(
      `${this.basePath}/${reservationId}/send-email`,
      payload
    );
    return response.data;
  }

  /**
   * Confirm manual payment for a specific billing.
   * Admin records transfer → creates payment → allocation runs → billing marked paid.
   */
  async confirmBillingPayment(
    reservationId: number,
    billingId: number,
    data: {
      amount: number;
      method: 'bank_transfer' | 'cash' | 'qris' | 'other';
      payer_name?: string;
      payer_bank?: string;
      notes?: string;
      payment_date?: string;
    }
  ) {
    const response = await this.api.post(
      `${this.basePath}/${reservationId}/billings/${billingId}/confirm-payment`,
      data
    );
    return response.data;
  }

  /**
   * Send billing invoice email with PDF + ICS attachments.
   * React renders everything; Laravel delivers.
   */
  async sendBillingInvoice(
    reservationId: number,
    billingId: number,
    payload: {
      email: string;
      subject: string;
      html_content: string;
      cc?: string;
      attachments?: Array<{ base64: string; filename: string; mime: string }>;
    }
  ) {
    const response = await this.api.post(
      `${this.basePath}/${reservationId}/billings/${billingId}/send-invoice`,
      payload
    );
    return response.data;
  }

  /**
   * Delete a billing (only allowed if unpaid/cancelled).
   */
  async deleteBilling(reservationId: number, billingId: number) {
    const response = await this.api.delete(
      `${this.basePath}/${reservationId}/billings/${billingId}`
    );
    return response.data;
  }

  /**
   * Refund a settled payment.
   * Calls PaymentService::refund() on the backend.
   */
  async refundPayment(
    reservationId: number,
    data: {
      payment_id: number;
      refund_amount: number;
      reason: string;
    }
  ) {
    const response = await this.api.post(
      `${this.basePath}/${reservationId}/refund-payment`,
      data
    );
    return response.data;
  }
  /**
   * Change the villa/property of a confirmed reservation.
   * Calls ReservationService::changeProperty() on the backend.
   */
  async changeProperty(
    reservationId: number,
    data: {
      new_property_id: number;
      new_total_price?: number;
      reason: string;
    }
  ) {
    const response = await this.api.post(
      `${this.basePath}/${reservationId}/change-property`,
      data
    );
    return response.data;
  }
}

export const reservationApiClient = new ReservationApiClient();
export default reservationApiClient;

