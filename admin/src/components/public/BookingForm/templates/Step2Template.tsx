import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, ChevronLeft, LogOut, Lock } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import InternationalPhoneInput from '../InternationalPhoneInput';
import type { Step2TemplateProps } from './types';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

interface CustomerProfile {
  id: number;
  name: string;
  email: string;
  phone: string;
  whatsapp_number: string;
  avatar_url?: string;
  oauth_provider?: string;
}

/**
 * Mask email: tur@gmail.com → tur*****@gmail.com
 */
const maskEmail = (email: string): string => {
  if (!email || !email.includes('@')) return email;
  const [localPart, domain] = email.split('@');
  if (localPart.length <= 2) return `${localPart}*****@${domain}`;
  const visibleChars = 3;
  const masked = localPart.substring(0, visibleChars) + '*'.repeat(Math.max(2, localPart.length - visibleChars));
  return `${masked}@${domain}`;
};

/**
 * Mask phone: 0851155157012 → 0851******7012
 */
const maskPhone = (phone: string): string => {
  if (!phone) return phone;
  // Remove non-digits for calculation, but preserve original format
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length < 6) return phone;

  const first = cleaned.substring(0, 4);
  const last = cleaned.substring(cleaned.length - 2);
  const middle = '*'.repeat(Math.max(3, cleaned.length - 6));
  return `${first}${middle}${last}`;
};

/**
 * Step 2 Template - Guest Information
 * All text comes from `contents` prop (sourced from bookingContent.json)
 * 
 * Supports two modes:
 * 1. Logged In (via Google) - auto-fill all data from customer profile
 * 2. Guest Mode - manual input or auto-fill from previous booking
 */

