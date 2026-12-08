import React, { FC } from 'react';
import { TermsAndPaymentInfoSectionProps } from '../../../types/invoice';

const TermsAndPaymentInfoSection: FC<TermsAndPaymentInfoSectionProps> = ({
  finalTexts,
  data,
}) => {
  return (
    <>
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        <div className="p-2 sm:p-3 col-span-1 bg-red-50 border-l-4 border-red-400 text-[10px] sm:text-sm">
          <p className="text-red-700 text-[10px] sm:text-sm">
            <strong>{finalTexts.footer.no_refund_title}</strong> -{' '}
            {finalTexts.footer.no_refund_description}
          </p>
        </div>
      </section>
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        <div className="mb-4 p-2 sm:p-3 bg-blue-50 rounded text-[10px] sm:text-sm">
          <h3 className="font-semibold mb-2 text-blue-800 text-xs sm:text-sm">
            {finalTexts.footer.payment_info_title}
          </h3>
          <div className="grid grid-cols-1 gap-2 sm:gap-3">
            <div>
              <h4 className="font-semibold mb-1 text-[10px] sm:text-sm">
                {finalTexts.footer.bank_transfer_title}
              </h4>
              <p className="text-[10px] sm:text-sm">
                {finalTexts.footer.bank_details}
              </p>
              <p className="text-[10px] sm:text-sm">
                {finalTexts.footer.bank_account_name}
              </p>
            </div>
          </div>
        </div>
        {data.paymentSummary.remainingDue <= 0 && (
          <div className="flex w-full text-[10px] sm:text-xs flex-col items-center justify-start">
            <span>Hormat kami,</span>
            <div className="h-12 sm:h-16">
              <div />
            </div>
            <span>{finalTexts.footer.management_title}</span>
          </div>
        )}
      </section>
    </>
  );
};

export default TermsAndPaymentInfoSection;