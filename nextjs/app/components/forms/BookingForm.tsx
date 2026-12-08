'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { fetchAvailableAdmins, getFallbackAdmins } from '@/app/lib/booking-admins';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import {
  Calendar,
  CalendarDays,
  Users,
  User,
  Phone,
  Search,
  CheckCircle,
  XCircle,
  Loader2,
  X,
  ChevronRight,
  ChevronLeft,
  Heart,
} from 'lucide-react';
import { useWishlist } from '@/app/context/WishlistContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { getVillas } from '@/app/lib/api';
import { fetchPublicAvailability } from '@/app/lib/public-api';
import { calcTotalBookingPrice, calcNightPrice } from '@/app/lib/pricing-calculator';
import { Promotion, PricingRule } from '@/app/types/villa';

interface Villa {
  slug: string;
  name: string;
  maxGuests: number;
  id: string;
  pricing?: {
    weekday: number;
    friday: number;
    weekend: number;
    discounts?: Promotion[];
    pricing_rules?: PricingRule[];
  };
}

interface BookingAdmin {
  id: string;
  name: string;
  phone: string;
  whatsappUrl: string;
}

interface BookingFormProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedVilla?: string;
  prefilledDates?: {
    checkIn?: string; // YYYY-MM-DD format
    checkOut?: string; // YYYY-MM-DD format
  };
  mode?: 'villa-specific' | 'general';
}

