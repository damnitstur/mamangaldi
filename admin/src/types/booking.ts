/**
 * Booking Form Types
 */

export interface VillaData {
  id?: number;
  nama_villa?: string;
  nome_villa?: string;
  total_price?: number;
  [key: string]: any;
}

export interface AdminInfo {
  admin_id?: number | null;
  admin_name?: string | null;
  whatsapp_number?: string | null;
}

export interface VillaApiResponse {
  villa: VillaData;
  admin_info?: AdminInfo;
}

export interface FormData {
  villa_id: string | number | null;
  villa: VillaData | null;
  checkin_date: string;
  checkout_date: string;
  capacity: number;
  guest_name: string;
  customer_whatsapp: string;
  customer_email: string;
  payment_type: string;
  dp_amount: string | number;
  total_price: number;
  total_nights: number;
  date_available: boolean;
  admin_id: number | null;
  admin_name: string | null;
  admin_whatsapp?: string | null;
  booking_rules_accepted: boolean;
  terms_accepted: boolean;
  country_code: string;
  phone_valid: boolean | null;
  pricing_breakdown: any;
  price_summary: any;
  calculation_log: any;
  accessDenied?: boolean;
  tanggal_dp?: string | null;
  tanggal_pelunasan?: string | null;
  has_fixed_pricing?: boolean;
  fixed_pricing_id?: number | null;
  fixed_pricing_dates?: {
    checkin: string;
    checkout: string;
    capacity?: number;
  } | null;
}

export interface BookingData {
  booking_code: string;
  payment_status?: string;
  midtrans_result?: any;
  [key: string]: any;
}

export interface BookingConfig {
  transfer_enabled?: boolean;
  midtrans_enabled?: boolean;
  dp_enabled?: boolean;
  dp_auto_calculate?: boolean;
}

export interface FormContents {
  step1?: Record<string, any>;
  step2?: Record<string, any>;
  step3?: Record<string, any>;
  step4?: Record<string, any>;
  buttons?: Record<string, string>;
  terms?: {
    title?: string;
    content?: string;
  };
  [key: string]: any;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export interface Step1Props {
  formData: FormData;
  updateFormData: (updates: Partial<FormData>) => void;
  contents: FormContents;
  onNext: () => void;
}

export interface Step2Props {
  formData: FormData;
  updateFormData: (updates: Partial<FormData>) => void;
  contents: FormContents;
  onNext: () => void;
  onPrevious: () => void;
}

export interface Step3Props {
  formData: FormData;
  updateFormData: (updates: Partial<FormData>) => void;
  contents: FormContents;
  bookingConfig: BookingConfig;
  onNext: () => void;
  onPrevious: () => void;
}

export interface Step4Props {
  formData: FormData;
  contents: FormContents;
  bookingConfig: BookingConfig;
  onPrevious: () => void;
  onBookingSuccess: (bookingData: BookingData) => void;
  updateFormData: (updates: Partial<FormData>) => void;
}

export interface SuccessPageProps {
  booking: BookingData | null;
  bookingCode: string;
  contents: FormContents;
}

export interface ProgressBarProps {
  currentStep: number;
  maxStep: number;
  contents: FormContents;
}

/**
 * Property Data (v2 domain type)
 */
export interface PropertyData {
  id?: number;
  name?: string;
  // v1 compat aliases
  nama_villa?: string;
  [key: string]: any;
}

/**
 * Guest Data (v2 domain type)
 */
export interface GuestData {
  id?: number;
  name?: string;
  email?: string;
  phone?: string;
}

/**
 * Financial Architecture (v3)
 */
export interface PaymentObligation {
  id: number;
  invoice_id: number;
  type: string;
  status: string;
  priority: number;
  target_amount: number;
  paid_amount: number;
  due_date?: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaymentLedger {
  id: number;
  reservation_id?: number | null;
  obligation_id?: number | null;
  direction: 'in' | 'out' | 'none';
  category: string;
  method: string;
  status: string;
  amount: number;
  payment_date?: string | null;
  settled_at?: string | null;
  created_at: string;
}

export type InvoiceLifecycleStatus = 'draft' | 'issued' | 'closed' | 'void';
export type InvoicePaymentStatus = 'unpaid' | 'partial' | 'paid' | 'overdue';

export interface InvoiceData {
  id: number;
  reservation_id: number;
  invoice_no: string;

