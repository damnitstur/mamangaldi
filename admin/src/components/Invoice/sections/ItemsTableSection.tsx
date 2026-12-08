import React, { FC, CSSProperties } from 'react';
import { ItemsTableSectionProps } from '../../../types/invoice';

const ItemsTableSection: FC<ItemsTableSectionProps> = ({
  data,
  finalTexts,
  formatDate,
  formatCurrency,
}) => {
  const isLargeScreen = typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches;

  const tableStyles: Record<string, CSSProperties> = {
    table: {
      width: '100%',
      borderCollapse: 'collapse',
      fontSize: isLargeScreen ? '12px' : '10px',
    } as CSSProperties,
    th: {
      padding: '6px 12px',
      fontSize: isLargeScreen ? '12px' : '10px',
      borderBottom: '1px solid',
      textAlign: 'left',
    } as CSSProperties,
    td: {
      padding: '6px 12px',
      fontSize: isLargeScreen ? '12px' : '10px',
      textAlign: 'left',
    } as CSSProperties,
  };

  return (
    <table style={tableStyles.table}>
      <thead>
        <tr>
          <th style={{ ...tableStyles.th, textAlign: 'left' }}>
            {finalTexts.items.description_column}
          </th>
          <th
            style={{
              ...tableStyles.th,
              textAlign: 'center',
              display: isLargeScreen ? 'table-cell' : 'none',
            }}
          >
            {finalTexts.items.checkin_column}
          </th>
          <th
            style={{
              ...tableStyles.th,
              textAlign: 'center',
              display: isLargeScreen ? 'table-cell' : 'none',
            }}
          >
            {finalTexts.items.checkout_column}
          </th>
          <th style={{ ...tableStyles.th, textAlign: 'center' }}>
            {finalTexts.items.qty_column}
          </th>
          <th style={{ ...tableStyles.th, textAlign: 'right' }}>
            {finalTexts.items.unit_price_column}
          </th>
          <th style={{ ...tableStyles.th, textAlign: 'right' }}>
            {finalTexts.items.total_column}
          </th>
        </tr>
      </thead>
      <tbody>
        {data.items.map((item, index) => (
          <tr key={index}>
            <td style={{ ...tableStyles.td, textAlign: 'left' }}>{item.name}</td>
            <td
              style={{
                ...tableStyles.td,
                textAlign: 'center',
                display: isLargeScreen ? 'table-cell' : 'none',
              }}
            >
              {formatDate(item.checkinDate)}
            </td>
            <td
              style={{
                ...tableStyles.td,
                textAlign: 'center',
                display: isLargeScreen ? 'table-cell' : 'none',
              }}
            >
              {formatDate(item.checkoutDate)}
            </td>
            <td style={{ ...tableStyles.td, textAlign: 'center' }}>{item.qty}</td>
            <td style={{ ...tableStyles.td, textAlign: 'right' }}>
              {formatCurrency(item.unitPrice)}
            </td>
            <td style={{ ...tableStyles.td, textAlign: 'right', fontWeight: '600' }}>
              {formatCurrency(item.subtotal)}
            </td>
          </tr>
        ))}
        <tr>
          <td style={isLargeScreen ? tableStyles.td : { display: 'none' }} />
          <td style={isLargeScreen ? tableStyles.td : { display: 'none' }} />
          <td
            colSpan={3}
            style={{
              ...tableStyles.td,
              textAlign: 'right',
              fontWeight: '600',
            }}
          >
            {finalTexts.items.subtotal_label}
          </td>
          <td style={{ ...tableStyles.td, textAlign: 'right', fontWeight: '600' }}>
            {formatCurrency(data.subtotal)}
          </td>
        </tr>
        {data.lineItemsTotal > 0 && (
          <tr>
            <td style={isLargeScreen ? tableStyles.td : { display: 'none' }} />
            <td style={isLargeScreen ? tableStyles.td : { display: 'none' }} />
            <td
              colSpan={3}
              style={{
                ...tableStyles.td,
                textAlign: 'right',
                fontWeight: '600',
              }}
            >
              {finalTexts.items.additional_items_label}
            </td>
            <td style={{ ...tableStyles.td, textAlign: 'right', fontWeight: '600' }}>
              {formatCurrency(data.lineItemsTotal)}
            </td>
          </tr>
        )}
        {data.discount > 0 && (
          <tr>
            <td style={isLargeScreen ? tableStyles.td : { display: 'none' }} />
            <td style={isLargeScreen ? tableStyles.td : { display: 'none' }} />
            <td
              colSpan={3}
              style={{
                ...tableStyles.td,
                textAlign: 'right',
                color: '#dc2626',
                fontWeight: '600',
              }}
            >
              {finalTexts.items.discount_label}
            </td>
            <td
              style={{
                ...tableStyles.td,
                textAlign: 'right',
                color: '#dc2626',
                fontWeight: '600',
              }}
            >
              -{formatCurrency(data.discount)}
            </td>
          </tr>
        )}
        <tr>
          <td style={isLargeScreen ? tableStyles.td : { display: 'none' }} />
          <td style={isLargeScreen ? tableStyles.td : { display: 'none' }} />
          <td
            colSpan={3}
            style={{
              ...tableStyles.td,
              textAlign: 'right',
              fontWeight: '700',
            }}
          >
            {finalTexts.items.total_label}
          </td>
          <td style={{ ...tableStyles.td, textAlign: 'right', fontWeight: '700' }}>
            {formatCurrency(data.total)}
          </td>
        </tr>
      </tbody>
    </table>
  );
};

export default ItemsTableSection;