/**
 * Booking Form Template Types
 * Shared TypeScript interfaces for all template components
 */

/** Template mode - determines behavior and styling */
export type TemplateMode = 'customer' | 'preview';

/** Base template props that all templates share */
export interface BaseTemplateProps {
  /** Determines behavior and styling */
  mode?: TemplateMode;
  /** Text content from API/database - can be nested */
  contents?: Record<string, any>;
  /** Show navigation buttons (next/prev) */
  showNavigation?: boolean;
}

/** Form data for Step 1 - Date & Capacity */
export interface Step1Data {
  checkin_date?: string;
  checkout_date?: string;
  capacity?: number;
}

/** Form data for Step 2 - Guest Info */
export interface Step2Data {
  guest_name?: string;
  customer_whatsapp?: string;
  customer_email?: string;
  country_code?: string;
  phone_valid?: boolean;
}

/** Form data for Step 3 - Payment */
export interface Step3Data {
  payment_type?: 'dp' | 'down_payment' | 'full_payment' | 'full';
  dp_amount?: number | string;
  tanggal_dp?: string;
  tanggal_pelunasan?: string;
  total_price?: number;
  total_nights?: number;
  checkin_date?: string;
  checkout_date?: string;
  kurang_bayar?: number;
  villa?: {
    nama_villa?: string;
    kapasitas?: number;
  };
}

/** Form data for Step 4 - Confirmation */
export interface Step4Data extends Step1Data, Step2Data, Step3Data {
  villa_name?: string;
  booking_code?: string;
  terms_accepted?: boolean;
  general_terms_accepted?: boolean;
}

/** Form data for Step 5 - Success */
export interface Step5Data {
  booking_code?: string;
  villa_name?: string;
  customer_whatsapp?: string;
  payment_type?: 'dp' | 'full';
  dp_amount?: number;
  tanggal_dp?: string;
  total_price?: number;
}

/** Transfer Modal Data */
export interface TransferModalData {
  payer_name?: string;
  payer_bank?: string;
  transfer_amount?: number;
  transfer_date?: string;
  transfer_reference?: string;
  proof_file?: File | null;
}

/** Bank Details for Transfer Modal */
export interface BankDetails {
  bank?: string;
  accountName?: string;
  accountNumber?: string;
}

/** Validation errors object */
export type ValidationErrors = Record<string, string | string[]>;

/** Change handler function signature */
export type ChangeHandler<T = any> = (field: string, value: T) => void;

/** Step 1 Template Props */
export interface Step1TemplateProps extends BaseTemplateProps {
  data?: Step1Data;
  onChange?: ChangeHandler;
  errors?: ValidationErrors;
  onNext?: () => void;
  onPrev?: () => void;
  onPrevious?: () => void;
  maxCapacity?: number;
}

/** Step 2 Template Props */
export interface Step2TemplateProps extends BaseTemplateProps {
  data?: Step2Data;
  onChange?: ChangeHandler;
  onPhoneChange?: (field: string, value: string, phoneData: any) => void;
  errors?: ValidationErrors;
  onNext?: () => void;
  onPrev?: () => void;
  onPrevious?: () => void;
  customHeader?: React.ReactNode;
}

/** Step 3 Template Props */
export interface Step3TemplateProps extends BaseTemplateProps {
  data?: Step3Data;
  onChange?: ChangeHandler;
  errors?: ValidationErrors;
  onNext?: () => void;
  onPrev?: () => void;
  onPrevious?: () => void;
  dpEnabled?: boolean;
  dpAutoCalculate?: boolean;
  minDp?: {
    percent: number;
    amount: number;
  };
}

/** Step 4 Template Props */
export interface Step4TemplateProps extends BaseTemplateProps {
  data?: Step4Data;
  onChange?: ChangeHandler;
  errors?: ValidationErrors;
  onSubmit?: () => void;
  onPrevious?: () => void;
  termsAccepted?: boolean;
  onTermsChange?: (accepted: boolean) => void;
  isLoading?: boolean;

  // --- Payment Method Selector ---
  // Shown when both gateway and transfer are available (payment_method_mode = 'both')
  paymentMethodMode?: 'gateway' | 'manual' | 'both' | 'none';
  selectedPaymentMethod?: 'gateway' | 'transfer' | null;
  onSelectPaymentMethod?: (method: 'gateway' | 'transfer') => void;
  bankAccount?: { bank_name: string; account_name: string; account_number: string } | null;

  // --- Runtime state (customer mode only) ---
  /** Server-validated tanggal_pelunasan from backend (Y-m-d) */
  tanggalPelunasan?: string | null;
  remainingPayment?: number;
  bookingPayload?: Record<string, any> | null;
  paymentStatus?: 'paid' | 'pending' | 'failed' | 'confirmed' | 'skipped' | null;
  onRetryPayment?: () => void;

  // --- Transfer Modal passthrough ---
  showTransferModal?: boolean;
  onCloseTransferModal?: () => void;
  transferModalProps?: Record<string, any>;

  // --- Terms Modal ---
  showTermsModal?: boolean;
  onOpenTermsModal?: () => void;
  onCloseTermsModal?: () => void;

  // --- Formatting ---
  formatDate?: (date: string | null | undefined) => string;

  /** Midtrans redirect URL — used as fallback when snap popup can't open (mobile, etc) */
  snapRedirectUrl?: string | null;
}

/** Step 5 Template Props */
export interface Step5TemplateProps extends BaseTemplateProps {
  data?: Step5Data;
  onCopyCode?: () => void;
  onWhatsApp?: () => void;
}

/** Transfer Modal Template Props */
export interface TransferModalTemplateProps extends BaseTemplateProps {
  data?: TransferModalData;
  bankDetails?: BankDetails;
  onChange?: ChangeHandler;
  errors?: ValidationErrors;
  onSubmit?: () => void;
  onCancel?: () => void;
  isSubmitting?: boolean;
  isSubmitted?: boolean;
  paymentType?: 'dp' | 'full_payment' | 'full';
  dpAmount?: number;
  totalPrice?: number;
  remainingPayment?: number;
  onFileChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  filePreview?: string;
  onCopy?: (text: string, label: string) => void;
  error?: string;
  pollError?: string;
  copyNotification?: string | null;
  paymentStatus?: 'pending' | 'paid' | 'failed' | null;
  rejectionReason?: string | null;
  rejectionNote?: string | null;
  requiredAmount?: number | null;
  paidAmount?: number | null;
  canResubmit?: boolean;
}

/** Pricing Breakdown Template Props */
export interface PricingBreakdownTemplateProps extends BaseTemplateProps {
  pricePerNight?: number;
  nights?: number;
  subtotal?: number;
  dpAmount?: number;
  remainingPayment?: number;
  totalPrice?: number;
  paymentType?: 'dp' | 'full';
  priceDetails?: string;
}

/** Success Page Template Props */
export interface SuccessPageTemplateProps extends BaseTemplateProps {
  bookingCode?: string;
  villaName?: string;
  whatsappNumber?: string;
  paymentType?: 'dp' | 'full';
  dpAmount?: number;
  tanggalDp?: string;
  totalPrice?: number;
  onCopyCode?: () => void;
  onWhatsApp?: () => void;
}
