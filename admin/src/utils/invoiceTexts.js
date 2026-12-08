import React, { useEffect, useState } from 'react';

export const fetchInvoiceTexts = async () => {
  try {
    const response = await fetch('/api/invoice-texts', {
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    if (data.success) {
      return data.data;
    } else {
      throw new Error(data.message || 'Failed to fetch invoice texts');
    }
  } catch (error) {
    console.error('Error fetching invoice texts:', error);

    return getDefaultTexts();
  }
};

export const getDefaultTexts = () => ({
  header: {
    invoice_title: 'INVOICE',
    company_name: 'Your Company Name',
    company_address: 'Company Address Line 1\nCompany Address Line 2',
    company_phone: 'Phone: +1 (555) 123-4567',
    company_email: 'Email: info@company.com',
    invoice_number_label: 'Invoice #:',
    date_label: 'Date:',
    due_date_label: 'Due Date:',
  },
  customer: {
    bill_to_label: 'Bill To:',
    customer_name_label: 'Customer Name',
    customer_address_label: 'Address',
    customer_phone_label: 'Phone',
    customer_email_label: 'Email',
  },
  pricing: {
    currency_symbol: '$',
    subtotal_label: 'Subtotal:',
    tax_label: 'Tax ({rate}%):',
    discount_label: 'Discount:',
    total_label: 'Total:',
    amount_due_label: 'Amount Due:',
  },
  items: {
    items_table_title: 'Items & Services',
    description_header: 'Description',
    quantity_header: 'Qty',
    rate_header: 'Rate',
    amount_header: 'Amount',
  },
  payment: {
    payment_terms_label: 'Payment Terms:',
    payment_method_label: 'Payment Method:',
    bank_details_label: 'Bank Details:',
    notes_label: 'Notes:',
  },
  footer: {
    thank_you_message: 'Thank you for your business!',
    footer_note: 'Please remit payment within 30 days.',
    contact_info: 'For questions about this invoice, contact us at info@company.com',
  },
});

export const flattenTexts = groupedTexts => {
  const flattened = {};

  Object.keys(groupedTexts).forEach(section => {
    Object.keys(groupedTexts[section]).forEach(key => {
      flattened[`${section}.${key}`] = groupedTexts[section][key];
    });
  });

  return flattened;
};

export const getText = (texts, path, defaultValue = '') => {
  const keys = path.split('.');
  let result = texts;

  for (const key of keys) {
    if (result && typeof result === 'object' && key in result) {
      result = result[key];
    } else {
      return defaultValue;
    }
  }

  return result || defaultValue;
};

export const useInvoiceTexts = () => {
  const [texts, setTexts] = useState(getDefaultTexts());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadTexts = async () => {
      try {
        setLoading(true);
        const fetchedTexts = await fetchInvoiceTexts();
        setTexts(fetchedTexts);
        setError(null);
      } catch (err) {
        setError(err.message);
        console.error('Failed to load invoice texts:', err);
      } finally {
        setLoading(false);
      }
    };

    loadTexts();
  }, []);

  return {
    texts,
    loading,
    error,
    getText: (path, defaultValue) => getText(texts, path, defaultValue),
  };
};
