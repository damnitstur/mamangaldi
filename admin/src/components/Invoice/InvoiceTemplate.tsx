import { FC, useMemo } from 'react';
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

  const VillarianLogo: FC = () => (
    <svg
      width='102'
      height='24'
      viewBox='0 0 102 24'
      className='size-[1.2em] w-auto'
    >
      <path
        d='M0 4.93528C1.02364 5.23587 2.01828 5.62681 2.97208 6.10343C7.02859 8.16879 7.68905 11.0559 7.72476 13.5521C7.72476 13.6009 7.72476 13.6498 7.72476 13.6942V14.9778C7.0509 13.6453 4.99365 12.6815 3.17291 11.1402C1.53513 9.74113 0.0847894 7.90673 0 4.93528ZM8.68868 18.9176C8.68868 18.9176 8.09069 12.566 2.39195 13.6764C2.02439 13.7458 1.67034 13.8733 1.34324 14.054C2.19941 14.9767 2.94794 15.9929 3.57454 17.0832C4.7927 19.1013 5.57821 21.3485 5.8817 23.6834H11.1699L17.0739 6.87184H12.165L8.68868 18.9176ZM20.8046 0.0139463C20.1425 0.00022537 19.5015 0.245866 19.0196 0.697963C18.7846 0.906329 18.5973 1.16244 18.4703 1.44901C18.3433 1.73558 18.2795 2.04593 18.2833 2.35913C18.2802 2.67352 18.3443 2.98496 18.4712 3.27286C18.5982 3.56076 18.7851 3.81856 19.0196 4.02919C19.5082 4.47083 20.1446 4.7155 20.8046 4.7155C21.4647 4.7155 22.101 4.47083 22.5897 4.02919C22.825 3.81896 23.0127 3.56134 23.1404 3.27342C23.2682 2.9855 23.3329 2.67385 23.3305 2.35913C23.3334 2.04564 23.2688 1.73516 23.141 1.44861C23.0132 1.16207 22.8252 0.906106 22.5897 0.697963C22.1067 0.247497 21.4664 0.00212284 20.8046 0.0139463ZM18.4796 23.6834H23.1475V6.87184H18.4796V23.6834ZM25.8965 23.6834H30.5643V1.27537H25.8965V23.6834ZM47.0313 9.77223C47.4411 10.5668 47.6436 11.4511 47.6204 12.3439V23.6834H43.1578V21.3382H43.0328C42.7642 21.8665 42.3961 22.3385 41.9484 22.7285C41.4675 23.1385 40.9135 23.455 40.3151 23.6612C39.6052 23.899 38.8595 24.0131 38.1106 23.9988C37.1219 24.015 36.1409 23.8228 35.2322 23.4347C34.4131 23.0853 33.716 22.5027 33.2285 21.7602C32.7226 20.9273 32.4714 19.9658 32.5056 18.9931C32.4754 18.1779 32.6519 17.3684 33.0188 16.639C33.3532 16.0219 33.8362 15.4969 34.4245 15.1111C35.0462 14.7092 35.7288 14.4093 36.446 14.2227C37.2349 14.0181 38.0394 13.8784 38.8514 13.8052C39.8287 13.712 40.6141 13.6231 41.2076 13.5343C41.667 13.4858 42.1118 13.3453 42.5152 13.1212C42.6487 13.0337 42.7572 12.9133 42.8299 12.7716C42.9027 12.6299 42.9372 12.4718 42.9302 12.3128V12.2373C42.9474 11.9373 42.8971 11.6372 42.7828 11.359C42.6685 11.0808 42.4932 10.8315 42.2697 10.6295C41.7451 10.2202 41.0874 10.0177 40.4222 10.0609C39.7127 10.0244 39.0102 10.2159 38.4185 10.6073C37.9409 10.9469 37.5919 11.4365 37.4278 11.9975L33.0946 11.651C33.2906 10.6665 33.7378 9.74879 34.3932 8.98605C35.0713 8.21489 35.9295 7.62154 36.8923 7.25826C38.0319 6.82814 39.2439 6.62005 40.4624 6.64531C41.3655 6.64264 42.2653 6.75459 43.1399 6.97843C43.9559 7.18236 44.7304 7.52495 45.4292 7.99113C46.0996 8.44773 46.6492 9.05877 47.0313 9.77223ZM42.957 15.8928C42.7689 16.0026 42.5681 16.0891 42.359 16.1504C42.0791 16.2361 41.7945 16.3058 41.5066 16.3592C41.1942 16.4214 40.8819 16.4702 40.5695 16.5191L39.7216 16.6434C39.2237 16.7109 38.7364 16.8407 38.2712 17.0299C37.894 17.1761 37.5628 17.4199 37.3118 17.7361C37.078 18.0568 36.9586 18.4461 36.9726 18.842C36.9579 19.1214 37.0139 19.4 37.1356 19.6523C37.2572 19.9045 37.4405 20.1223 37.6688 20.2856C38.1963 20.6339 38.8214 20.8065 39.4538 20.7786C40.0856 20.7915 40.7108 20.6496 41.2746 20.3655C41.7803 20.1124 42.2087 19.7289 42.5152 19.2551C42.8125 18.7845 42.9674 18.2387 42.9614 17.6828L42.957 15.8928ZM59.1026 6.63199C58.206 6.61803 57.3302 6.9008 56.6125 7.43592C55.846 8.03315 55.2986 8.86522 55.0551 9.80332H54.8721V6.85851H50.3559V23.6701H55.006V14.1828C54.9916 13.5501 55.1456 12.9249 55.4522 12.3706C55.7558 11.8498 56.1993 11.4237 56.733 11.1402C57.293 10.8387 57.9216 10.6857 58.5582 10.6961C58.9192 10.6978 59.2797 10.72 59.6382 10.7627C59.9479 10.7919 60.2541 10.8499 60.553 10.9359V6.80965C60.3176 6.74663 60.0772 6.70354 59.8345 6.68084C59.598 6.65863 59.3436 6.63199 59.1026 6.63199ZM64.3149 0.000621898C63.6527 -0.0140595 63.0113 0.231703 62.5299 0.684625C62.2934 0.892021 62.1048 1.14785 61.977 1.43457C61.8491 1.72129 61.785 2.03214 61.7891 2.34581C61.7867 2.66053 61.8514 2.97217 61.9791 3.26009C62.1069 3.54801 62.2946 3.80562 62.5299 4.01585C63.0176 4.45937 63.6543 4.70531 64.3149 4.70531C64.9756 4.70531 65.6123 4.45937 66.1 4.01585C66.3353 3.80562 66.5231 3.54801 66.6508 3.26009C66.7785 2.97217 66.8433 2.66053 66.8408 2.34581C66.8449 2.03214 66.7808 1.73516 66.653 1.44861C66.5251 1.16207 66.3365 0.906106 66.1 0.697963C65.6152 0.238603 64.9749 -0.0019514 64.3149 0.0139463V0.000621898ZM61.9899 23.6701H66.6578V6.87184H61.9899V23.6701ZM83.1203 9.77223C83.5301 10.5668 83.7326 11.4511 83.7094 12.3439V23.6834H79.2468V21.3382H79.1263C78.8545 21.8658 78.4851 22.3374 78.0374 22.7285C77.5565 23.1385 77.0025 23.455 76.4041 23.6612C75.6942 23.899 74.9485 24.0131 74.1996 23.9988C73.2109 24.015 72.2299 23.8228 71.3212 23.4347C70.5021 23.0853 69.805 22.5027 69.3175 21.7602C68.8116 20.9273 68.5604 19.9658 68.5946 18.9931C68.5644 18.1779 68.7409 17.3684 69.1078 16.639C69.4423 16.0219 69.9252 15.4969 70.5135 15.1111C71.1352 14.7092 71.8178 14.4093 72.5351 14.2227C73.324 14.0181 74.1285 13.8784 74.9404 13.8052C75.9177 13.712 76.7031 13.6231 77.2967 13.5343C77.756 13.4858 78.2008 13.3453 78.6042 13.1212C78.7377 13.0337 78.8462 12.9133 78.9189 12.7716C78.9917 12.6299 79.0262 12.4718 79.0192 12.3128V12.2373C79.0361 11.9377 78.986 11.6381 78.8726 11.3601C78.7591 11.0821 78.5852 10.8325 78.3632 10.6295C77.8365 10.221 77.1776 10.0187 76.5112 10.0609C75.8018 10.025 75.0995 10.2165 74.5075 10.6073C74.0313 10.9473 73.6839 11.437 73.5213 11.9975L69.1836 11.651C69.3834 10.6678 69.8302 9.75095 70.4823 8.98605C71.1603 8.21489 72.0186 7.62154 72.9813 7.25826C74.1209 6.82814 75.3329 6.62005 76.5514 6.64531C77.4545 6.6424 78.3543 6.75435 79.229 6.97843C80.0449 7.18236 80.8194 7.52495 81.5183 7.99113C82.1886 8.44773 82.7382 9.05877 83.1203 9.77223ZM79.0594 15.8928C78.8713 16.0026 78.6705 16.0891 78.4614 16.1504C78.1816 16.2366 78.897 16.3063 77.609 16.3592C77.2966 16.4214 76.9843 16.4702 76.6719 16.5191L75.824 16.6434C75.3261 16.7109 74.8388 16.8407 74.3736 17.0299C73.997 17.1773 73.6661 17.4209 73.4142 17.7361C73.1804 18.0568 73.061 18.4461 73.075 18.842C73.0603 19.1214 73.1163 19.4 73.238 19.6523C73.3596 19.9045 73.543 20.1223 73.7712 20.2856C74.299 20.6333 74.9239 20.8059 75.5562 20.7786C76.188 20.7915 76.8132 20.6496 77.377 20.3655C77.8828 20.1124 78.3111 19.7289 78.6176 19.2551C78.9149 18.7845 79.0698 18.2387 79.0638 17.6828L79.0594 15.8928ZM101.265 9.60789C100.815 8.70037 100.11 7.94266 99.2348 7.42704C98.303 6.8999 97.2449 6.63432 96.1734 6.65864C95.069 6.62276 93.9796 6.9217 93.0496 7.51587C92.211 8.09159 91.5731 8.91276 91.2244 9.8655H91.0548V6.87184H86.4494V23.6834H91.1173V13.9696C91.0993 13.328 91.2403 12.6919 91.5279 12.1174C91.7828 11.6238 92.1767 11.2148 92.6614 10.9404C93.1682 10.6587 93.7411 10.5162 94.3215 10.5273C94.7318 10.5066 95.1416 10.5754 95.5224 10.7289C95.9032 10.8823 96.2457 11.1167 96.526 11.4156C97.0922 12.0886 97.3794 12.9511 97.3293 13.8274V23.6923H101.997V12.9924C102.03 11.8226 101.781 10.662 101.27 9.60789H101.265Z'
        fill='currentColor'
      />
    </svg>
  );

  return (
    <div className='max-w-3xl flex flex-col bg-white text-gray-950 p-4 sm:p-6'>
      <header className='pb-6'>
        <div className='grid text-lg 2xl:text-xl grid-cols-2 gap-2 w-full justify-between items-end'>
          <div>
            <VillarianLogo />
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