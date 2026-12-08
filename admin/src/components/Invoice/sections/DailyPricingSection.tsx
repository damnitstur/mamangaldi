import React, { FC, useState } from 'react';
import { DailyPricingSectionProps } from '../../../types/invoice';
import { Button } from '../../../components/ui/button';
import { ChevronDown, ChevronUp } from 'lucide-react';

const DailyPricingSection: FC<DailyPricingSectionProps> = ({
  dailyPricing,
  finalTexts,
  formatCurrency,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  if (dailyPricing.length === 0) return null;

  return (
    <section className="pb-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold">{finalTexts.pricing?.daily_pricing_label || 'Daily Pricing'}</h3>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="h-6 w-6 p-0"
        >
          {isCollapsed ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <ChevronUp className="w-4 h-4" />
          )}
        </Button>
      </div>

      {!isCollapsed && (

        <div className="overflow-x-auto -mx-4 sm:mx-0 bg-gray-100 rounded-md">
          <div className="inline-block min-w-full align-middle sm:px-0 px-4">

            <table className="w-full border-collapse text-xs sm:text-xs">

              <thead>
                <tr className="border-b">
                  <th className="px-2 sm:px-3 py-1.5 sm:py-2 text-left text-[10px] sm:text-xs">
                    {finalTexts.pricing.date_column}
                  </th>
                  <th className="px-2 sm:px-3 py-1.5 sm:py-2 text-center text-[10px] sm:text-xs">
                    {finalTexts.pricing.day_type_column}
                  </th>
                  <th className="px-2 sm:px-3 py-1.5 sm:py-2 text-right text-[10px] sm:text-xs">
                    {finalTexts.pricing.price_column}
                  </th>
                </tr>
              </thead>

              <tbody>
                {dailyPricing.map((day, index) => (
                  <tr key={index}>
                    <td className="px-2 sm:px-3 py-1.5 sm:py-2 text-[10px] sm:text-xs">
                      {day.date}
                    </td>
                    <td className="px-2 sm:px-3 py-1.5 sm:py-2 text-center">
                      {day.is_special && day.base_price && Number(day.base_price) > 0 ? (
                        <span className="inline-block px-2 py-0.5 text-xs rounded">
                          {day.special_note || finalTexts.pricing?.special_price_label || 'Special'}
                        </span>
                      ) : (
                        <span
                          className={`px-1.5 sm:px-2 rounded text-[10px] sm:text-xs ${
                            day.dayType === 'weekend' || day.dayType === 'Weekend'
                              ? 'text-red-800'
                              : day.dayType === 'friday' || day.dayType === 'Friday'
                                ? 'text-yellow-800'
                                : 'text-green-800'
                          }`}
                        >
                          {day.dayType || 'Weekday'}
                        </span>
                      )}
                    </td>
                    <td className="px-2 sm:px-3 py-1.5 sm:py-2 text-right text-[10px] sm:text-xs">
                      {formatCurrency(day.price)}
                      {day.is_special && day.base_price && Number(day.base_price) > 0 && (
                        <div className="text-[9px] sm:text-xs text-gray-500 mt-0.5 sm:mt-1">
                          <small className="text-red-600 line-through">
                            {formatCurrency(day.base_price)}
                          </small>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                <tr className="font-semibold bg-red-500 text-white text-[10px] sm:text-xs">
                  <td
                    colSpan={2}
                    className="px-2 sm:px-3 py-1.5 sm:py-2 text-right"
                  >
                    {finalTexts.pricing.villa_subtotal_label}
                  </td>
                  <td className="px-2 sm:px-3 py-1.5 sm:py-2 text-right">
                    {formatCurrency(
                      dailyPricing.reduce(
                        (sum, day) => sum + parseFloat(day.price?.toString() || '0'),
                        0
                      )
                    )}
                  </td>
                </tr>
              </tbody>

            </table>

          </div>
        </div>
        
      )}
    </section>
  );
};

export default DailyPricingSection;