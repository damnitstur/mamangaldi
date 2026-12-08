import React, { FC } from 'react';
import { CustomerInfoSectionProps } from '../../../types/invoice';

const CustomerInfoSection: FC<CustomerInfoSectionProps> = ({
  finalTexts,
  data,
  formatDate,
}) => {
  return (
    <div className='flex  justify-between w-full pb-4'>
      <div className='text-[10px] sm:text-xs'>
        <h2>{finalTexts.customer.section_title}</h2>
        <div>
          <span>{data.customer.name}</span>
        </div>
        <div>
          <span>{data.customer.phone}</span>
        </div>
        <div>
          <span>{data.customer.email}</span>
        </div>
      </div>
      <div className='flex gap-4 text-[10px] sm:text-xs'>
        <div className='flex flex-col gap-2'>
          <span>{finalTexts.header.invoice_number_label}</span>
          <span>{finalTexts.header.invoice_date_label}</span>
          <span>{finalTexts.header.due_date_label}</span>
        </div>
        <div className='flex flex-col gap-2'>
          <span>{data.invoiceNo}</span>
          <span>{formatDate(data.invoiceDate)}</span>
          <strong>{formatDate(data.dueDate)}</strong>
        </div>
      </div>
    </div>
  );
};

export default CustomerInfoSection;
