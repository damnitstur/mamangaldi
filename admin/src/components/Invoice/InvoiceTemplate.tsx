import { FC, useMemo } from 'react';
import { Logo } from '@/components/Logo';
import InvoiceMainSections from './sections/InvoiceMainSections';
import { InvoiceData, InvoiceTexts } from '../../types/invoice';

interface InvoiceTemplateProps {
  invoiceData?: InvoiceData | null;
  texts?: InvoiceTexts | null;
}

interface ProcessedInvoiceData {
  invoiceNo: string;
  invoiceDate: string;
  dueDate: string;
  customer: {
    name: string;
    phone: string;
    email: string;
  };
  items: any[];
  subtotal: number;
  lineItemsTotal: number;
  discount: number;
  total: number;
  dailyPricing: any[];
  paymentSummary: {
    villaTotal: number;
    additionalServices: number;
    totalInvoice: number;
    dpAmount: number;
    additionalPayment: number;
    payments: Array<{
      amount: number;
      date: string | null;
      note: string | null;
    }>;
    totalPaid: number;
    remainingDue: number;
    discount: number;
    dpDate: string | null;
    totalPaidDate: string | null;
    lateFee: number;
  };
  paymentTotal: number;
}

const InvoiceTemplate: FC<InvoiceTemplateProps> = ({
  invoiceData = {},
  texts = null,
}) => {
  const defaultTexts: Partial<InvoiceTexts> & Record<string, any> = {
    header: {
      invoice_title: 'INVOICE',
      invoice_number_label: 'No Invoice:',
      invoice_date_label: 'Invoice Date:',
      due_date_label: 'Due Date:',
    },
    customer: {
      section_title: 'BILLED TO:',
      name_label: 'Nama:',
      phone_label: 'Phone:',
      email_label: 'Email:',
      checkin_label: 'Check-in:',
      checkout_label: 'Check-out:',
    },
    pricing: {
      daily_breakdown_title: 'Daily Pricing Breakdown',
      date_column: 'Date',
      day_type_column: 'Day Type',
      price_column: 'Price',
      villa_subtotal_label: 'Villa Subtotal:',
      weekday_tag: 'Weekday',
      friday_tag: 'Friday',
    },
    items: {
      section_title: 'Items',
      description_column: 'Description',
      checkin_column: 'Check-in',
      checkout_column: 'Check-out',
      qty_column: 'Qty',
      unit_price_column: 'Unit Price',
      total_column: 'Total',
      subtotal_label: 'Subtotal:',
      additional_items_label: 'Additional Items:',
      discount_label: 'Discount:',
      total_label: 'Total:',
    },
    payment: {
      section_title: 'Payment Summary',
      villa_booking_label: 'Villa Booking:',
      additional_services_label: 'Additional Services:',
      total_invoice: 'Total Invoice:',
      down_payment: 'Down Payment (DP):',
      late_fee_label: 'Late Fee (Keterlambatan):',
      additional_payment_label: 'Additional Payment:',
      total_paid_label: 'Total Paid:',
      remaining_due_label: 'Remaining Due:',
      fully_paid_message: '✓ PAID',
    },
    footer: {
      no_refund_title: 'Kebijakan Pembatalan',
      no_refund_description: 'Seluruh pembayaran bersifat non-refundable apabila pembatalan dari pihak pemesan.',
      payment_info_title: 'Informasi Rekening Pembayaran',
      bank_transfer_title: 'Bank Transfer:',
      bank_details: 'Bank BCA - 7475279271',
      bank_account_name: 'A/N: SAYIDA AL GINA',
      ewallet_title: 'Kontak Reservasi:',
      ewallet_options: 'WhatsApp CS',
      ewallet_number: '+62 859 2410 4493',
      management_title: 'Management Mamang Aldi',
      address: 'Jogjogan, Cisarua, Bogor Regency, West Java 16750, Indonesia',
      contact_info:
        'Phone: +62 859 2410 4493 | Email: cs@mamangaldi.com | Website: www.mamangaldi.com',
    },
  };

  const deepMerge = (
    target: Record<string, any>,
    source?: Record<string, any>
  ): Record<string, any> => {
    const result = { ...target };
    if (!source) return result;

    Object.keys(source).forEach((key) => {
      if (source[key] && typeof source[key] === 'object') {
        if (result[key] && typeof result[key] === 'object') {
          result[key] = deepMerge(result[key], source[key]);
        } else {
          result[key] = { ...source[key] };
        }
      } else if (source[key] !== undefined) {
        result[key] = source[key];
      }
    });

    return result;
  };

  const finalTexts: Partial<InvoiceTexts> = deepMerge(defaultTexts, texts || (invoiceData as any)?.texts) as any;

  const calculateVillaSubtotal = (): number => {
    let dailyPricingData = invoiceData.daily_pricing;

    if (typeof dailyPricingData === 'string') {
      try {
        dailyPricingData = JSON.parse(dailyPricingData);
      } catch {
        dailyPricingData = null;
      }
    }

    if (Array.isArray(dailyPricingData) && dailyPricingData.length > 0) {
      return dailyPricingData.reduce(
        (sum: number, day: any) => sum + parseFloat(day.price || 0),
        0
      );
    }

    return parseFloat((invoiceData as any)?.villa_subtotal || (invoiceData as any)?.sub_total || 0);
  };

  const calculateBaseVillaSubtotal = (): number => {
    let dailyPricingData = invoiceData.daily_pricing;

    if (typeof dailyPricingData === 'string') {
      try {
        dailyPricingData = JSON.parse(dailyPricingData);
      } catch {
        dailyPricingData = null;
      }
    }

    if (Array.isArray(dailyPricingData) && dailyPricingData.length > 0) {
      const total = dailyPricingData.reduce(
        (sum: number, day: any) => sum + parseFloat(day.base_price || day.price || 0),
        0
      );
      if (total > 0) {
        return total;
      }
    }

    return parseFloat((invoiceData as any)?.villa_subtotal || (invoiceData as any)?.sub_total || 0);
  };

  const calculateProperTotal = (): number => {
    const villaSubtotal = calculateVillaSubtotal();

    let lineItemsData = invoiceData.line_items;
    if (typeof lineItemsData === 'string') {
      try {
        lineItemsData = JSON.parse(lineItemsData);
      } catch {
        lineItemsData = [];
      }
    }
    if (!Array.isArray(lineItemsData)) {
      lineItemsData = [];
    }

    const lineItemsSubtotal = lineItemsData.reduce(
      (sum: number, item: any) =>
        sum + parseFloat(item.quantity || 1) * parseFloat(item.unit_price || 0),
      0
    );

    const calculatedTotal = villaSubtotal + lineItemsSubtotal;
    const dbTotal = parseFloat((invoiceData as any)?.total_price || 0);
    return dbTotal > 0 ? dbTotal : calculatedTotal;
  };

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString: string | null | undefined): string => {
    if (!dateString) return '-';

    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return '-';

      return date.toLocaleDateString('id-ID', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return '-';
    }
  };

  const processedData = useMemo<ProcessedInvoiceData>(() => {
    const baseSubtotal = calculateBaseVillaSubtotal();

    let lineItemsData = invoiceData.line_items;
    if (typeof lineItemsData === 'string') {
      try {
        lineItemsData = JSON.parse(lineItemsData);
      } catch {
        lineItemsData = [];
      }
    }
    if (!Array.isArray(lineItemsData)) {
      lineItemsData = [];
    }

    const lineItemsSubtotal = lineItemsData.reduce(
      (sum: number, item: any) =>
        sum + parseFloat(item.quantity || 1) * parseFloat(item.unit_price || 0),
      0
    );

    const computeDiscount = (): number => {
      let sp = invoiceData.daily_pricing;
      if (typeof sp === 'string') {
        try {
          sp = JSON.parse(sp);
        } catch {
          sp = null;
        }
      }
      if (!Array.isArray(sp)) return 0;
      return sp.reduce((sum: number, day: any) => {
        const base = parseFloat(day.base_price || 0);
        const price = parseFloat(day.price || 0);
        const diff = (base || 0) - price;
        return sum + (diff > 0 ? diff : 0);
      }, 0);
    };

    const discount = computeDiscount();
    const computedTotal = baseSubtotal - discount + lineItemsSubtotal;
    const dbTotal = parseFloat((invoiceData as any)?.total_price || 0);

    return {
      invoiceNo: (invoiceData as any)?.invoice_no || 'INV-000000-000',
      invoiceDate: (invoiceData as any)?.invoice_date || new Date().toISOString().split('T')[0],
      dueDate: (invoiceData as any)?.due_date || new Date().toISOString().split('T')[0],
      customer: {
        name: (invoiceData as any)?.guest_name || (invoiceData as any)?.customer_name || 'N/A',
        phone: (invoiceData as any)?.customer_phone || 'N/A',
        email: (invoiceData as any)?.customer_email || 'N/A',
      },
      items: [
        {
          name: (invoiceData as any)?.villa_name || 'Villa Booking',
          checkinDate: (invoiceData as any)?.checkin_date || new Date().toISOString().split('T')[0],
          checkoutDate: (invoiceData as any)?.checkout_date || new Date().toISOString().split('T')[0],
          qty: 1,
          unitPrice: baseSubtotal || parseFloat((invoiceData as any)?.sub_total || 0),
          subtotal: baseSubtotal || parseFloat((invoiceData as any)?.sub_total || 0),
        },
        ...lineItemsData.map((item: any) => ({
          name: item.description || 'Additional Item',
          checkinDate: item.checkin_date || item.checkinDate || item.date || null,
          checkoutDate: item.checkout_date || item.checkoutDate || item.date || null,
          qty: parseInt(item.quantity || 1),
          unitPrice: parseFloat(item.unit_price || 0),
          subtotal: parseFloat(item.quantity || 1) * parseFloat(item.unit_price || 0),
        })),
      ],
      subtotal: baseSubtotal + lineItemsSubtotal,
      lineItemsTotal: lineItemsData.reduce(
        (sum: number, item: any) =>
          sum + parseFloat(item.quantity || 1) * parseFloat(item.unit_price || 0),
        0
      ),
      discount,
      total: dbTotal > 0 ? dbTotal : computedTotal,
      paymentSummary: {
        villaTotal: calculateVillaSubtotal(),
        additionalServices: lineItemsData.reduce(
          (sum: number, item: any) =>
            sum + parseFloat(item.quantity || 1) * parseFloat(item.unit_price || 0),
          0
        ),
        totalInvoice: calculateProperTotal(),
        dpAmount: parseFloat((invoiceData as any)?.dp_amount || 0),
        additionalPayment:
          parseFloat((invoiceData as any)?.paid_amount || 0) -
          parseFloat((invoiceData as any)?.dp_amount || 0),
        payments: (() => {
          let payments = (invoiceData as any)?.payments;
          if (typeof payments === 'string') {
            try {
              payments = JSON.parse(payments);
            } catch {
              payments = [];
            }
          }
          if (!Array.isArray(payments)) payments = [];
          return payments.map((p: any) => ({
            amount: parseFloat(p.amount || p.amt || 0),
            date: p.date || p.tanggal || null,
            note: p.note || p.keterangan || null,
          }));
        })(),
        totalPaid: parseFloat((invoiceData as any)?.paid_amount || 0),
        remainingDue: (() => {
          const dbDueAmount = parseFloat((invoiceData as any)?.due_amount || 0);
          if ((invoiceData as any)?.due_amount !== null && (invoiceData as any)?.due_amount !== undefined) {
            return dbDueAmount;
          }
          console.warn('[InvoiceTemplate] due_amount missing from server, calculating locally');
          return calculateProperTotal() - parseFloat((invoiceData as any)?.paid_amount || 0);
        })(),
        discount,
        dpDate: (invoiceData as any)?.dp_date || null,
        totalPaidDate:
          (invoiceData as any)?.paid_date ||
          (parseFloat((invoiceData as any)?.paid_amount || 0) > 0
            ? (invoiceData as any)?.updated_at
            : null),
        lateFee: parseFloat((invoiceData as any)?.late_fee || 0),
      },
      paymentTotal: calculateProperTotal(),
      dailyPricing: [],
    };
  }, [invoiceData]);

  const dailyPricing = useMemo(() => {
    let dailyPricingData = invoiceData.daily_pricing;

    if (typeof dailyPricingData === 'string') {
      try {
        dailyPricingData = JSON.parse(dailyPricingData);
      } catch {
        dailyPricingData = null;
      }
    }

    if (Array.isArray(dailyPricingData) && dailyPricingData.length > 0) {
      return dailyPricingData.map((day: any) => ({
        date: formatDate(day.date),
        dayType:
          day.day_type === 'friday'
            ? 'Friday'
            : day.day_type === 'weekend'
              ? 'Weekend'
              : 'Weekday',
        price: parseFloat(day.price || 0),
        is_special: Boolean(day.is_special || day.isSpecial || false),
        base_price: day.base_price !== undefined ? parseFloat(day.base_price || 0) : undefined,
        special_note: day.note || day.note_text || day.special_note || null,
      }));
    }

    return [];
  }, [invoiceData]);

  const BrandLogo: FC = () => <Logo height={24} variant="dark" />;

  return (
    <div className='max-w-3xl flex flex-col bg-white text-gray-950 p-4 sm:p-6'>
      <header className='pb-6'>
        <div className='grid text-lg 2xl:text-xl grid-cols-2 gap-2 w-full justify-between items-end'>
          <div>
            <BrandLogo />
          </div>
          <h1 className='font-bold  text-right w-full sm:w-auto'>
            {finalTexts.header?.invoice_title}
          </h1>
        </div>
      </header>

      <InvoiceMainSections
        finalTexts={finalTexts as InvoiceTexts}
        data={processedData}
        dailyPricing={dailyPricing}
        formatDate={formatDate}
        formatCurrency={formatCurrency}
      />
    </div>
  );
};

export default InvoiceTemplate;