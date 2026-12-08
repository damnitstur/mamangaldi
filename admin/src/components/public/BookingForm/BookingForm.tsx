import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import React, {
  lazy,
  startTransition,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import ProgressBar from './ProgressBar';
import Step1VillaSelection from './Step1VillaSelection';
import Step2GuestInfo from './Step2GuestInfo';
import Step3Payment from './Step3Payment';
import Step4Confirmation from './Step4Confirmation';
import { FaApple, FaGooglePlay, FaAirbnb } from 'react-icons/fa';
import bookingContent from '@/data/bookingContent.json';
import { Button } from '@/components/ui/button';
import { CalendarDays, RotateCcw, CircleX, ShieldAlert } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
const SuccessPage = lazy(() => import('./SuccessPage'));

interface VillaData {
  id?: number;
  nama_villa?: string;
  [key: string]: any;
}

interface AdminInfo {
  admin_id?: number | null;
  admin_name?: string | null;
  whatsapp_number?: string | null;
}

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

interface VillaApiResponse {
  villa: VillaData;
  admin_info?: AdminInfo;
  fixed_pricings?: Array<{
    id: number;
    checkin_date: string;
    checkout_date: string;
    fixed_total_price: number;
    capacity?: number;
    daily_pricing?: Array<any>;
    note?: string;
  }>;
}

interface FormContents {
  step1?: Record<string, any>;
  step2?: Record<string, any>;
  step3?: Record<string, any>;
  step4?: Record<string, any>;
  buttons?: Record<string, any>;
  success?: Record<string, any>;
  errors?: Record<string, any>;
  terms?: {
    title?: string;
    content?: string;
  };
  [key: string]: any;
}

interface BookingConfig {
  /** True if any online payment gateway is configured for this booking link. */
  online_payment_available?: boolean;
  transfer_enabled?: boolean;
  dp_enabled?: boolean;
  dp_auto_calculate?: boolean;
  bank_account?: {
    bank_name: string;
    account_name: string;
    account_number: string;
  } | null;
}

interface FormData {
  villa_id: string | number | null;
  villa: VillaData | null;
  checkin_date: string;
  checkout_date: string;
  capacity: number;
  guest_name: string;
  customer_whatsapp: string;
  customer_email: string;
  payment_type: string;
  dp_amount: string | number;
  total_price: number;
  total_nights: number;
  date_available: boolean;
  admin_id: number | null;
  admin_name: string | null;
  admin_whatsapp?: string | null;
  booking_rules_accepted: boolean;
  terms_accepted: boolean;
  country_code: string;
  phone_valid: boolean | null;
  pricing_breakdown: any;
  price_summary: any;
  calculation_log: any;
  accessDenied?: boolean;
  tanggal_dp?: string | null;
  tanggal_pelunasan?: string | null;
  has_fixed_pricing?: boolean;
  fixed_pricing_id?: number | null;
  fixed_pricing_dates?: {
    checkin: string;
    checkout: string;
    capacity?: number;
  } | null;
  source_ref?: string | null;
}

interface BookingData {
  booking_code: string;
  payment_status?: string;
  midtrans_result?: any;
  [key: string]: any;
}

interface BookingFormProps {
  villaId?: string | number | null;
  bookingRef?: string | null;
}

const formatDateWithDay = (dateString: string): string => {
  try {
    const date = new Date(dateString + 'T00:00:00');
    const options: Intl.DateTimeFormatOptions = {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: '2-digit',
    };
    return new Intl.DateTimeFormat('id-ID', options).format(date);
  } catch {
    return dateString;
  }
};

const BookingForm: React.FC<BookingFormProps> = ({ villaId = null, bookingRef = null }) => {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [maxStep] = useState<number>(4);
  const [formContents, setFormContents] = useState<FormContents>(bookingContent);
  const [bookingConfig, setBookingConfig] = useState<BookingConfig>({
    online_payment_available: false,
    transfer_enabled: true,
    dp_enabled: true,
    dp_auto_calculate: true,
    bank_account: null,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const isMountedRef = useRef<boolean>(true);
  const STORAGE_KEY = `booking_form_${villaId || 'default'}`;
  const [progressRestored, setProgressRestored] = useState<boolean>(false);
  const [restoredStep, setRestoredStep] = useState<number>(0);
  const [hasFixedPricing, setHasFixedPricing] = useState<boolean>(false);
  const [fixedPricingData, setFixedPricingData] = useState<any | null>(null);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // ── bfcache guard: reload if page is restored from browser cache ──
  // This prevents the form from being shown after a successful booking
  // when the user presses Back (bfcache restores page without re-fetching).
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        window.location.reload();
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  const [formData, setFormData] = useState<FormData>({
    villa_id: villaId,
    villa: null,
    checkin_date: '',
    checkout_date: '',
    capacity: 0,
    guest_name: '',
    customer_whatsapp: '',
    customer_email: '',
    payment_type: '',
    dp_amount: '',
    total_price: 0,
    total_nights: 0,
    date_available: false,
    admin_id: null,
    admin_name: null,
    booking_rules_accepted: false,
    terms_accepted: false,
    country_code: '+62',
    phone_valid: null,
    pricing_breakdown: null,
    price_summary: null,
    calculation_log: null,
    has_fixed_pricing: false,
    fixed_pricing_id: null,
    fixed_pricing_dates: null,
    source_ref: null,
  });
  const [booking, setBooking] = useState<BookingData | null>(null);
  const [bookingCode, setBookingCode] = useState<string>('');
  const saveProgress = useRef((step: number, data: FormData, currentRef: string) => {
    try {
      const cleanData = {
        villa_id: data.villa_id,
        checkin_date: data.checkin_date,
        checkout_date: data.checkout_date,
        capacity: data.capacity,
        guest_name: data.guest_name,
        customer_whatsapp: data.customer_whatsapp,
        customer_email: data.customer_email,
        payment_type: data.payment_type,
        dp_amount: data.dp_amount,
        total_price: data.total_price,
        total_nights: data.total_nights,
        date_available: data.date_available,
        country_code: data.country_code,
        phone_valid: data.phone_valid,
        booking_rules_accepted: data.booking_rules_accepted,
        terms_accepted: data.terms_accepted,
        admin_id: data.admin_id,
        admin_name: data.admin_name,
        admin_whatsapp: data.admin_whatsapp,
        has_fixed_pricing: data.has_fixed_pricing,
        fixed_pricing_id: data.fixed_pricing_id,
        tanggal_dp: data.tanggal_dp,
        tanggal_pelunasan: data.tanggal_pelunasan,
      };

      const progressData = {
        step,
        formData: cleanData,
        ref: currentRef,
        timestamp: new Date().toISOString(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progressData));
    } catch (error) {
      console.warn('Failed to save form progress:', error);
    }
  });

  const loadProgress = useRef((currentRef: string) => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const progressData = JSON.parse(saved);
        if (progressData.ref !== currentRef) {
          console.log('Link changed, clearing old progress');
          localStorage.removeItem(STORAGE_KEY);
          return null;
        }
        const savedTime = new Date(progressData.timestamp);
        const now = new Date();
        const daysDiff = (now.getTime() - savedTime.getTime()) / (1000 * 60 * 60 * 24);

        if (daysDiff < 7) {
          return {
            ...progressData,
            formData: {
              ...progressData.formData,
              villa: null,  // Will be re-fetched
              pricing_breakdown: null,
              price_summary: null,
              calculation_log: null,
            }
          };
        }
      }
    } catch (error) {
      console.warn('Failed to load form progress:', error);
    }
    return null;
  });

  // Clear saved progress
  const clearProgress = useRef(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.warn('Failed to clear form progress:', error);
    }
  });

  useEffect(() => {
    // Use bookingRef from props (from URL search params)
    const ref = bookingRef;

    // Try to restore saved progress first (only if ref matches)
    if (ref) {
      const savedProgress = loadProgress.current(ref);
      if (savedProgress && isMountedRef.current) {
        // Restore form data and step
        setFormData(prev => ({ ...prev, ...savedProgress.formData }));
        setCurrentStep(savedProgress.step);
        setProgressRestored(true);
        setRestoredStep(savedProgress.step);

        // Hide notification after 5 seconds
        setTimeout(() => {
          if (isMountedRef.current) {
            setProgressRestored(false);
          }
        }, 5000);
      }
    }

    // Load villa data
    if (villaId) {
      loadInitialData();
      loadVilla(villaId, ref || undefined);
    } else {
      // No villa ID provided - this should not happen for booking links
      console.error('No villa ID provided');
      setFormData(prev => ({ ...prev, accessDenied: true }));
      setLoading(false);
    }
  }, [villaId, bookingRef]);

  // Save progress whenever formData or currentStep changes (except on initial load)
  useEffect(() => {
    if (!loading && currentStep > 0 && currentStep < 4 && bookingRef) {
      // Don't save on step 4 (confirmation) or when still loading
      saveProgress.current(currentStep, formData, bookingRef);
    }
  }, [formData, currentStep, loading, bookingRef]);

  // Auto-skip to Step 2 when fixed pricing is detected after loading completes
  useEffect(() => {
    if (!loading && hasFixedPricing && currentStep === 1) {
      setCurrentStep(2);
    }
  }, [loading, hasFixedPricing, currentStep]);

  const navigate = useNavigate();

  const loadVilla = async (villaParam: string | number, ref?: string): Promise<void> => {
    try {
      const url = ref
        ? `/api/customer/booking/villa/${villaParam}?ref=${ref}`
        : `/api/customer/booking/villa/${villaParam}`;

      const response = await axios.get<ApiResponse<VillaApiResponse>>(url);

      // ── Single-use link completed guard ──
      // Backend returns status='completed' when a fixed-price link has already
      // been used for a successful booking. Redirect to success page immediately.
      const respData = response.data as any;
      if (respData.success && respData.status === 'completed' && respData.completed_booking_code) {
        navigate(`/booking/success?code=${respData.completed_booking_code}`, { replace: true });
        return;
      }

      if (response.data.success && response.data.data) {
        const { villa, admin_info } = response.data.data;
        const responseData = response.data.data as any;

        // Read non-sensitive booking options bundled with villa response.
        // No separate /config call needed — avoids exposing gateway internals.
        if (responseData.booking_options) {
          setBookingConfig({
            transfer_enabled:  responseData.booking_options.transfer_enabled ?? true,
            online_payment_available: responseData.booking_options.online_payment_available ?? false,
            dp_enabled:        responseData.booking_options.dp_enabled ?? true,
            dp_auto_calculate: responseData.booking_options.dp_auto_calculate ?? true,
            bank_account:      responseData.booking_options.bank_account ?? null,
          });
        }

        // Check for fixed pricing in response
        const hasFixedPricing = responseData?.fixed_pricings?.length > 0;
        let fixedPricingRecord = null;

        if (hasFixedPricing) {
          // Use first available fixed pricing
          fixedPricingRecord = responseData.fixed_pricings[0];
        }

        setFormData(prev => ({
          ...prev,
          villa: villa,
          villa_id: villa.id || villaParam,
          admin_id: admin_info?.admin_id || null,
          admin_name: admin_info?.admin_name || null,
          admin_whatsapp: admin_info?.whatsapp_number || null,
          source_ref: ref || null,   // ← preserve link token so createBooking can use it
          accessDenied: false,
          ...(fixedPricingRecord && {
            has_fixed_pricing: true,
            fixed_pricing_id: fixedPricingRecord.id,
            fixed_pricing_dates: {
              checkin: fixedPricingRecord.checkin_date,
              checkout: fixedPricingRecord.checkout_date,
              capacity: fixedPricingRecord.capacity || prev.capacity,
            },
            checkin_date: fixedPricingRecord.checkin_date,
            checkout_date: fixedPricingRecord.checkout_date,
            capacity: fixedPricingRecord.capacity || prev.capacity,
            total_price: fixedPricingRecord.fixed_total_price || 0,
            total_nights: Math.ceil(
              (new Date(fixedPricingRecord.checkout_date).getTime() -
                new Date(fixedPricingRecord.checkin_date).getTime()) /
              (1000 * 60 * 60 * 24)
            ),
          }),
        }));

        // Update fixed pricing state
        if (hasFixedPricing) {
          setHasFixedPricing(true);
          setFixedPricingData(fixedPricingRecord);
        }
      } else {
        console.error('Villa not found or invalid ref:', response.data.message);
        setFormData(prev => ({ ...prev, accessDenied: true }));
      }
    } catch (error: any) {
      console.error('Error loading villa:', error);
      setFormData(prev => ({ ...prev, accessDenied: true }));
    } finally {
      setLoading(false);
    }
  };

  const loadInitialData = async (): Promise<void> => {
    try {
      // Set form contents from local JSON (UI text doesn't need to be in database)
      setFormContents(bookingContent);
      // booking_options are now bundled in the getVilla response.
      // No separate /config call needed — gateway names are never exposed to the public.
    } catch (error) {
      console.warn('Failed to initialize booking form:', error);
      setFormContents(bookingContent);
    }
  };

  const updateFormData = (updates: Partial<FormData>): void => {
    setFormData(prev => ({ ...prev, ...updates }));
  };

  const nextStep = useCallback((): void => {
    // Check if component is still mounted before updating step
    if (!isMountedRef.current) return;

    if (currentStep < maxStep) {
      setCurrentStep(prev => {
        // Double-check mounted inside setState callback
        if (!isMountedRef.current) return prev;
        return prev + 1;
      });
    }
  }, [currentStep, maxStep]);

  const previousStep = (): void => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleBookingSuccess = useCallback((bookingData: BookingData): void => {
    // Check if component is still mounted before updating state
    if (!isMountedRef.current) return;

    // Clear saved progress since booking is successful
    clearProgress.current();

    // Use startTransition to mark this as a non-urgent update
    // This helps prevent race conditions during navigation
    // startTransition ensures state updates are batched and don't block navigation
    startTransition(() => {
      // Final check if component is still mounted
      if (!isMountedRef.current) return;

      // Batch all state updates together
      // Use functional updates to ensure we're working with latest state
      setBooking(prev => {
        if (!isMountedRef.current) return prev;
        return bookingData;
      });

      setBookingCode(prev => {
        if (!isMountedRef.current) return prev;
        return bookingData.booking_code;
      });

      // Set step last to ensure all state is updated before navigation
      // Only update if component is still mounted
      if (isMountedRef.current) {
        setCurrentStep(prev => {
          if (!isMountedRef.current) return prev;
          return 5; // Success step
        });
      }
    });
  }, []);

  // Check for access requirements
  if (!bookingRef || !villaId) {
    return (
      <div className='max-w-4xl mx-auto px-4 sm:px-6 lg:px-8'>
        <div className='bg-card rounded-lg shadow-lg overflow-hidden p-8'>
          <div className='text-center'>
            <div className='text-destructive mb-4'>
              <ShieldAlert className='w-16' h-16 />
            </div>
            <h2 className='text-xl font-semibold text-foreground mb-2'>Akses Tidak Diizinkan</h2>
            <p className='text-muted-foreground'>
              Halaman booking hanya dapat diakses melalui link yang dibuat oleh admin.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Handler to reset form and start from beginning
  const handleResetForm = useCallback(() => {
    if (confirm('Yakin ingin memulai dari awal? Data yang sudah diisi akan dihapus.')) {
      clearProgress.current();
      setCurrentStep(1);
      setFormData(prev => ({
        villa_id: villaId,
        villa: prev.villa,
        checkin_date: '',
        checkout_date: '',
        capacity: 0,
        guest_name: '',
        customer_whatsapp: '',
        customer_email: '',
        payment_type: '',
        dp_amount: '',
        total_price: 0,
        total_nights: 0,
        date_available: false,
        admin_id: prev.admin_id,
        admin_name: prev.admin_name,
        booking_rules_accepted: false,
        terms_accepted: false,
        country_code: '+62',
        phone_valid: null,
        pricing_breakdown: null,
        price_summary: null,
        calculation_log: null,
      }));
      setProgressRestored(false);
    }
  }, [villaId]);

  if (loading) {
    return (
      <div className='max-w-4xl mx-auto px-4 sm:px-6 lg:px-8'>
        <div className='bg-background rounded-lg shadow-lg overflow-hidden p-8'>
          <div className='text-center'>
            <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto'></div>
            <p className='mt-4 text-muted-foreground'>Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  if (formData.accessDenied) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className='flex items-center gap-2 text-destructive'>
            <ShieldAlert />
            Link Tidak Valid</CardTitle>
          <CardDescription>Link booking tidak valid atau sudah kedaluwarsa.</CardDescription>
        </CardHeader>
        <CardContent>
          <p>Silahkan hubungi admin untuk mendapatkan link yang baru.</p>
        </CardContent>
        <CardFooter className='text-xs'>
          <p>© 2026 Villapuncak. All rights reserved.</p>
        </CardFooter>
      </Card>
    );
  }

  return (
    <div className='w-full'>
      {/* Progress Restored Notification */}
      {progressRestored && (
        <div className='mb-4 bg-card border border-border rounded-lg p-4 flex items-start gap-3'>
          <RotateCcw className='w-5 h-5' />
          <div className='flex-1'>
            <p className='text-sm font-medium text-foreground'>
              Progress booking Anda telah dipulihkan
            </p>
            <p className='text-sm text-muted-foreground mt-1'>
              Anda dapat melanjutkan dari Step {restoredStep}. Data yang sudah Anda isi sebelumnya
              telah dikembalikan.
            </p>
            <button
              onClick={handleResetForm}
              className='text-sm text-primary hover:text-primary/80 underline mt-2 inline-block'
            >
              Mulai dari Awal
            </button>
          </div>
          <button
            onClick={() => setProgressRestored(false)}
            className='text-primary hover:text-primary/80'
          >
            <CircleX className='w-5 h-5' />
          </button>
        </div>
      )}

      <div className='overflow-x-hidden px-2.5 pb-8'>
        {/* Progress Bar */}
        {currentStep <= maxStep && (
          <ProgressBar currentStep={currentStep} maxStep={maxStep} contents={formContents} />
        )}

        <div className='py-8'>
          {currentStep === 5 ? (
            <Suspense
              fallback={
                <div className='text-center py-8'>
                  <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto'></div>
                  <p className='mt-4 text-muted-foreground'>Loading...</p>
                </div>
              }
            >
              <SuccessPage booking={booking} bookingCode={bookingCode} contents={formContents} />
            </Suspense>
          ) : (
            <>
              {currentStep === 1 && (
                <Step1VillaSelection
                  formData={formData}
                  updateFormData={updateFormData}
                  contents={formContents}
                  onNext={nextStep}
                />
              )}

              {currentStep === 2 && (
                <>
                  {hasFixedPricing && fixedPricingData && (
                    <Card size="sm">
                      <CardHeader>
                        <CardTitle>Konfirmasi Pemesanan</CardTitle>
                        <CardDescription>Detail pemesanan Anda telah disiapkan sebelumnya.</CardDescription>
                      </CardHeader>
                      <CardContent className='Text-sm'>
                        <p>
                          Check-in: {formatDateWithDay(formData.checkin_date)}
                        </p>
                        <p >
                          Check-out: {formatDateWithDay(formData.checkout_date)}
                        </p>
                        {fixedPricingData.note && (
                          <p className='text-sm text-blue-700 mt-1'>{fixedPricingData.note}</p>
                        )}
                      </CardContent>
                    </Card>
                  )}
                  <Step2GuestInfo
                    formData={formData}
                    updateFormData={updateFormData}
                    contents={formContents}
                    onNext={nextStep}
                    onPrevious={previousStep}
                  />
                </>
              )}

              {currentStep === 3 && (
                <Step3Payment
                  formData={formData}
                  updateFormData={updateFormData}
                  contents={formContents}
                  bookingConfig={bookingConfig}
                  onNext={nextStep}
                  onPrevious={previousStep}
                />
              )}

              {currentStep === 4 && (
                <Step4Confirmation
                  formData={formData}
                  contents={formContents}
                  bookingConfig={bookingConfig}
                  onPrevious={previousStep}
                  onBookingSuccess={handleBookingSuccess}
                  updateFormData={updateFormData}
                />
              )}
            </>
          )}
        </div>

        <div className='pt-5 pb-6 border-t border-border flex flex-col items-center'>
          {/* <p className='text-xs font-medium text-muted-foreground mb-3 text-center'>
            Pemesanan juga tersedia melalui platform berikut:
          </p>
          <div className='flex flex-wrap justify-center gap-2 mb-4'>
            {[
              {
                icon: FaGooglePlay,
                label: 'Play Store',
                title: 'Segera Hadir',
                ariaLabel: 'Booking via Google Play (Segera Hadir)',
              },
              {
                icon: FaApple,
                label: 'App Store',
                title: 'Segera Hadir',
                ariaLabel: 'Booking via App Store (Segera Hadir)',
              },
              {
                icon: FaAirbnb,
                label: 'Airbnb',
                title: 'Pesan via Airbnb',
                ariaLabel: 'Booking via Airbnb',
              },
            ].map((platform, index) => {
              const IconComponent = platform.icon;
              return (
                <Button
                  key={index}
                  type="button"
                  variant="link"
                  size="xs"
                  title={platform.title}
                  aria-label={platform.ariaLabel}
                  className="gap-2"
                >
                  <IconComponent className="w-3.5 h-3.5" />
                  <span className='text-[10px] font-semibold tracking-wide'>{platform.label}</span>
                </Button>
              );
            })}
          </div> */}

          <div className='text-center text-xs text-muted-foreground/60 w-full pt-2'>
            {formContents.footer?.copyright}
          </div>
        </div>
      </div>
    </div >
  );
};

export default BookingForm;
