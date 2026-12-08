// Core invoice text structure - matches config.editor structure
export interface InvoiceTexts {
  editTitle: string;
  loadingInvoice: string;
  loadingError: string;
  noDataAvailable: string;
  printButton: string;
  saveButton: string;
  cancelButton: string;
  savingIndicator: string;
  savedSuccess: string;
  sections: {
    invoiceDetails: string;
    customerInfo: string;
    villaInfo: string;
    customPricing: string;
    paymentStatus: string;
    lineItems: string;
    invoiceHistory: string;
  };
  // Field objects - use Fields suffix, but also expose without suffix for backwards compatibility
  invoiceDetailsFields?: Record<string, string>;
  customerInfoFields?: Record<string, string>;
  villaInfoFields?: Record<string, string>;
  customPricingFields?: Record<string, string>;
  paymentStatusFields?: Record<string, string>;
  lineItemsFields?: Record<string, string>;
  invoiceHistoryFields?: Record<string, string>;

  // Expose shorter names for easier access in components
  invoiceDetails?: Record<string, string>;
  customerInfo?: Record<string, string>;
  villaInfo?: Record<string, string>;
  customPricing?: Record<string, string>;
  paymentStatus?: Record<string, string>;
  lineItems?: Record<string, string>;
  invoiceHistory?: Record<string, string>;

  [key: string]: any; // Allow additional properties
}

// Helper interfaces for PDF rendering (optional, for type safety)
export interface HeaderTexts {
  invoice_title: string;
  invoice_number_label: string;
  invoice_date_label: string;
  due_date_label: string;
}

export interface CustomerTexts {
  section_title: string;
  name_label: string;
  phone_label: string;
  email_label: string;
  checkin_label: string;
  checkout_label: string;
}

export interface PricingTexts {
  daily_breakdown_title: string;
  date_column: string;
  day_type_column: string;
  price_column: string;
  villa_subtotal_label: string;
  weekday_tag: string;
  friday_tag: string;
  special_price_label?: string;
  daily_pricing_label?: string;
}

export interface ItemsTexts {
  section_title: string;
  description_column: string;
  checkin_column: string;
  checkout_column: string;
  qty_column: string;
  unit_price_column: string;
  total_column: string;
  subtotal_label: string;
  additional_items_label: string;
  discount_label: string;
  total_label: string;
}

export interface PaymentTexts {
  section_title: string;
  villa_booking_label: string;
  additional_services_label: string;
  total_invoice: string;
  down_payment: string;
  late_fee_label: string;
  additional_payment_label: string;
  total_paid_label: string;
  remaining_due_label: string;
  fully_paid_message: string;
}

export interface FooterTexts {
  no_refund_title: string;
  no_refund_description: string;
  payment_info_title: string;
  bank_transfer_title: string;
  bank_details: string;
  bank_account_name: string;
  ewallet_title: string;
  ewallet_options: string;
  ewallet_number: string;
  management_title: string;
  address: string;
  contact_info: string;
}

// Daily pricing item
export interface DailyPricingItem {
  date: string;
  price: string | number;
  base_price?: string | number;
  basePrice?: string | number;
  dayType?: string;
  day_type?: string;
  is_special?: boolean;
  special_note?: string;
  tag?: string;
  note?: string;
}

// Line item
export interface LineItem {
  description?: string;
  quantity?: string | number;
  unit_price?: string | number;
  checkin_date?: string;
  checkout_date?: string;
}

// Invoice data structures
export interface InvoiceData {
  id: string | number;
  invoice_no?: string;
  invoice_date?: string;
  due_date?: string;
  status?: string;
  lifecycle_status?: 'draft' | 'issued' | 'closed' | 'void' | string;
  issued_at?: string | null;
  void_reason?: string | null;
  daily_pricing?: string | DailyPricingItem[];
  line_items?: string | LineItem[];
  villa_subtotal?: number;
  sub_total?: number;
  total_price?: number;
  villa_name?: string;
  villa_address?: string;
  booking_code?: string;
  guest_name?: string;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  checkin_date?: string;
  checkout_date?: string;
  texts?: InvoiceTexts;
  [key: string]: any;
}

// Payment record
export interface PaymentRecord {
  amount: number;
  note?: string;
  date?: string;
}

// Payment summary
export interface PaymentSummary {
  villaTotal: number;
  additionalServices: number;
  lateFee: number;
  totalInvoice: number;
  dpAmount: number;
  dpDate?: string | null;
  payments: PaymentRecord[];
  totalPaid: number;
  totalPaidDate?: string | null;
  remainingDue: number;
}

// Computed invoice data
export interface InvoiceDataComputed {
  invoiceNo: string;
  invoiceDate: string;
  dueDate: string;
  customer: {
    name: string;
    phone: string;
    email: string;
  };
  items: Array<{
    name: string;
    checkinDate: string | null;
    checkoutDate: string | null;
    qty: number;
    unitPrice: number;
    subtotal: number;
  }>;
  subtotal: number;
  lineItemsTotal: number;
  discount: number;
  total: number;
  dailyPricing: DailyPricingItem[];
  paymentSummary: PaymentSummary;
  [key: string]: any;
}

// Component Props Interfaces

