import React, { FC } from 'react';
import CustomerInfoSection from './CustomerInfoSection';
import DailyPricingSection from './DailyPricingSection';
import ItemsTableSection from './ItemsTableSection';
import PaymentSummarySection from './PaymentSummarySection';
import { InvoiceMainSectionsProps } from '../../../types/invoice';

const InvoiceMainSections: FC<InvoiceMainSectionsProps> = ({
  finalTexts,
  data,
  dailyPricing,
  formatDate,
  formatCurrency,
}) => {
  return (
    <main className="flex flex-col gap-4">
      <CustomerInfoSection
        finalTexts={finalTexts}
        data={data}
        formatDate={formatDate}
      />

      <DailyPricingSection
        dailyPricing={dailyPricing}
        finalTexts={finalTexts}
        formatCurrency={formatCurrency}
      />

      <ItemsTableSection
        data={data}
        finalTexts={finalTexts}
        formatDate={formatDate}
        formatCurrency={formatCurrency}
      />

      <PaymentSummarySection
        data={data}
        finalTexts={finalTexts}
        formatCurrency={formatCurrency}
        formatDate={formatDate}
      />
    </main>
  );
};

export default InvoiceMainSections;