const Step2Template: React.FC<Step2TemplateProps> = ({
  mode = 'customer',
  contents = {},
  data = {},
  onChange,
  onPhoneChange,
  errors = {},
  onNext,
  onPrevious,
  showNavigation = true,
  customHeader,
}) => {
  const [isLoadingPhone, setIsLoadingPhone] = useState(false);
  const [loggedInCustomer, setLoggedInCustomer] = useState<CustomerProfile | null>(null);
  const [hasBookingHistory, setHasBookingHistory] = useState(false);

  const t = (key: string, fallback = ''): string => {
    if (!contents) return fallback;
    const keys = key.split('.');
    let value: any = contents;
    for (const k of keys) {
      value = value?.[k];
      if (value === undefined || value === null) return fallback;
    }
    // Ensure we always return string, not objects/arrays
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return String(value);
    return fallback;
  };

  const isPreview = mode === 'preview';

  const handleChange = (field: string, value: string) => {
    if (onChange) onChange(field, value);
  };

  const handlePhoneInputChange = (phoneData: any) => {
    if (onPhoneChange) onPhoneChange('customer_whatsapp', phoneData.number, phoneData);
  };

  // Check for logged-in customer on mount and listen for storage changes
  useEffect(() => {
    const checkLoginStatus = () => {
      try {
        const storedCustomer = localStorage.getItem('loggedInCustomer');
        if (storedCustomer) {
          const customer = JSON.parse(storedCustomer);
          setLoggedInCustomer(customer);
        }
      } catch (err) {
        console.debug('Error checking login status:', err);
      }
    };

    if (mode === 'customer') {
      checkLoginStatus();

      // ✅ Listen for custom login event (same-tab Google login)
      const handleUserLogin = (event: any) => {
        const customer = event.detail?.customer;
        if (customer) {
          setLoggedInCustomer(customer);
        }
      };

      // Listen for storage changes (e.g., when user logs in from another tab)
      const handleStorageChange = () => {
        checkLoginStatus();
      };

      window.addEventListener('userLogin', handleUserLogin);
      window.addEventListener('storage', handleStorageChange);
      return () => {
        window.removeEventListener('userLogin', handleUserLogin);
        window.removeEventListener('storage', handleStorageChange);
      };
    }
  }, [mode]);

  // Auto-populate form when logged-in customer changes
  useEffect(() => {
    if (loggedInCustomer && mode === 'customer') {
      // ✅ NEW: Use backend flags for more reliable detection
      const isCompleteProfile = (loggedInCustomer as any).profile_complete === true;
      const customerExistsInDB = (loggedInCustomer as any).customer_exists === true;

      // Show display card only if: customer exists in DB AND profile is complete
      setHasBookingHistory(isCompleteProfile && customerExistsInDB);

      // Auto-populate form fields (even if not logged in yet)
      if (onChange) {
        onChange('guest_name', loggedInCustomer.name);
        onChange('customer_email', loggedInCustomer.email);
      }
      if (onPhoneChange && (loggedInCustomer.whatsapp_number || loggedInCustomer.phone)) {
        const phone = loggedInCustomer.whatsapp_number || loggedInCustomer.phone;
        onPhoneChange('customer_whatsapp', phone, {
          number: phone,
          isValid: true,
        });
      }
    }
  }, [loggedInCustomer, mode, onChange, onPhoneChange]);

  // Auto-fill phone number from previous booking if email exists (but only for non-logged-in users)
  useEffect(() => {
    if (loggedInCustomer) return; // Skip auto-fill if logged in

    const email = data.customer_email?.trim();

    // Only fetch if email has a value, is valid email format, and phone field is empty
    if (email && email.includes('@') && !data.customer_whatsapp && mode === 'customer') {
      setIsLoadingPhone(true);

      fetch('/api/customer/booking/customer-lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
        .then(res => res.json())
        .then(response => {
          if (response.success && response.data?.phone) {
            // ✅ Check if customer has booking history
            if (response.data.has_booking_history) {
              setHasBookingHistory(true);
            }

            // Auto-fill the phone number
            handlePhoneInputChange({
              number: response.data.phone,
              isValid: true,
            });
          }
        })
        .catch(err => {
          console.debug('No previous booking found for this email');
        })
        .finally(() => {
          setIsLoadingPhone(false);
        });
    }
  }, [data.customer_email, mode, loggedInCustomer]);

  const handleLogout = () => {
    // Clear all auth-related keys from localStorage
    localStorage.removeItem('loggedInCustomer');
    localStorage.removeItem('google_auth_user');
    localStorage.removeItem('customer_auth_token');

    // Dispatch custom event for other components listening
    window.dispatchEvent(new CustomEvent('userLogout', { detail: { timestamp: Date.now() } }));

    // Reset state
    setLoggedInCustomer(null);
    setHasBookingHistory(false);

    // Clear form fields
    if (onChange) {
      onChange('guest_name', '');
      onChange('customer_email', '');
    }
    if (onPhoneChange) {
      onPhoneChange('customer_whatsapp', '', { number: '', isValid: false });
    }
  };

  return (
    <div className='space-y-6'>
      {/* Back Button for Customer Mode */}
      {showNavigation && mode === 'customer' && (
        <div className='flex items-center justify-between'>
          <Button variant='ghost' size='sm' onClick={onPrevious} className='gap-2'>
                                    <ChevronLeft />
          </Button>
        </div>
      )}

      {/* Custom Header (e.g. Google Login Button) */}
      {customHeader && <div className='mb-4'>{customHeader}</div>}

      {/* Logged In Status Banner */}
      {loggedInCustomer && (
        <Card>
          <CardHeader>
            <CardTitle>Logged in as</CardTitle>
            <CardDescription>
              {loggedInCustomer.email}
            </CardDescription>
            <CardAction>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={handleLogout}
              >
                <LogOut className='h-4 w-4' />
                Logout
              </Button>
            </CardAction>
          </CardHeader>
        </Card>
      )}

      {/* SECTION 1: Display Only Card (Logged in + has booking history) */}
      {loggedInCustomer && hasBookingHistory && (
        <Card >
          <CardContent>
            {/* Nama - Display Only */}
            <div className='grid w-full items-center gap-2'>
              <Label className='text-muted-foreground text-xs'>
                {t('step2.guest_name_label', 'Nama Tamu')}
              </Label>
              <p className='text-sm font-medium'>{loggedInCustomer.name}</p>
            </div>

            {/* WhatsApp - Display Only (Masked) */}
            <div className='grid w-full items-center gap-2 mt-4'>
              <Label className='text-muted-foreground text-xs'>
                {t('step2.whatsapp_label', 'Nomor WhatsApp')}
              </Label>
              <p className='text-sm font-medium'>{maskPhone(loggedInCustomer.whatsapp_number || loggedInCustomer.phone)}</p>
            </div>

            {/* Email - Display Only (Masked) */}
            <div className='grid w-full items-center gap-2 mt-4'>
              <Label className='text-muted-foreground text-xs'>
                {t('step2.email_label', 'Email')}
              </Label>
              <p className='text-sm font-medium'>{maskEmail(loggedInCustomer.email)}</p>
            </div>
          </CardContent>
          <CardFooter>
            {/* Continue Button for Customer Mode */}
            {showNavigation && mode === 'customer' && (
              <Button type='button' onClick={onNext} className='w-full' size='lg'>
                {t('buttons.continue', 'Lanjutkan')}
              </Button>

            )}
          </CardFooter>
        </Card>
      )}

      {/* SECTION 2: Form Input (Only show if: not logged in OR no booking history) */}
      {(!loggedInCustomer || !hasBookingHistory) && (
        <div className='space-y-6'>
          {/* Guest Name */}
          <div className='grid w-full items-center gap-3'>
            <Label htmlFor='guest_name'>
              {t('step2.guest_name_label', 'Nama Tamu')}
            </Label>
            <Input
              id='guest_name'
              type='text'
              value={data.guest_name || ''}
              onChange={e => handleChange('guest_name', e.target.value)}
              placeholder={t('step2.guest_name_placeholder', 'Nama lengkap')}
              className={errors.guest_name ? 'border-destructive' : ''}
            />
            {errors.guest_name && (
              <Alert variant='destructive' className='mt-2'>
                <AlertDescription>
                  {Array.isArray(errors.guest_name) ? errors.guest_name[0] : errors.guest_name}
                </AlertDescription>
              </Alert>
            )}
          </div>

          {/* WhatsApp Number */}
          <div className='grid w-full items-center gap-3'>
            <div className='flex items-center justify-between'>
              <Label htmlFor='customer_whatsapp'>
                {t('step2.whatsapp_label', 'Nomor WhatsApp')}
              </Label>
              {isLoadingPhone && (
                <span className='text-xs text-muted-foreground'>
                  {t('step2.loading_phone', 'Mengambil nomor sebelumnya...')}
                </span>
              )}
            </div>
            <InternationalPhoneInput
              value={data.customer_whatsapp || ''}
              onChange={handlePhoneInputChange}
              placeholder={t('step2.whatsapp_placeholder', '85123****')}
              error={Array.isArray(errors.customer_whatsapp) ? errors.customer_whatsapp[0] : errors.customer_whatsapp}
            />
          </div>

          {/* Email */}
          <div className='grid w-full items-center gap-3'>
            <Label htmlFor='customer_email'>
              {t('step2.email_label', 'Email')}
            </Label>
            <Input
              id='customer_email'
              type='email'
              value={data.customer_email || ''}
              onChange={e => handleChange('customer_email', e.target.value)}
              placeholder={t('step2.email_placeholder', 'email@domain.com')}
              className={errors.customer_email ? 'border-destructive' : ''}
            />
            {errors.customer_email && (
              <Alert variant='destructive' className='mt-2'>
                <AlertDescription>
                  {Array.isArray(errors.customer_email) ? errors.customer_email[0] : errors.customer_email}
                </AlertDescription>
              </Alert>
            )}
          </div>

          {/* Submit Button for Customer Mode */}
          {showNavigation && mode === 'customer' && (
            <Button type='button' onClick={onNext} className='w-full py-6' size='lg'>
              {t('buttons.continue', 'Lanjutkan')}
            </Button>
          )}
        </div>
      )}

    </div>
  );
};

export default Step2Template;
