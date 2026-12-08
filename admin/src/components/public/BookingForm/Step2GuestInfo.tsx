import React, { useState } from 'react';
import axios from 'axios';
import { Step2Props } from '@/types/booking';
import { Step2Template } from './templates';
import { GoogleLogin } from '@react-oauth/google';

/**
 * Step2GuestInfo - Wrapper for Step2Template
 * Handles validation and business logic for guest information
 */
const Step2GuestInfo: React.FC<Step2Props> = ({
  formData,
  updateFormData,
  contents,
  onNext,
  onPrevious,
}) => {
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [googleUser, setGoogleUser] = useState<any>(() => {
    try {
      const stored = localStorage.getItem('google_auth_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  // Populate data if Google User is loaded from cache but formData is empty
  React.useEffect(() => {
    if (googleUser) {
      const updates: Partial<typeof formData> = {};
      let hasUpdates = false;

      if (!formData.guest_name && googleUser.name) {
        updates.guest_name = googleUser.name;
        hasUpdates = true;
      }
      if (!formData.customer_email && googleUser.email) {
        updates.customer_email = googleUser.email;
        hasUpdates = true;
      }
      if (hasUpdates) {
        updateFormData(updates);
      }
    }
    // Only run on component mount to avoid endless loops 
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Listen for logout events from Step2Template (when localStorage is cleared)
  React.useEffect(() => {
    // Listen for storage changes from other tabs/windows
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'loggedInCustomer' && e.newValue === null) {
        setGoogleUser(null);
        // ✅ CLEAR FORM DATA on logout
        updateFormData({
          guest_name: '',
          customer_email: '',
          customer_whatsapp: '',
        });
      }
    };

    // Listen for custom logout event from same component
    const handleUserLogout = () => {
      setGoogleUser(null);
      // ✅ CLEAR FORM DATA on logout
      updateFormData({
        guest_name: '',
        customer_email: '',
        customer_whatsapp: '',
      });
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('userLogout', handleUserLogout as EventListener);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('userLogout', handleUserLogout as EventListener);
    };
  }, [updateFormData]);

  const decodeJwt = (token: string) => {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map(function (c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
          })
          .join('')
      );
      return JSON.parse(jsonPayload);
    } catch (e) {
      return null;
    }
  };

  const handleGoogleSuccess = async (credentialResponse: any) => {
    setIsGoogleLoading(true);
    try {
      const token = credentialResponse.credential;
      const payload = decodeJwt(token);

      if (!payload) throw new Error('Failed to decode ID token');

      const response = await axios.post('/api/customer/auth/google', {
        id_token: token,
        name: payload.name,
        email: payload.email,
      }, {
        withCredentials: true, // ✅ Send cookies with request
      });

      if (response.data.success) {
        const resultData = response.data.data;
        const user = resultData.user;
        const customerExists = resultData.customer_exists;
        const profileComplete = resultData.profile_complete;

        // ✅ Auto-fill form data from Google profile
        updateFormData({
          guest_name: user.name || '',
          customer_email: user.email || '',
          customer_whatsapp: user.phone || user.whatsapp_number || '',
        });

        // ✅ Store non-sensitive data in localStorage
        const gUser = {
          name: user.name,
          email: user.email,
          avatar: user.avatar_url || '',
        };
        localStorage.setItem('google_auth_user', JSON.stringify(gUser));

        // ✅ Store logged-in customer with phone/whatsapp for detection
        const loggedInCustomer = {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone || '',
          whatsapp_number: user.whatsapp_number || '',
          avatar_url: user.avatar_url || '',
          oauth_provider: user.oauth_provider || 'google',
          // ✅ Add flags for Step2Template conditional rendering
          customer_exists: customerExists,
          profile_complete: profileComplete,
        };
        localStorage.setItem('loggedInCustomer', JSON.stringify(loggedInCustomer));

        // ✅ Dispatch custom event so Step2Template can detect login immediately (same-tab)
        window.dispatchEvent(new CustomEvent('userLogin', {
          detail: {
            customer: loggedInCustomer,
            timestamp: Date.now()
          }
        }));

        setGoogleUser(gUser);

        // Clear validation errors for auto-filled fields
        setErrors((prev) => {
          const newErrors = { ...prev };
          delete newErrors.guest_name;
          delete newErrors.customer_email;
          return newErrors;
        });
      }
    } catch (error) {
      console.error('Google login error:', error);
      alert('Gagal mengambil data dari Google.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleChange = (field: string, value: any) => {
    updateFormData({ [field]: value });
  };

  const handlePhoneChange = (field: string, value: string, phoneData: any) => {
    updateFormData({
      customer_whatsapp: value,
      phone_valid: phoneData?.isValid ?? value.length >= 7,
      country_code: phoneData?.countryCode || '+62',
    });
  };

  const handleValidateNext = () => {
    setErrors({});
    const newErrors: Record<string, string[]> = {};

    if (!formData.guest_name?.trim()) {
      newErrors.guest_name = ['Nama tamu harus diisi'];
    }

    const phoneValue = formData.customer_whatsapp;
    const phoneValid = formData.phone_valid;

    if (
      !phoneValue ||
      phoneValue.trim() === '' ||
      phoneValue === 'undefined' ||
      phoneValue === 'null'
    ) {
      newErrors.customer_whatsapp = ['Nomor WhatsApp harus diisi'];
    } else {
      const trimmedPhone = phoneValue.trim();

      if (phoneValid === false) {
        newErrors.customer_whatsapp = ['Format nomor WhatsApp tidak valid'];
      } else if (phoneValid === null || phoneValid === undefined) {
        if (trimmedPhone.length < 7 || !/^\+?[\d\s\-\(\)]+$/.test(trimmedPhone)) {
          newErrors.customer_whatsapp = ['Format nomor WhatsApp tidak valid'];
        }
      }
    }

    if (!formData.customer_email?.trim()) {
      newErrors.customer_email = ['Email harus diisi'];
    } else if (!/\S+@\S+\.\S+/.test(formData.customer_email)) {
      newErrors.customer_email = ['Format email tidak valid'];
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onNext();
  };

  let customHeader = null;

  if (googleUser) {
    const missingPhoneWarning = !formData.customer_whatsapp && (
      <div className="text-xs text-amber-600 bg-amber-50 p-2.5 rounded-md mt-2 mb-4 flex items-start gap-2 border border-amber-100">
        <svg className="w-4 h-4 shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
        </svg>
        <span>Akun Google tertaut. <b>Silakan isi Nomor WhatsApp Anda</b> untuk melanjutkan.</span>
      </div>
    );

    customHeader = (
      <>
        <div className='flex items-center gap-3 p-3 bg-muted/30 rounded-lg border border-border mt-2 mb-2'>
          {googleUser.avatar ? (
            <img src={googleUser.avatar} alt="Profile" className="w-10 h-10 rounded-full bg-border" />
          ) : (
            <div className="w-10 h-10 flex-shrink-0 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
              {googleUser.name.charAt(0)}
            </div>
          )}
          <div className="flex-1 overflow-hidden">
            <p className="text-sm font-medium text-foreground truncate">{googleUser.name}</p>
            <p className="text-xs text-muted-foreground truncate">{googleUser.email}</p>
          </div>
          <div className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">
            Terhubung
          </div>
        </div>
        {missingPhoneWarning}
      </>
    );
  } else {
    customHeader = (
      <div className='flex flex-col items-center justify-center p-4 bg-muted/30 rounded-lg border border-border mt-2 mb-4'>
        <p className='text-sm text-center text-muted-foreground mb-3 font-medium'>
          Membersip Kuy Village?
        </p>
        {isGoogleLoading ? (
          <div className='text-sm text-muted-foreground animate-pulse'>Memproses...</div>
        ) : (
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => alert('Gagal menghubungkan ke akun Google')}
            shape='pill'
            width='250'
          />
        )}
        <div className='flex items-center w-full mt-4 mb-2'>
          <div className='flex-1 border-t border-border'></div>
          <span className='px-3 text-xs text-muted-foreground font-medium uppercase'>Atau</span>
          <div className='flex-1 border-t border-border'></div>
        </div>
      </div>
    );
  }

  return (
    <Step2Template
      mode="customer"
      contents={contents}
      data={{
        guest_name: formData.guest_name,
        customer_whatsapp: formData.customer_whatsapp,
        customer_email: formData.customer_email,
        country_code: formData.country_code,
        phone_valid: formData.phone_valid,
      }}
      onChange={handleChange}
      onPhoneChange={handlePhoneChange}
      errors={errors}
      onNext={handleValidateNext}
      onPrevious={onPrevious}
      customHeader={customHeader}
    />
  );
};

export default Step2GuestInfo;