  // Two-axis status (P4)
  status: InvoicePaymentStatus | string;             // payment projection: unpaid, partial, paid, overdue
  lifecycle_status: InvoiceLifecycleStatus | string;  // lifecycle: draft, issued, closed, void

  // Financial summary
  invoice_total: number;
  deposit_total: number;
  grand_total_due: number;
  paid_amount: number;
  due_amount: number;
  is_paid: boolean;

  // Lifecycle timestamps & actors (P4)
  issued_at?: string | null;
  issued_by?: number | null;
  voided_at?: string | null;
  voided_by?: number | null;
  void_reason?: string | null;
  closed_at?: string | null;
  closed_by?: number | null;

  // Operational
  due_date?: string | null;
  admin_notes?: string | null;
  created_at: string;

  // Relations
  obligations?: PaymentObligation[];
}

/**
 * PaymentAttempt — Gateway adapter layer (P3)
 * Tracks external gateway interactions (Midtrans, etc.)
 */
export interface PaymentAttemptData {
  id: number;
  reservation_request_id?: number | null;
  reservation_id?: number | null;
  obligation_id?: number | null;
  gateway: string;
  gateway_order_id: string;
  gateway_transaction_id?: string | null;
  snap_token?: string | null;
  payment_type?: string | null;
  status: 'pending' | 'processing' | 'success' | 'failed' | 'expired' | 'cancelled';
  amount: number;
  attempted_at?: string | null;
  completed_at?: string | null;
}

/**
 * Reservation — Domain Entity Type (v2)
 *
 * English-only field names matching the domain model.
 * The API response includes both v1 (Indonesian) and v2 (English) fields
 * during the migration period. Components should prefer v2 fields.
 */
export interface Reservation {
  id: number;
  booking_code: string;

  // Property
  property_id?: number;
  property?: PropertyData;
  villa?: VillaData; // v1 compat

  // Guest
  guest_id?: number;
  guest?: GuestData;
  guest_name?: string; // v1 compat (flattened from guest.name)
  customer_email?: string; // v1 compat
  customer_phone?: string; // v1 compat
  customer_whatsapp?: string | null; // v1 compat

  // Dates
  checkin_date: string | Date;
  checkout_date: string | Date;
  nights?: number;

  // Capacity
  guest_count?: number;
  capacity?: number; // v1 compat alias

  // Status
  status: string;
  domain_status?: string; // v2 domain status
  payment_status?: string | null;

  // Financial (v2 English)
  total_amount?: number;
  down_payment_amount?: number;
  paid_amount?: number;
  remaining_balance?: number;
  daily_pricing?: any;

  // Financial (v1 Indonesian — deprecated)
  total_price?: string | number; // Use total_amount instead
  uang_muka?: string | number; // Use down_payment_amount instead
  kurang_bayar?: string | number; // Use remaining_balance instead

  // Payment
  payment_method?: string | null;
  payment_type?: string | null; // v1 compat alias
  down_payment_date?: string | Date | null; // v2
  settlement_deadline?: string | Date | null; // v2
  tanggal_dp?: string | Date | null; // v1 compat — deprecated
  tanggal_pelunasan?: string | Date | null; // v1 compat — deprecated

  // Admin
  source_admin_id?: number | null;
  source_admin?: { id: number; name: string };
  admin_id?: number | null; // v1 compat alias
  admin_name?: string | null; // v1 compat alias

  // Block
  is_blocked?: boolean;
  is_calendar_block?: boolean; // v1 compat alias
  block_type?: string;

  // Transfer
  payer_name?: string | null;
  payer_bank?: string | null;
  transfer_proof?: string | null;
  transfer_amount?: string | number | null;
  transfer_date?: string | Date | null;
  transfer_reference?: string | null;

  // Meta
  source?: string;
  channel_id?: number | null;
  notes?: string;
  reservation_id?: number; // v2 alias for id
  rejection_reason?: string | null;
  rejection_notes?: string | null;
  rejection_note?: string | null;
  can_resubmit?: boolean;
  fixed_price_quote_id?: number | null;

  // Timestamps
  created_at: string | Date;
  updated_at: string | Date;
  confirmed_at?: string | Date | null;
  cancelled_at?: string | Date | null;

  // Financial Architecture (v3)
  payments?: PaymentLedger[];
  invoice?: InvoiceData;

  [key: string]: any;
}


