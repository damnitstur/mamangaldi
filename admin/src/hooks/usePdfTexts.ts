import { useMemo } from 'react';
import { PdfInvoiceTexts } from '@/types/invoice';
import pdfTexts from '../config/pdf-texts.json';

export const usePdfTexts = (): PdfInvoiceTexts => {
    return useMemo(() => {
        return pdfTexts.invoice as PdfInvoiceTexts;
    }, []);
};