// CustomerInfoSection props
export interface CustomerInfoSectionProps {
  finalTexts: InvoiceTexts;
  data: InvoiceDataComputed;
  formatDate: (date: string | Date | null | undefined) => string;
}

// DailyPricingSection props
export interface DailyPricingSectionProps {
  dailyPricing: DailyPricingItem[];
  finalTexts: InvoiceTexts;
  formatCurrency: (value: string | number | null | undefined) => string;
}

// InvoiceMainSections props
export interface InvoiceMainSectionsProps {
  finalTexts: InvoiceTexts;
  data: InvoiceDataComputed;
  dailyPricing: DailyPricingItem[];
  formatDate: (date: string | Date | null | undefined) => string;
  formatCurrency: (value: string | number | null | undefined) => string;
}

// InvoiceItem for ItemsTableSection
export interface InvoiceItem {
  name: string;
  checkinDate: string | null;
  checkoutDate: string | null;
  qty: number;
  unitPrice: number;
  subtotal: number;
}

// ItemsTableSection props
export interface ItemsTableSectionProps {
  data: {
    items: InvoiceItem[];
    subtotal: number;
    lineItemsTotal: number;
    discount: number;
    total: number;
    paymentSummary?: {
      remainingDue: number;
    };
  };
  finalTexts: InvoiceTexts;
  formatDate: (date: string | Date | null | undefined) => string;
  formatCurrency: (value: string | number | null | undefined) => string;
}

// PaymentSummarySection props
export interface PaymentSummarySectionProps {
  data: {
    paymentSummary: PaymentSummary;
  };
  finalTexts: InvoiceTexts;
  formatCurrency: (value: string | number | null | undefined) => string;
  formatDate: (date: string | Date | null | undefined) => string;
}

// TermsAndPaymentInfoSection props
export interface TermsAndPaymentInfoSectionProps {
  finalTexts: InvoiceTexts;
  data: {
    paymentSummary: {
      remainingDue: number;
    };
  };
}

// PDF-specific text structure from pdf-texts.json
export interface PdfInvoiceTexts {
  company: {
    name: string;
    addressLine1: string;
    addressLine2: string;
    phone: string;
    email: string;
    website: string;
  };
  unpaidInvoice: {
    title: string;
    billedToLabel: string;
    invoiceNumberLabel: string;
    invoiceDateLabel: string;
    dueDateLabel: string;
    amountDueLabel: string;
    pageLabel: string;
  };
  header: {
    title: string;
    invoiceNumberLabel: string;
    bookingCodeLabel: string;
    villaNameLabel: string;
    villaAddressLabel: string;
    checkInLabel: string;
    checkInTime: string;
    checkOutLabel: string;
    checkOutTime: string;
  };
  pageone: {
    title: string;
    no: string;
    villaName: string;
    Customer: string;
    Capacity: string;
    AdditionalService: string;
  };
  detailsAdditionalService: {
    title: string;
    Includes: string;
    includesValue: string;
  };
  ReschedulePolicy: {
    [key: string]: string;
  };
  CheckinRules: {
    [key: string]: string;
  };
  footerPageOne: {
    help: string;
    helpDescription: string;
    helpTitle: string;
    helpTitleDescription: string;
    helpCenter: string;
    helpCenterTitle: string;
    helpCenterTitleDescription: string;
    helpCenterContact: string;
    helpCenterContactLink1: string;
    helpCenterContactLink2: string;
    helpCenterContactLink3: string;
  };
  customer: {
    sectionTitle: string;
    nameLabel: string;
    phoneLabel: string;
    emailLabel: string;
    checkinLabel: string;
    checkoutLabel: string;
  };
  items: {
    descriptionColumn: string;
    checkinColumn: string;
    checkoutColumn: string;
    qtyColumn: string;
    unitPriceColumn: string;
    totalColumn: string;
    subtotalLabel: string;
    discountLabel: string;
    totalLabel: string;
    villaBooking: string;
    additionalItem: string;
    noItems: string;
  };
  payment: {
    villaSectionTitle: string;
    additionalServicesTitle: string;
    totalInvoice: string;
    downPayment: string;
    lateFeeLabel: string;
    additionalPaymentLabel: string;
    totalPaid: string;
    remainingDue: string;
    fullyPaidMessage: string;
  };
  footer: {
    noRefundTitle: string;
    noRefundDescription: string;
    paymentInfoTitle: string;
    bankTransferTitle: string;
    bankName: string;
    bankAccountName: string;
    ewalletsTitle: string;
    ewalletOptions: string;
    ewalletsNumber: string;
    managementTitle: string;
    respectfullyYours: string;
    managementSignature: string;
  };
  invoicePage2: {
    header: {
      title: string;
      invoiceNumberLabel: string;
      invoiceDateLabel: string;
      iconRigt: string;
    }[];
    Section1: {
      title: string;
      no: string;
      paymentLabel: string;
      status: string;
    }[];
    Section2: {
      title: string;
      name: string;
      email: string;
      telp: string;
    }[];
    Section3: {
      title: string;
      alamat: string;
      checkin: string;
      durasi: string;
    }[];
    Section4TableHorizontal: {
      title: string;
      col1: string;
      col2: string;
      col3: string;
      col4: string;
      col5: string;
    }[];
    Footer: {
      title: string;
      title1: string;
    }[];
  };
}
