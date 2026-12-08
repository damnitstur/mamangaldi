import React, { FC } from 'react';
import { PaymentSummarySectionProps } from '../../../types/invoice';

const PaymentSummarySection: FC<PaymentSummarySectionProps> = ({
  data,
  finalTexts,
  formatCurrency,
  formatDate,
}) => {
  return (
    <section className="p-3 sm:p-4">
      <div className="grid grid-cols-1 gap-3 sm:gap-4 text-[10px] sm:text-xs">
        <div className="space-y-2">
          <div className="flex justify-between">
            <span>{finalTexts.payment.villa_booking_label}</span>
            <span>{formatCurrency(data.paymentSummary.villaTotal)}</span>
          </div>
          {data.paymentSummary.additionalServices > 0 && (
            <div className="flex justify-between">
              <span>{finalTexts.payment.additional_services_label}</span>
              <span>{formatCurrency(data.paymentSummary.additionalServices)}</span>
            </div>
          )}
          {data.paymentSummary.lateFee > 0 && (
            <div className="flex justify-between">
              <span>{finalTexts.payment.late_fee_label}</span>
              <span className="text-red-600">
                {formatCurrency(data.paymentSummary.lateFee)}
              </span>
            </div>
          )}
          <div className="flex justify-between border-y border-black py-2">
            <span className="font-medium">{finalTexts.payment.total_invoice}</span>
            <strong className="font-semibold">
              {formatCurrency(data.paymentSummary.totalInvoice)}
            </strong>
          </div>
        </div>

        <div className="border-t pt-2" />

        <div className="space-y-2">

          <div className="flex justify-between">
            <span>{finalTexts.payment.down_payment}</span>
            <div className="text-right">
              <span>{formatCurrency(data.paymentSummary.dpAmount)}</span>
              {data.paymentSummary.dpDate && (
                <div className="text-xs text-gray-500">
                  <small>{formatDate(data.paymentSummary.dpDate)}</small>
                </div>
              )}
            </div>
          </div>

          {Array.isArray(data.paymentSummary.payments) &&
            data.paymentSummary.payments.length > 0 && (
              <div className="space-y-2">
                {data.paymentSummary.payments
                  .filter(p => !p.note || !p.note.toLowerCase().includes('down payment'))
                  .map((p, i) => (
                    <div key={i} className="flex justify-between items-start">
                      <span>{p.note || `Payment ${i + 1}`}</span>
                      <div className="text-right">
                        <div className="font-medium">{formatCurrency(p.amount)}</div>
                        {p.date && (
                          <div className="text-xs text-gray-500">
                            <small>{formatDate(p.date)}</small>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            )}

          <div className="flex justify-between">
            <span className="font-medium">{finalTexts.payment.total_paid_label}</span>
            <div className="text-right">
              <strong className="font-medium text-green-600">
                {formatCurrency(data.paymentSummary.totalPaid)}
              </strong>
              {data.paymentSummary.totalPaidDate && (
                <div className="text-xs text-gray-500">
                  <small>{formatDate(data.paymentSummary.totalPaidDate)}</small>
                </div>
              )}
            </div>
          </div>

        </div>

      </div>
      <div className="mt-3 text-sm pt-3 border-t flex justify-between">
        <h3 className="text-gray-800 font-semibold">
          {finalTexts.payment.remaining_due_label}
        </h3>
        <span className="font-bold text-red-600">
          {formatCurrency(data.paymentSummary.remainingDue)}
        </span>
      </div>
      {data.paymentSummary.remainingDue <= 0 && (
        <div className="text-center text-sm text-green-600 font-semibold p-2 rounded mt-2">
          {finalTexts.payment.fully_paid_message}
        </div>
      )}
    </section>
  );
};

export default PaymentSummarySection;