export default function BookingForm({
  isOpen,
  onClose,
  preselectedVilla,
  prefilledDates,
  mode = 'general',
}: BookingFormProps) {
  const t = useTranslations('bookingForm');
  const [villas, setVillas] = useState<Villa[]>([]);
  const [admins, setAdmins] = useState<BookingAdmin[]>([]);
  const [loading, setLoading] = useState(false);
  const pathname = usePathname();
  const locale = pathname?.split('/')[1] || 'id';

  const { wishlist } = useWishlist();

  // Tab state - determine initial tab based on mode
  const initialTab = mode === 'villa-specific' && prefilledDates?.checkIn && prefilledDates?.checkOut ? 'step1' : 'step1';
  const [activeTab, setActiveTab] = useState(initialTab);

  const initialVillaSlug = preselectedVilla || (wishlist.length === 1 ? wishlist[0].slug : '');

  // Form data
  const [formData, setFormData] = useState({
    customerName: '',
    villaSlug: initialVillaSlug,
    villaName: '',
    villaSearchQuery: '',
    checkIn: '',
    checkOut: '',
    capacity: '',
    selectedAdmin: '',
    notes: '',
    // *** SECURITY: Honeypot field ***
    websiteUrl: '',
    // *** SECURITY: Track when form was loaded for bot detection ***
    formLoadedAt: Date.now(),
  });

  // Villa autocomplete
  const [villaAutocompleteOpen, setVillaAutocompleteOpen] = useState(false);
  const [villaAutocompleteResults, setVillaAutocompleteResults] = useState<Villa[]>([]);
  const villaInputRef = useRef<HTMLInputElement>(null);
  const villaAutocompleteRef = useRef<HTMLDivElement>(null);

  // Availability checking
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [availabilityStatus, setAvailabilityStatus] = useState<{
    available: boolean;
    message: string;
  } | null>(null);

  // Save to background
  const [savedBookingId, setSavedBookingId] = useState<string | null>(null);

  // Load villas and admins
  useEffect(() => {
    if (isOpen) {
      loadVillas();
      loadAdmins();
      // Reset form when dialog opens
      resetForm();
    }
  }, [isOpen]);

  // Reset form
  const resetForm = () => {
    const slug = preselectedVilla || (wishlist.length === 1 ? wishlist[0].slug : '');
    const matched = slug ? villas.find((v) => v.slug === slug) : undefined;
    setFormData({
      customerName: '',
      villaSlug: slug,
      villaName: matched?.name || (wishlist.length === 1 ? wishlist[0].name : ''),
      villaSearchQuery: matched?.name || (wishlist.length === 1 ? wishlist[0].name : ''),
      checkIn: prefilledDates?.checkIn || '',
      checkOut: prefilledDates?.checkOut || '',
      capacity: '',
      selectedAdmin: '',
      notes: '',
      // *** SECURITY: Reset honeypot and timestamp ***
      websiteUrl: '',
      formLoadedAt: Date.now(),
    });
    setActiveTab('step1');
    setAvailabilityStatus(null);
    setVillaAutocompleteOpen(false);
    setSavedBookingId(null);
  };

  const loadVillas = async () => {
    try {
      setLoading(true);
      const villasData = await getVillas();
      setVillas(villasData);

      // If preselected villa or single wishlist villa, set it and update form data
      const targetSlug = preselectedVilla || (wishlist.length === 1 ? wishlist[0].slug : '');
      if (targetSlug) {
        const villa = villasData.find((v) => v.slug === targetSlug);
        if (villa) {
          setFormData((prev) => ({
            ...prev,
            villaSlug: villa.slug,
            villaName: villa.name,
            villaSearchQuery: villa.name,
          }));
        }
      }
    } catch (error) {
      console.error('Error loading villas:', error);
    } finally {
      setLoading(false);
    }
  };

  // Ensure villaName is set when villas load and preselected villa exists
  useEffect(() => {
    if (villas.length > 0 && preselectedVilla && !formData.villaName) {
      const villa = villas.find((v) => v.slug === preselectedVilla);
      if (villa) {
        setFormData((prev) => ({
          ...prev,
          villaName: villa.name,
          villaSearchQuery: villa.name,
        }));
      }
    }
  }, [villas, preselectedVilla, formData.villaName]);

  const loadAdmins = async () => {
    try {
      const dynamic = await fetchAvailableAdmins();
      if (dynamic.length > 0) {
        setAdmins(dynamic);
      } else {
        // Fallback ke messages JSON jika R2 tidak tersedia
        setAdmins(getFallbackAdmins());
      }
    } catch {
      setAdmins(getFallbackAdmins());
    }
  };

  // Removed auto-advance logic - user controls navigation with Next/Back buttons

  // Villa autocomplete
  const filteredVillas = useMemo(() => {
    if (!formData.villaSearchQuery) {
      // Show all villas if no search
      return villas.slice(0, 10); // Limit to 10 for performance
    }
    const query = formData.villaSearchQuery.toLowerCase();
    return villas.filter((villa) => villa.name.toLowerCase().includes(query)).slice(0, 10); // Limit to 10 results
  }, [formData.villaSearchQuery, villas]);

  useEffect(() => {
    setVillaAutocompleteResults(filteredVillas);
  }, [filteredVillas]);

  // Handle villa selection
  const handleVillaSelect = (villa: Villa) => {
    setFormData((prev) => ({
      ...prev,
      villaSlug: villa.slug,
      villaName: villa.name,
      villaSearchQuery: villa.name,
    }));
    setVillaAutocompleteResults([]);
    setVillaAutocompleteOpen(false);
    // Check availability immediately after villa selection if dates are set
    if (formData.checkIn && formData.checkOut) {
      checkAvailability();
    }
  };

  // Check availability when villa and dates are set
  useEffect(() => {
    if (formData.villaSlug && formData.checkIn && formData.checkOut) {
      checkAvailability();
    } else {
      setAvailabilityStatus(null);
    }
  }, [formData.villaSlug, formData.checkIn, formData.checkOut]);

  // Auto-advance to step4 if mode is villa-specific with dates and availability confirmed
  useEffect(() => {
    if (mode === 'villa-specific' && prefilledDates?.checkIn && prefilledDates?.checkOut && availabilityStatus?.available && isOpen) {
      setActiveTab('step4');
    }
  }, [availabilityStatus?.available, mode, prefilledDates, isOpen]);



  const checkAvailability = async () => {
    if (!formData.checkIn || !formData.checkOut || !formData.villaSlug) {
      setAvailabilityStatus(null);
      return;
    }

    const checkInDate = new Date(formData.checkIn);
    const checkOutDate = new Date(formData.checkOut);

    // Validate dates
    if (checkInDate >= checkOutDate) {
      setAvailabilityStatus({
        available: false,
        message: t('step3.errorCheckoutAfterCheckin'),
      });
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (checkInDate < today) {
      setAvailabilityStatus({
        available: false,
        message: t('step3.errorCheckinPast'),
      });
      return;
    }

    const selectedVilla = villas.find((v) => v.slug === formData.villaSlug);
    if (!selectedVilla || !selectedVilla.id) {
      setAvailabilityStatus({
        available: false,
        message: t('step3.errorVillaNotFound'),
      });
      return;
    }

    try {
      const bookedList: string[] = (selectedVilla as any).bookedDates || (selectedVilla as any).booked_dates || [];
      const maintenanceList: string[] = (selectedVilla as any).maintenanceDates || (selectedVilla as any).maintenance_dates || [];
      const bookedDates = new Set(bookedList);
      const maintenanceDates = new Set(maintenanceList);

      const datesInRange: string[] = [];
      const current = new Date(checkInDate);
      while (current < checkOutDate) {
        datesInRange.push(current.toISOString().split('T')[0]);
        current.setDate(current.getDate() + 1);
      }

      const hasMaintenanceConflict = datesInRange.some((date) => maintenanceDates.has(date));
      const hasBookingConflict = datesInRange.some((date) => bookedDates.has(date));

      if (hasMaintenanceConflict) {
        setAvailabilityStatus({
          available: false,
          message: 'Beberapa tanggal yang dipilih sedang dalam pemeliharaan (maintenance) villa.',
        });
      } else if (hasBookingConflict) {
        setAvailabilityStatus({
          available: false,
          message: t('step3.notAvailable', { count: bookedList.length }),
        });
      } else {
        setAvailabilityStatus({
          available: true,
          message: t('step3.available'),
        });
      }
    } catch (error) {
      console.error('Error checking availability:', error);
      setAvailabilityStatus({
        available: false,
        message: t('step3.errorCheckingFailed'),
      });
    } finally {
      setCheckingAvailability(false);
    }
  };

  // Save booking to background (disabled: direct to WhatsApp flow)
  const saveBookingToBackground = async () => {
    return;
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async () => {
    if (
      !formData.selectedAdmin ||
      !formData.customerName ||
      !formData.villaSlug ||
      !formData.checkIn ||
      !formData.checkOut
    )
      return;

    const selectedVilla = villas.find((v) => v.slug === formData.villaSlug);
    const selectedAdminData = admins.find((a) => a.id === formData.selectedAdmin);

    if (!selectedVilla || !selectedAdminData) return;

    // Direct WhatsApp flow (API booking disabled)

    // Format message for WhatsApp
    const checkInFormatted = format(new Date(formData.checkIn), 'dd MMMM yyyy', { locale: id });
    const checkOutFormatted = format(new Date(formData.checkOut), 'dd MMMM yyyy', { locale: id });

    const capacity = formData.capacity || selectedVilla.maxGuests;
    const notes = formData.notes ? t('whatsapp.notesPrefix') + formData.notes : '';

    const message = t('whatsapp.message', {
      name: formData.customerName,
      villa: selectedVilla.name,
      checkIn: checkInFormatted,
      checkOut: checkOutFormatted,
      capacity: capacity,
      notes: notes,
    });

    // Open WhatsApp
    const whatsappUrl = `${selectedAdminData.whatsappUrl}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');

    // Close form
    onClose();
    resetForm();
  };

  // Close autocomplete when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        villaAutocompleteRef.current &&
        !villaAutocompleteRef.current.contains(event.target as Node) &&
        villaInputRef.current &&
        !villaInputRef.current.contains(event.target as Node)
      ) {
        setVillaAutocompleteOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const selectedVilla = villas.find((v) => v.slug === formData.villaSlug);

  // Check if steps are completed
  const isStep1Complete = formData.customerName.trim().length >= 2;
  const isStep2Complete = !!formData.villaSlug;
  const isStep3Complete = !!formData.checkIn && !!formData.checkOut && availabilityStatus?.available;
  const isStep4Complete = !!formData.selectedAdmin;

  /* --- Helper Logika Navigasi --- */
  const steps = ['step1', 'step2', 'step3', 'step4'].filter(
    (s) => !(mode === 'villa-specific' && s === 'step2')
  );
  const currentIndex = steps.indexOf(activeTab);
  const isFirstStep = currentIndex === 0;
  const isLastStep = currentIndex === steps.length - 1;

  const handleNext = () => setActiveTab(steps[currentIndex + 1]);
  const handleBack = () => setActiveTab(steps[currentIndex - 1]);

  /* --- Sub-komponen untuk menjaga kerapihan --- */
  const StepTrigger = ({ icon: Icon, label, done, ...props }: any) => (
    <TabsTrigger {...props} className="rounded-lg py-2 data-[state=active]:shadow-sm">
      <Icon className="w-4 h-4 sm:mr-2" />
      <span className="hidden sm:inline font-medium">{label}</span>
      {done && <CheckCircle className="w-3 h-3 ml-1 text-green-500" />}
    </TabsTrigger>
  );

  const ValidationMessage = ({ value, min, error, success }: any) => {
    const trimmed = value.trim();
    if (trimmed.length > 0 && trimmed.length < min) {
      return <p className="text-xs text-destructive flex items-center gap-1.5"><XCircle className="w-3.5 h-3.5" />{error}</p>;
    }
    if (trimmed.length >= min) {
      return <p className="text-xs text-green-600 flex items-center gap-1.5"><CheckCircle className="w-3.5 h-3.5" />{success}</p>;
    }
    return null;
  };

  const getDisplayPrice = (v: Villa) => {
    if (!v.pricing) return 'Ask Admin';
    const pricing = {
      weekday: v.pricing.weekday || 0,
      friday: v.pricing.friday || 0,
      weekend: v.pricing.weekend || 0,
    };
    const targetDate = formData.checkIn ? new Date(formData.checkIn) : new Date();
    const priced = calcNightPrice(
      pricing,
      v.pricing.discounts || [],
      targetDate,
      v.pricing.pricing_rules || []
    );
    return priced.final.toLocaleString('id-ID');
  };

  const VillaInfoCard = ({ villa }: { villa: Villa }) => (
    <div className="flex items-start gap-3">
      <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
      <div className="flex-1">
        <span className="font-semibold text-base block mb-1">{villa.name}</span>
        <div className="flex flex-col gap-2 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            {t('step2.maxGuestsLabel')} {villa.maxGuests} {t('step2.people')}
          </span>
          <span className="font-medium text-foreground">
            {t('step2.priceLabel')} {getDisplayPrice(villa)}{t('step2.perNight')}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="overflow-hidden max-h-[95vh] sm:max-w-2xl flex flex-col p-0 gap-0">

        {/* 1. Header dengan padding konsisten */}
        <DialogHeader className="p-6 pb-2">
          <DialogTitle className="text-2xl font-bold tracking-tight">{t('title')}</DialogTitle>
          <DialogDescription className="text-sm">
            {t('description')}
          </DialogDescription>
        </DialogHeader>

        {/* Security Honeypot - Dibersihkan ke area non-layout */}
        <input
          type="text"
          name="websiteUrl"
          value={formData.websiteUrl}
          onChange={(e) => handleInputChange('websiteUrl', e.target.value)}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
        />

        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20">
            <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
            <p className="text-muted-foreground animate-pulse">{t('loading')}</p>
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">

            {/* 2. Navigation List yang Lebih Rapi */}
            <div className="px-6 py-4 border-b">
              <TabsList variant="line" className="grid w-full h-auto p-1 gap-1" style={{ gridTemplateColumns: `repeat(${mode === 'villa-specific' ? 3 : 4}, 1fr)` }}>
                <StepTrigger value="step1" icon={User} label={t('tabs.step1')} done={isStep1Complete} />
                {mode !== 'villa-specific' && (
                  <StepTrigger value="step2" icon={Search} label={t('tabs.step2')} done={isStep2Complete} disabled={!isStep1Complete} />
                )}
                <StepTrigger value="step3" icon={Calendar} label={t('tabs.step3')} done={isStep3Complete} disabled={mode !== 'villa-specific' && !isStep2Complete} />
                <StepTrigger value="step4" icon={Phone} label={t('tabs.step4')} done={isStep4Complete} disabled={!isStep3Complete} />
              </TabsList>
            </div>

            {/* 3. Area Konten dengan Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
              <TabsContent value="step1" className="mt-0 focus-visible:ring-0 space-y-4">
                <Label htmlFor="customerName" className="text-lg font-medium">{t('step1.label')} <span className="text-destructive">*</span></Label>
                <Input
                  id="customerName"
                  className="h-14 text-lg px-4 shadow-sm rounded-xl"
                  placeholder={t('step1.placeholder')}
                  value={formData.customerName}
                  onChange={(e) => handleInputChange('customerName', e.target.value)}
                  autoFocus
                />
                <ValidationMessage value={formData.customerName} min={2} error={t('step1.errorMinLength')} success={t('step1.success')} />
              </TabsContent>

              {mode !== 'villa-specific' && (
                <TabsContent value="step2" className="mt-0 focus-visible:ring-0 space-y-4">
                  <Label className="text-lg font-medium">{t('step2.label')} <span className="text-destructive">*</span></Label>

                  {/* If villa selected, show confirmation instead of list */}
                  {formData.villaSlug && selectedVilla ? (
                    <>
                      <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl animate-in fade-in slide-in-from-top-2 duration-300">
                        <VillaInfoCard villa={selectedVilla} />
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          handleInputChange('villaSlug', '');
                          handleInputChange('villaSearchQuery', '');
                          setVillaAutocompleteOpen(false);
                        }}
                        className="w-full h-10 rounded-xl"
                      >
                        <X className="w-4 h-4 mr-2" />
                        {t('step2.changeVilla') || 'Ganti Villa'}
                      </Button>
                    </>
                  ) : (
                    <>
                      {wishlist.length > 0 ? (
                        /* === Wishlist mode === */
                        <div className="p-3 bg-primary/5 border border-primary/20 rounded-xl space-y-2.5 animate-in fade-in duration-200">
                          <span className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                            <Heart className="w-3.5 h-3.5 fill-red-500 text-red-500" />
                            Dari Wishlist Anda ({wishlist.length})
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {wishlist.map((wItem) => {
                              const matched = villas.find((v) => v.slug === wItem.slug);
                              return (
                                <button
                                  key={wItem.slug}
                                  type="button"
                                  onClick={() => {
                                    if (matched) {
                                      handleVillaSelect(matched);
                                    } else {
                                      handleInputChange('villaSlug', wItem.slug);
                                      handleInputChange('villaName', wItem.name);
                                      handleInputChange('villaSearchQuery', wItem.name);
                                    }
                                  }}
                                  className="flex items-center gap-2.5 p-2.5 rounded-lg border border-border bg-background hover:border-primary hover:bg-accent/50 text-left transition-all group"
                                >
                                  <div className="w-9 h-9 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                                    <Heart className="w-4 h-4 fill-red-500 text-red-500" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-xs truncate group-hover:text-primary transition-colors">
                                      {wItem.name}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground">
                                      {wItem.capacity ? `${wItem.capacity} org` : ''}
                                      {wItem.price ? ` • Rp ${wItem.price.toLocaleString('id-ID')}` : ''}
                                    </p>
                                  </div>
                                  <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
                                </button>
                              );
                            })}
                          </div>
                          {/* Tautan untuk beralih ke pencarian manual */}
                          <button
                            type="button"
                            onClick={() => {
                              handleInputChange('villaSlug', '');
                              handleInputChange('villaSearchQuery', '');
                              setVillaAutocompleteOpen(false);
                            }}
                            className="w-full text-center text-xs text-muted-foreground hover:text-primary transition-colors pt-0.5"
                          >
                            Cari villa lain →
                          </button>
                        </div>
                      ) : (
                        /* === Mode normal: search + daftar villa === */
                        <>
                          {/* Search filter */}
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                            <Input
                              placeholder={t('step2.placeholder')}
                              value={formData.villaSearchQuery}
                              onChange={(e) => handleInputChange('villaSearchQuery', e.target.value)}
                              className="pl-10 h-12 rounded-xl shadow-sm"
                            />
                          </div>

                          {/* Villa List */}
                          <div className="space-y-2 max-h-64 overflow-y-auto">
                            {filteredVillas.length > 0 ? (
                              filteredVillas.map((villa) => (
                                <button
                                  key={villa.slug}
                                  type="button"
                                  onClick={() => handleVillaSelect(villa)}
                                  className="w-full text-left p-4 rounded-xl border-2 border-border hover:border-primary/50 hover:bg-accent transition-all shadow-sm"
                                >
                                  <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                      <div className="font-semibold text-base mb-2">{villa.name}</div>
                                      <div className="flex flex-col gap-2 text-sm text-muted-foreground">
                                        <span className="flex items-center gap-1">
                                          <Users className="w-3.5 h-3.5" />
                                          {t('step2.maxGuestsLabel')} {villa.maxGuests} {t('step2.people')}
                                        </span>
                                        <span className="font-medium text-foreground">
                                          {t('step2.priceLabel')} {getDisplayPrice(villa)}{t('step2.perNight')}
                                        </span>
                                      </div>
                                    </div>
                                    <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                                  </div>
                                </button>
                              ))
                            ) : (
                              <div className="text-center py-8 text-muted-foreground">
                                {formData.villaSearchQuery ? (
                                  <p>{t('step2.noResults')}</p>
                                ) : (
                                  <p className="text-sm">{t('step2.loadingVillas')}</p>
                                )}
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </>
                  )}
                </TabsContent>
              )}

              <TabsContent value="step3" className="mt-0 focus-visible:ring-0 space-y-4">
                {/* Show villa info in villa-specific mode */}
                {mode === 'villa-specific' && selectedVilla && (
                  <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl">
                    <VillaInfoCard villa={selectedVilla} />
                  </div>
                )}

                <Label className="text-lg font-medium">{t('step3.label')} <span className="text-destructive">*</span></Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="checkIn" className="text-sm font-medium flex items-center gap-1.5">
                      <CalendarDays className="w-4 h-4" />
                      {t('step3.checkIn')}
                    </Label>
                    <Input
                      id="checkIn"
                      type="date"
                      value={formData.checkIn}
                      onChange={(e) => handleInputChange('checkIn', e.target.value)}
                      min={format(new Date(), 'yyyy-MM-dd')}
                      className="h-12 rounded-xl shadow-sm w-full min-w-0 appearance-none [&::-webkit-date-and-time-value]:text-left"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="checkOut" className="text-sm font-medium flex items-center gap-1.5">
                      <CalendarDays className="w-4 h-4" />
                      {t('step3.checkOut')}
                    </Label>
                    <Input
                      id="checkOut"
                      type="date"
                      value={formData.checkOut}
                      onChange={(e) => handleInputChange('checkOut', e.target.value)}
                      min={formData.checkIn || format(new Date(), 'yyyy-MM-dd')}
                      className="h-12 rounded-xl shadow-sm w-full min-w-0 appearance-none [&::-webkit-date-and-time-value]:text-left"
                    />
                  </div>
                </div>

                {/* Availability Status */}
                {checkingAvailability && (
                  <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-xl border border-border animate-in fade-in duration-300">
                    <Loader2 className="w-5 h-5 animate-spin text-primary flex-shrink-0" />
                    <span className="text-sm font-medium">{t('step3.checkingAvailability')}</span>
                  </div>
                )}

                {availabilityStatus && !checkingAvailability && (
                  <div
                    className={`p-4 rounded-xl border flex items-start gap-3 animate-in fade-in slide-in-from-top-2 duration-300 ${availabilityStatus.available
                      ? 'bg-green-50 border-green-200 text-green-800'
                      : 'bg-red-50 border-red-200 text-red-800'
                      }`}
                  >
                    {availabilityStatus.available ? (
                      <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    )}
                    <p className="text-sm font-semibold leading-relaxed flex-1">
                      {availabilityStatus.message}
                    </p>
                  </div>
                )}

                {/* Capacity */}
                {availabilityStatus?.available && selectedVilla && (
                  <div className="space-y-2">
                    <Label htmlFor="capacity" className="text-sm font-medium flex items-center gap-1.5">
                      <Users className="w-4 h-4" />
                      {t('step3.capacityLabel')}
                    </Label>
                    <Input
                      id="capacity"
                      type="number"
                      min="1"
                      max={selectedVilla.maxGuests}
                      placeholder={t('step3.capacityPlaceholder', { max: selectedVilla.maxGuests })}
                      value={formData.capacity}
                      onChange={(e) => handleInputChange('capacity', e.target.value)}
                      className="h-12 rounded-xl shadow-sm"
                    />
                    {formData.capacity && parseInt(formData.capacity) > selectedVilla.maxGuests && (
                      <p className="text-xs text-destructive flex items-center gap-1">
                        <XCircle className="w-3 h-3" />
                        {t('step3.capacityError', { max: selectedVilla.maxGuests })}
                      </p>
                    )}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="step4" className="mt-0 focus-visible:ring-0 space-y-6">
                <Label className="text-lg font-medium">{t('step4.label')} <span className="text-destructive">*</span></Label>

                <div className="space-y-3">
                  {admins.length === 0 && (
                    <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-xl">
                      <p className="text-sm text-yellow-800 font-medium">
                        {t('step4.noAdmins')}
                      </p>
                    </div>
                  )}

                  {formData.selectedAdmin ? (
                    (() => {
                      const selectedAdmin = admins.find((a) => a.id === formData.selectedAdmin);
                      return selectedAdmin ? (
                        <div className="flex items-center justify-between p-4 border-2 border-primary rounded-xl bg-primary/5 animate-in fade-in slide-in-from-top-2 duration-300">
                          <div className="flex items-center space-x-3 flex-1">
                            <div className="h-5 w-5 rounded-full border-2 border-primary bg-primary flex items-center justify-center flex-shrink-0">
                              <CheckCircle className="h-3 w-3 text-primary-foreground" />
                            </div>
                            <div className="flex-1">
                              <p className="font-semibold text-base">
                                {selectedAdmin.name}
                              </p>
                              <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-0.5">
                                <Phone className="w-3.5 h-3.5" />
                                {selectedAdmin.phone}
                              </p>
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 flex-shrink-0 hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => handleInputChange('selectedAdmin', '')}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : null;
                    })()
                  ) : (
                    <RadioGroup
                      value={formData.selectedAdmin}
                      onValueChange={(value) => handleInputChange('selectedAdmin', value)}
                      className="space-y-3"
                    >
                      {admins.map((admin) => (
                        <div
                          key={admin.id}
                          className="flex items-center space-x-3 p-4 border rounded-xl hover:bg-accent hover:border-primary/50 transition-all cursor-pointer shadow-sm"
                        >
                          <RadioGroupItem
                            value={admin.id}
                            id={admin.id}
                            className="flex-shrink-0"
                          />
                          <Label htmlFor={admin.id} className="flex-1 cursor-pointer">
                            <div>
                              <p className="font-semibold text-base">{admin.name}</p>
                              <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-0.5">
                                <Phone className="w-3.5 h-3.5" />
                                {admin.phone}
                              </p>
                            </div>
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="notes" className="text-sm font-medium">
                      {t('step4.notesLabel')}
                    </Label>
                    {wishlist.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const otherVillas = wishlist
                            .filter((w) => w.slug !== formData.villaSlug)
                            .map((w) => w.name)
                            .join(', ');
                          if (!otherVillas) return;
                          const appendText = `Villa lain di wishlist: ${otherVillas}`;
                          if (!formData.notes.includes(appendText)) {
                            handleInputChange(
                              'notes',
                              formData.notes ? `${formData.notes}\n${appendText}` : appendText
                            );
                          }
                        }}
                        className="text-xs text-primary font-medium hover:underline flex items-center gap-1"
                      >
                        <Heart className="w-3 h-3 fill-red-500 text-red-500" />
                        Sertakan wishlist lain
                      </button>
                    )}
                  </div>
                  <Textarea
                    id="notes"
                    placeholder={t('step4.notesPlaceholder')}
                    value={formData.notes}
                    onChange={(e) => handleInputChange('notes', e.target.value)}
                    rows={4}
                    className="rounded-xl shadow-sm resize-none"
                  />
                </div>
              </TabsContent>
            </div>

            {/* 4. Footer Navigasi Universal */}
            <div className="p-6 bg-muted/30 border-t flex items-center gap-3">
              {!isFirstStep && (
                <Button
                  variant="secondary"
                  onClick={handleBack}
                  className="h-12 px-6 rounded-xl font-medium"
                >
                  <ChevronLeft className="w-5 h-5 mr-2" />
                </Button>
              )}

              <Button
                className="flex-1 h-12 rounded-xl text-base font-bold shadow-lg shadow-primary/20"
                onClick={isLastStep ? handleSubmit : handleNext}
                disabled={
                  (activeTab === 'step1' && !isStep1Complete) ||
                  (activeTab === 'step2' && !isStep2Complete) ||
                  (activeTab === 'step3' && !isStep3Complete) ||
                  (activeTab === 'step4' && !isStep4Complete)
                }
              >
                {isLastStep ? (
                  <>
                    <Phone className="w-5 h-5 mr-2" />
                    {t('submit.button')}
                  </>
                ) : (
                  <>
                    {t('navigation.next')}
                    <ChevronRight className="w-5 h-5 ml-2" />
                  </>
                )}
              </Button>
            </div>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
