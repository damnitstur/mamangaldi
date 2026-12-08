import React, { useState, useMemo } from 'react';
import { Step3Props } from '@/types/booking';
import { Step3Template } from './templates';

/**
 * Step3Payment - Wrapper for Step3Template
 * Handles payment method selection and DP calculation
 */
const Step3Payment: React.FC<Step3Props> = ({
  formData,
  updateFormData,
  contents,
  bookingConfig,
  onNext,
  onPrevious,
}) => {
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  const dpEnabled = bookingConfig?.dp_enabled ?? true;
  const dpAutoCalculate = bookingConfig?.dp_auto_calculate ?? true;

  const minDp = useMemo(() => {
    const today = new Date();
    if (!formData.checkin_date || !formData.total_price) return { percent: 0.5, amount: 0 };
    const checkinDate = new Date(formData.checkin_date);
    const daysUntilCheckin = Math.ceil(
      (checkinDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );
    const percent = daysUntilCheckin < 7 ? 0.8 : 0.5;
    const amount = Math.round(formData.total_price * percent);
    return { percent, amount };
  }, [formData.checkin_date, formData.total_price]);

  const handleChange = (field: string, value: any) => {
    if (field === 'payment_type' && dpAutoCalculate && value === 'dp') {
      updateFormData({
        payment_type: value,
        dp_amount: minDp.amount,
      });
    } else {
      updateFormData({ [field]: value });
    }
  };

  const handleValidateNext = () => {
    setErrors({});
    const newErrors: Record<string, string[]> = {};

    if (!formData.payment_type) {
      newErrors.payment_type = ['Pilih metode pembayaran'];
    }

    if (formData.payment_type === 'dp') {
      const dpAmount = parseInt(String(formData.dp_amount)) || 0;
      if (dpAutoCalculate) {
        if (dpAmount < minDp.amount) {
          newErrors.dp_amount = [
            `DP minimal Rp ${minDp.amount.toLocaleString('id-ID')}`,
          ];
        }
      } else {
        if (dpAmount <= 0) {
          newErrors.dp_amount = ['Nominal DP harus lebih dari 0'];
        }
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onNext();
  };

  return (
    <Step3Template
      mode="customer"
      contents={contents}
      data={formData as any}
      onChange={handleChange}
      errors={errors as any}
      onNext={handleValidateNext}
      onPrevious={onPrevious}
      dpEnabled={dpEnabled}
      dpAutoCalculate={dpAutoCalculate}
      minDp={minDp}
    />
  );
};

export default Step3Payment;
