import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Step1Props } from '@/types/booking';
import { Step1Template } from './templates';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
/**
 * Step1VillaSelection - Wrapper for Step1Template
 * Handles availability checking and business logic
 */
const Step1VillaSelection: React.FC<Step1Props> = ({
  formData,
  updateFormData,
  contents,
  onNext,
}) => {
  const [loading, setLoading] = useState(false);
  const [availabilityMessage, setAvailabilityMessage] = useState<{
    success?: string;
    error?: string;
  } | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  // Auto-set date_available for fixed pricing on component mount
  useEffect(() => {
    if (formData.has_fixed_pricing && formData.fixed_pricing_dates) {
      // Mark as available since dates are already locked in fixed pricing
      updateFormData({
        date_available: true,
      });

      setAvailabilityMessage({
        success: 'Harga tetap sudah diterapkan - tanggal & kapasitas terkunci',
      });
    }
  }, [formData.has_fixed_pricing]);

  const handleChange = (field: string, value: any) => {
    // Prevent changes if fixed pricing is applied
    if (formData.has_fixed_pricing) {
      console.log('Fixed pricing applied - field changes disabled');
      return;
    }
    updateFormData({ [field]: value });
  };

  const checkAvailability = async () => {
    setLoading(true);
    setErrors({});
    setAvailabilityMessage(null);

    try {
      console.log('Checking availability with:', {
        villa_id: formData.villa_id,
        checkin_date: formData.checkin_date,
        checkout_date: formData.checkout_date,
        capacity: formData.capacity,
        admin_id: formData.admin_id,
      });

      const response = await axios.post('/api/customer/booking/check-availability', {
        villa_id: formData.villa_id,
        checkin_date: formData.checkin_date,
        checkout_date: formData.checkout_date,
        capacity: formData.capacity,
        admin_id: formData.admin_id,
      });

      if (response.data.success) {
        updateFormData({
          date_available: true,
          total_nights: response.data.data.total_nights,
          total_price: response.data.data.total_price,
          pricing_breakdown: null,
          calculation_log: null,
        });
        setAvailabilityMessage({
          success: 'Villa tersedia untuk tanggal yang dipilih!',
        });
      } else {
        setAvailabilityMessage({
          error: response.data.message || 'Tanggal tidak tersedia',
        });
      }
    } catch (error: any) {
      console.error('Availability check error:', error.response?.data || error.message);
      if (error.response?.data?.errors) {
        setErrors(error.response.data.errors);
      } else if (error.response?.data?.message) {
        setAvailabilityMessage({
          error: error.response.data.message,
        });
      } else {
        setAvailabilityMessage({
          error: 'Terjadi kesalahan saat mengecek ketersediaan',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const villaCapacity = formData.villa?.kapasitas || formData.villa?.capacity || 20;
  const isFieldsDisabled = formData.has_fixed_pricing;

  return (
    <div className='space-y-6'>
      {/* Villa Info - Pre-selected from URL */}
      {formData.villa && (
        <Card className='gap-0'>
          <CardHeader>
            <CardTitle>{formData.villa.nama_villa}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className='text-sm text-muted-foreground flex items-center gap-2'>
              Kapasitas maksimal: <span className='font-bold'>{villaCapacity} orang</span>
            </p>
          </CardContent>
        </Card>
      )}

      {/* Fixed Pricing Alert */}
      {formData.has_fixed_pricing && formData.fixed_pricing_dates && (
        <div className='rounded-lg p-4 bg-primary/10 border border-primary'>
          <p className='text-sm font-medium text-primary'>
            ✓ Harga Tetap: {formData.checkin_date} s/d {formData.checkout_date}
          </p>
          <p className='text-xs text-primary/80 mt-1'>
            Tanggal dan kapasitas sudah ditentukan dalam harga tetap ini.
          </p>
        </div>
      )}

      {/* Step 1 Template - Date & Capacity Selection */}
      <Step1Template
        mode='customer'
        contents={contents}
        data={{
          checkin_date: formData.checkin_date,
          checkout_date: formData.checkout_date,
          capacity: formData.capacity,
        }}
        onChange={handleChange}
        errors={errors}
        maxCapacity={villaCapacity}
        showNavigation={false}
      />

      {/* Check Availability Button - Only show if no fixed pricing */}
      {!formData.has_fixed_pricing && (
        <Button
          onClick={checkAvailability}
          className='w-full'
          size='lg'
          variant='outline'
          disabled={
            loading || !formData.checkin_date || !formData.checkout_date || !formData.capacity
          }
        >
          {loading
            ? 'Mengecek...'
            : contents.buttons?.['buttons.check_availability'] || 'Cek Ketersediaan'}
        </Button>
      )}

      {/* Availability Notification */}
      {availabilityMessage && (
        <div
          className={`rounded-lg p-3 text-sm ${
            availabilityMessage.error
              ? 'bg-destructive/10 border border-destructive/30 text-destructive'
              : 'bg-green-50 border border-green-200 text-green-800'
          }`}
        >
          {availabilityMessage.error || availabilityMessage.success}
        </div>
      )}

      {/* Continue Button (shown after availability check) */}
      {formData.date_available && (
        <div className='pt-4'>
          <Button type='button' onClick={onNext} className='w-full py-6' size='lg'>
            {contents.buttons?.['buttons.continue'] || 'Lanjutkan ke Informasi Tamu'}
          </Button>
        </div>
      )}
    </div>
  );
};

export default Step1VillaSelection;
