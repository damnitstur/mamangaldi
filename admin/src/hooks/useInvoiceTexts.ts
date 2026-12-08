import { useMemo } from 'react';
import { InvoiceTexts } from '@/types/invoice';
import titlesData from '../config/titles.json';

export const useInvoiceTexts = (): InvoiceTexts => {
  return useMemo(() => {
    const config = titlesData.pages.invoices.editor;

    // Create mappings for shorter property names
    return {
      ...config,
      // Add shorter aliases for Fields objects
      invoiceDetails: config.invoiceDetailsFields,
      customerInfo: config.customerInfoFields,
      villaInfo: config.villaInfoFields,
      customPricing: config.customPricingFields,
      paymentStatus: config.paymentStatusFields,
      lineItems: config.lineItemsFields,
      invoiceHistory: config.invoiceHistoryFields,
    };
  }, []);
};

