import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { linkBookingsService } from '@/api/LinkBookingsService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PriceInput } from '@/components/PriceInput';
import { AlertCircle, CheckCircle2, TrendingDown, Loader2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import texts from '@/config/calc-texts.json';

interface FixedPricingCalculatorProps {
    bookingLinkId?: number | null;
    /** property_id of the villa — used for early availability check before price input */
    propertyId?: number | null;
    onPricingReady?: (pricing: PricingData) => void;
    initialData?: Partial<PricingData>;
}

interface PricingData {
    checkin_date: string;
    checkout_date: string;
    fixed_total_price: number;
    weekday_price: number;
    friday_price: number;
    weekend_price: number;
    capacity?: number;
    note?: string;
    payment_gateway: 'midtrans' | 'xendit' | 'manual' | '';  // required; must be explicitly chosen
}

interface Suggestion {
    weekday_price: number;
    friday_price: number;
    weekend_price: number;
    weekday_subtotal: number;
    friday_subtotal: number;
    weekend_subtotal: number;
    total: number;
    weekday_count: number;
    friday_count: number;
    weekend_count: number;
}

interface DateBreakdown {
    date: string;
    day_name: string;
    day_type: 'weekday' | 'friday' | 'weekend';
}

interface ConflictingBooking {
    layer?: 'reservation' | 'soft_hold' | 'booking_link';
    type: 'pending' | 'approved' | 'block' | 'hold' | 'link_pricing' | string;
    booking_code: string;
    guest_name: string;
    checkin: string;
    checkout: string;
    status?: string;
    expires_at?: string;
}

// Helper function to format date to YYYY-MM-DD
const formatDateForApi = (dateString: string): string => {
    if (!dateString) return '';
    // If it's already in YYYY-MM-DD format, return as-is
    if (dateString.match(/^\d{4}-\d{2}-\d{2}$/)) {
        return dateString;
    }
    // If it has timezone (ISO format), strip it
    if (dateString.includes('T')) {
        return dateString.split('T')[0];
    }
    return dateString;
};

export default function FixedPricingCalculator({
    bookingLinkId,
    propertyId,
    onPricingReady,
    initialData,
}: FixedPricingCalculatorProps) {
    // localStorage key untuk persist form state (hanya untuk mode create)
    const STORAGE_KEY = `fixed-pricing-calculator-${bookingLinkId || 'new'}`;
    const isEditMode = !!initialData;

    // Load initial data - untuk edit mode gunakan initialData, untuk create mode gunakan localStorage
    const loadFormData = (): PricingData => {
        // Jika edit mode, selalu gunakan initialData
        if (isEditMode) {
            return {
                checkin_date: formatDateForApi(initialData?.checkin_date || ''),
                checkout_date: formatDateForApi(initialData?.checkout_date || ''),
                fixed_total_price: Math.floor(initialData?.fixed_total_price || 0),
                weekday_price: Math.floor(initialData?.weekday_price || 0),
                friday_price: Math.floor(initialData?.friday_price || 0),
                weekend_price: Math.floor(initialData?.weekend_price || 0),
                capacity: initialData?.capacity ? Math.floor(initialData.capacity) : undefined,
                note: initialData?.note,
                // In edit mode, gateway is frozen from the original offer — not editable
                payment_gateway: (initialData as any)?.payment_gateway || '',
            };
        }

        // Mode create: gunakan localStorage jika ada
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                // Format ulang tanggal saat load dari localStorage
                return {
                    ...parsed,
                    checkin_date: formatDateForApi(parsed.checkin_date || ''),
                    checkout_date: formatDateForApi(parsed.checkout_date || ''),
                    fixed_total_price: Math.floor(parsed.fixed_total_price || 0),
                    weekday_price: Math.floor(parsed.weekday_price || 0),
                    friday_price: Math.floor(parsed.friday_price || 0),
                    weekend_price: Math.floor(parsed.weekend_price || 0),
                    capacity: parsed.capacity ? Math.floor(parsed.capacity) : undefined,
                };
            }
        } catch (e) {
            console.error('Error loading from localStorage:', e);
        }

        return {
            checkin_date: '',
            checkout_date: '',
            fixed_total_price: 0,
            weekday_price: 0,
            friday_price: 0,
            weekend_price: 0,
            capacity: undefined,
            note: '',
            payment_gateway: '',
        };
    };

    const [formData, setFormData] = useState<PricingData>(loadFormData());
    const [hasUserCustomizedPrices, setHasUserCustomizedPrices] = useState(isEditMode);
    const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
    const [breakdown, setBreakdown] = useState<DateBreakdown[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [conflictingBookings, setConflictingBookings] = useState<ConflictingBooking[]>([]);

    // ── Early availability check ────────────────────────────────────────────
    type AvailStatus = 'idle' | 'checking' | 'available' | 'unavailable';
    const [availStatus, setAvailStatus] = useState<AvailStatus>('idle');
    const [earlyConflicts, setEarlyConflicts] = useState<ConflictingBooking[]>([]);
    const availCheckTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Save form data to localStorage whenever it changes (hanya untuk mode create)
    useEffect(() => {
        if (isEditMode) return;
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(formData));
        } catch (e) {
            console.error('Error saving to localStorage:', e);
        }
    }, [formData, STORAGE_KEY, isEditMode]);

    // ── Early availability check — fires when both dates are set ────────────
    useEffect(() => {
        const { checkin_date, checkout_date } = formData;

        // In edit mode, dates are fixed — skip check
        if (isEditMode) return;

        // Reset when dates are cleared
        if (!checkin_date || !checkout_date) {
            setAvailStatus('idle');
            setEarlyConflicts([]);
            return;
        }

        // Debounce to avoid a check on every keystroke
        if (availCheckTimer.current) clearTimeout(availCheckTimer.current);
        availCheckTimer.current = setTimeout(async () => {
            setAvailStatus('checking');
            setEarlyConflicts([]);
            try {
                const result = await linkBookingsService.checkAvailability({
                    villa_id: propertyId ?? undefined,
                    checkin_date,
                    checkout_date,
                });

                if (result.available) {
                    setAvailStatus('available');
                } else {
                    setAvailStatus('unavailable');
                    // Map conflict data to our local shape
                    const mapped: ConflictingBooking[] = (result.conflicting_bookings ?? []).map((b) => ({
                        layer: b.layer,
                        type: b.type ?? ((b as any).status === 'confirmed' || (b as any).status === 'approved' ? 'approved' : 'pending'),
                        booking_code: b.booking_code,
                        guest_name: b.guest_name,
                        checkin: b.checkin,
                        checkout: b.checkout,
                        status: b.status,
                        expires_at: b.expires_at,
                    }));
                    setEarlyConflicts(mapped);
                }
            } catch {
                // Network error — don't block the form, let backend validate on submit
                setAvailStatus('idle');
            }
        }, 600);

        return () => {
            if (availCheckTimer.current) clearTimeout(availCheckTimer.current);
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [formData.checkin_date, formData.checkout_date, propertyId]);

    // Dates are blocked when explicitly unavailable
    const datesUnavailable = availStatus === 'unavailable';

    // Calculate smart suggestion when dates or total price changes
    const calculateSuggestion = useCallback(async () => {
        if (!formData.checkin_date || !formData.checkout_date || formData.fixed_total_price <= 0) {
            setSuggestion(null);
            setBreakdown([]);
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const response = await linkBookingsService.calculatePricingSuggestion(
                bookingLinkId,
                {
                    checkin_date: formatDateForApi(formData.checkin_date),
                    checkout_date: formatDateForApi(formData.checkout_date),
                    fixed_total_price: formData.fixed_total_price,
                }
            );

            if (response.success) {
                setSuggestion(response.data.suggestion);
                setBreakdown(response.data.breakdown);

                // Auto-fill prices from suggestion ONLY if user hasn't manually customized them
                if (!hasUserCustomizedPrices) {
                    setFormData(prev => ({
                        ...prev,
                        // Set price to 0 for day types that don't exist in the range
                        weekday_price: response.data.suggestion.weekday_count > 0 ? Math.floor(response.data.suggestion.weekday_price) : 0,
                        friday_price: response.data.suggestion.friday_count > 0 ? Math.floor(response.data.suggestion.friday_price) : 0,
                        weekend_price: response.data.suggestion.weekend_count > 0 ? Math.floor(response.data.suggestion.weekend_price) : 0,
                    }));
                }
            }
        } catch (err: any) {
        setError(texts.errors.failedToCalculate);
        } finally {
            setLoading(false);
        }
    }, [formData.checkin_date, formData.checkout_date, formData.fixed_total_price, bookingLinkId, hasUserCustomizedPrices]);

    // Debounced calculation
    useEffect(() => {
        const timer = setTimeout(() => {
            calculateSuggestion();
        }, 500);

        return () => clearTimeout(timer);
    }, [calculateSuggestion]);

    const handleInputChange = (field: keyof PricingData, value: any) => {
        setFormData(prev => ({
            ...prev,
            [field]: field === 'fixed_total_price' || field === 'weekday_price' ||
                field === 'friday_price' || field === 'weekend_price' ||
                field === 'capacity'
                ? Number(value) || 0
                : value,
        }));

        // Track user price customization
        if (field === 'weekday_price' || field === 'friday_price' || field === 'weekend_price') {
            setHasUserCustomizedPrices(true);
        }
        // Reset customization flag when dates or total price changes (allow new suggestion to auto-fill)
        // ⚠ In edit mode: never reset — dates are fixed and price changes must not clobber manual prices
        if (!isEditMode && (field === 'checkin_date' || field === 'checkout_date' || field === 'fixed_total_price')) {
            setHasUserCustomizedPrices(false);
        }

        // Clear field error when user starts typing
        if (errors[field]) {
            setErrors(prev => {
                const { [field]: _, ...rest } = prev;
                return rest;
            });
        }
    };

    const validateForm = (): boolean => {
        const newErrors: Record<string, string> = {};

        if (!formData.checkin_date) newErrors.checkin_date = texts.errors.checkinDateRequired;
        if (!formData.checkout_date) newErrors.checkout_date = texts.errors.checkoutDateRequired;
        if (formData.fixed_total_price <= 0) newErrors.fixed_total_price = texts.errors.totalPriceGreaterThanZero;
        // Payment gateway is required for new offers. In edit mode, it's already frozen.
        if (!isEditMode && !formData.payment_gateway) {
            newErrors.payment_gateway = 'Payment gateway wajib dipilih.';
        }

        if (suggestion) {
            if (formData.weekday_price < 0) newErrors.weekday_price = texts.errors.weekdayPricePositive;
            if (formData.friday_price < 0) newErrors.friday_price = texts.errors.fridayPricePositive;
            if (formData.weekend_price < 0) newErrors.weekend_price = texts.errors.weekendPricePositive;

            if (suggestion.weekday_count > 0 && formData.weekday_price <= 0) newErrors.weekday_price = texts.errors.weekdayPriceRequired;
            if (suggestion.friday_count > 0 && formData.friday_price <= 0) newErrors.friday_price = texts.errors.fridayPriceRequired;
            if (suggestion.weekend_count > 0 && formData.weekend_price <= 0) newErrors.weekend_price = texts.errors.weekendPriceRequired;

            if (formData.friday_price > 0 && formData.weekday_price > 0 && formData.friday_price < formData.weekday_price) newErrors.friday_price = texts.errors.fridayPriceHigher;
            if (formData.weekend_price > 0 && formData.friday_price > 0 && formData.weekend_price < formData.friday_price) newErrors.weekend_price = texts.errors.weekendPriceHigher;
            if (formData.weekend_price > 0 && formData.weekday_price > 0 && formData.friday_price === 0 && formData.weekend_price < formData.weekday_price) newErrors.weekend_price = texts.errors.weekendPriceHigher;

            if (Object.keys(newErrors).length === 0 && hasUserCustomizedPrices) {
                const calculatedSubtotal = Math.round(
                    (formData.weekday_price * suggestion.weekday_count) +
                    (formData.friday_price * suggestion.friday_count) +
                    (formData.weekend_price * suggestion.weekend_count)
                );
                if (calculatedSubtotal !== formData.fixed_total_price) {
                    newErrors.total = `${texts.errors.dailyTotalMismatch}: Rp ${calculatedSubtotal.toLocaleString('id-ID')} vs Rp ${formData.fixed_total_price.toLocaleString('id-ID')}`;
                }
            }
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = () => {
        if (!validateForm()) {
            // Log validation errors for debugging
            console.error('Validation errors:', errors);
        setError(texts.errors.fixHighlightedErrors);
            return;
        }

        if (onPricingReady) {
            // Format dates and ensure prices are integers before submitting
            onPricingReady({
                ...formData,
                checkin_date: formatDateForApi(formData.checkin_date),
                checkout_date: formatDateForApi(formData.checkout_date),
                fixed_total_price: Math.floor(formData.fixed_total_price),
                weekday_price: Math.floor(formData.weekday_price),
                friday_price: Math.floor(formData.friday_price),
                weekend_price: Math.floor(formData.weekend_price),
                capacity: formData.capacity ? Math.floor(formData.capacity) : undefined,
                payment_gateway: formData.payment_gateway,
            });
        }
    };

    const handleResetSuggestion = () => {
        if (suggestion) {
            setFormData(prev => ({
                ...prev,
                // Set price to 0 for day types that don't exist in the range
                weekday_price: suggestion.weekday_count > 0 ? Math.floor(suggestion.weekday_price) : 0,
                friday_price: suggestion.friday_count > 0 ? Math.floor(suggestion.friday_price) : 0,
                weekend_price: suggestion.weekend_count > 0 ? Math.floor(suggestion.weekend_price) : 0,
            }));
            setErrors({});
            setError(null);
        }
    };

    // Calculate current daily total using subtotals from backend to avoid floating point precision loss
    const weekdayCount = suggestion?.weekday_count || 0;
    const fridayCount = suggestion?.friday_count || 0;
    const weekendCount = suggestion?.weekend_count || 0;

    // Use subtotals from backend instead of recalculating to ensure exact total
    const currentDaily = suggestion
        ? (suggestion.weekday_subtotal + suggestion.friday_subtotal + suggestion.weekend_subtotal)
        : 0;

    const dailyTotalMatches = currentDaily === formData.fixed_total_price && formData.fixed_total_price > 0;
    const dailyDifference = currentDaily - formData.fixed_total_price;

    return (
        <div className="space-y-6 bg-card border border-border rounded-lg p-6">
            <div>
                <h3 className="text-lg font-semibold mb-4">{texts.title}</h3>
                <p className="text-sm text-muted-foreground">{texts.description}</p>
            </div>

            {error && (
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            {/* ── Early Availability Status (below date inputs) ──────────────── */}
            {!isEditMode && formData.checkin_date && formData.checkout_date && (
                <div className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm border ${
                    availStatus === 'checking'   ? 'bg-muted border-border text-muted-foreground' :
                    availStatus === 'available'  ? 'bg-primary/5 border-primary/20 text-primary' :
                    availStatus === 'unavailable'? 'bg-destructive/10 border-destructive/20 text-destructive' :
                    'hidden'
                }`}>
                    {availStatus === 'checking' && (<><Loader2 className="w-4 h-4 animate-spin" /> {texts.availability.checking}</>)}
                    {availStatus === 'available' && (<><CheckCircle2 className="w-4 h-4 text-primary" /> {texts.availability.available}</>)}
                    {availStatus === 'unavailable' && (<><AlertCircle className="w-4 h-4 text-destructive" /> {texts.availability.unavailable}</>)}
                </div>
            )}

            {/* ── Early Conflict Details ─────────────────────────────────────── */}
            {datesUnavailable && earlyConflicts.length > 0 && (
                <Alert variant="destructive" className="space-y-3">
                    <AlertTitle>{texts.conflict.title}</AlertTitle>
                    <div className="space-y-2">
                        {earlyConflicts.map((booking, idx) => {
                            let badgeVariant: 'default' | 'secondary' | 'destructive' | 'outline' = 'outline';
                            let badgeLabel = booking.type;
                            let desc = 'Bentrok jadwal';

                            if (booking.layer === 'reservation') {
                                badgeVariant = booking.type === 'approved' ? 'default' : (booking.type === 'block' ? 'secondary' : 'outline');
                                badgeLabel = booking.type === 'approved' ? 'Confirmed' : (booking.type === 'block' ? 'Blocked' : 'Pending');
                                desc = 'Booking Final';
                            } else if (booking.layer === 'soft_hold') {
                                badgeVariant = 'secondary';
                                badgeLabel = 'Soft Hold';
                                desc = booking.expires_at ? `Hold s.d. ${new Date(booking.expires_at).toLocaleTimeString('id-ID', {hour: '2-digit', minute: '2-digit'})}` : 'Soft Hold';
                            } else if (booking.layer === 'booking_link') {
                                badgeVariant = 'destructive';
                                badgeLabel = 'Link Aktif';
                                desc = 'Pricing Link Overlap';
                            } else {
                                // Fallback for old API response
                                badgeVariant = booking.type === 'pending' ? 'outline' : 'default';
                                badgeLabel = booking.type === 'pending' ? texts.conflict.pending : texts.conflict.approved;
                            }

                            return (
                                <div key={idx} className="bg-card border rounded p-2 text-xs">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-medium text-primary">{booking.booking_code}</p>
                                            <p className="text-foreground">{booking.guest_name}</p>
                                            <p className="text-muted-foreground mt-0.5 text-[10px]">{desc}</p>
                                        </div>
                                        <Badge variant={badgeVariant}>
                                            {badgeLabel}
                                        </Badge>
                                    </div>
                                    <p className="text-muted-foreground mt-1">{booking.checkin} – {booking.checkout}</p>
                                </div>
                            );
                        })}
                    </div>
                </Alert>
            )}

            {/* Conflicting Bookings Alert (from submit — kept for backward compat) */}
            {conflictingBookings.length > 0 && (
                <Alert variant="destructive" className="space-y-3">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Tanggal Bentrok dengan Bookings Existing</AlertTitle>
                    <AlertDescription>{texts.conflict.description}</AlertDescription>
                    
                    <div className="space-y-2 mt-2">
                        {conflictingBookings.map((booking, idx) => (
                            <div key={idx} className="bg-card border rounded p-2 text-xs">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <p className="font-medium text-primary">{booking.booking_code}</p>
                                        <p className="text-foreground">{booking.guest_name}</p>
                                    </div>
                                    <Badge variant={booking.type === 'pending' ? 'outline' : 'default'}>
                                        {booking.type === 'pending' ? texts.conflict.pending : texts.conflict.approved}
                                    </Badge>
                                </div>
                                <p className="text-muted-foreground mt-1">
                                    {booking.checkin} - {booking.checkout}
                                </p>
                            </div>
                        ))}
                    </div>
                </Alert>
            )}

            {/* Date & Price Inputs */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                    <label className="block text-sm font-medium mb-2">{texts.form.checkinDate}</label>
                    <Input
                        type="date"
                        value={formData.checkin_date}
                        onChange={(e) => handleInputChange('checkin_date', e.target.value)}
                        className={errors.checkin_date ? 'border-red-500' : ''}
                    />
                    {errors.checkin_date && (
                        <p className="text-destructive text-xs mt-1">{errors.checkin_date}</p>
                    )}
                </div>

                <div>
                    <label className="block text-sm font-medium mb-2">{texts.form.checkoutDate}</label>
                    <Input
                        type="date"
                        value={formData.checkout_date}
                        onChange={(e) => handleInputChange('checkout_date', e.target.value)}
                        className={errors.checkout_date ? 'border-red-500' : ''}
                    />
                    {errors.checkout_date && (
                        <p className="text-destructive text-xs mt-1">{errors.checkout_date}</p>
                    )}
                </div>

                <div>
                    <label className="block text-sm font-medium mb-2">{texts.form.totalFixedPrice}</label>
                    <PriceInput
                        value={formData.fixed_total_price || 0}
                        onChange={(val) => handleInputChange('fixed_total_price', val)}
                        placeholder="0"
                        error={errors.fixed_total_price}
                    />
                    {errors.fixed_total_price && (
                        <p className="text-destructive text-xs mt-1">{errors.fixed_total_price}</p>
                    )}
                </div>
            </div>

            {/* Optional Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium mb-2">{texts.form.capacity}</label>
                    <Input
                        type="number"
                        value={formData.capacity || ''}
                        onChange={(e) => handleInputChange('capacity', e.target.value)}
                        placeholder={texts.form.capacityPlaceholder}
                        min="1"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium mb-2">{texts.form.note}</label>
                    <Input
                        type="text"
                        value={formData.note || ''}
                        onChange={(e) => handleInputChange('note', e.target.value)}
                        placeholder={texts.form.notePlaceholder}
                        maxLength={255}
                    />
                </div>

                {/* ── Payment Gateway (required, explicitly chosen) ── */}
                <div>
                    <label className="block text-sm font-medium mb-2">
                        Payment Gateway <span className="text-destructive">*</span>
                    </label>
                    {isEditMode ? (
                        // In edit mode, gateway is frozen — display only
                        <div className="flex items-center gap-2">
                            <span className="inline-flex items-center px-3 py-1.5 rounded-md border bg-muted text-sm font-medium capitalize">
                                {formData.payment_gateway === 'manual'
                                    ? '🏦 Transfer Bank Manual'
                                    : formData.payment_gateway || '—'}
                            </span>
                            <span className="text-xs text-muted-foreground">
                                Gateway dikunci saat offer dibuat, tidak bisa diubah.
                            </span>
                        </div>
                    ) : (
                        // In create mode, admin must explicitly choose
                        <div className="flex flex-wrap gap-3">
                            {([
                                { value: 'midtrans', label: '💳 Midtrans' },
                                { value: 'xendit',   label: '💳 Xendit' },
                                { value: 'manual',   label: '🏦 Transfer Bank' },
                            ] as const).map(({ value: gw, label }) => (
                                <label
                                    key={gw}
                                    className={`flex items-center gap-2 px-4 py-2 rounded-md border cursor-pointer transition-colors select-none
                                        ${formData.payment_gateway === gw
                                            ? 'border-primary bg-primary/5 text-primary font-medium'
                                            : 'border-border hover:border-primary/40 text-muted-foreground'
                                        }`}
                                >
                                    <input
                                        type="radio"
                                        name="payment_gateway"
                                        value={gw}
                                        checked={formData.payment_gateway === gw}
                                        onChange={() => handleInputChange('payment_gateway', gw)}
                                        className="accent-primary"
                                    />
                                    <span>{label}</span>
                                </label>
                            ))}
                        </div>
                    )}
                    {errors.payment_gateway && (
                        <p className="text-destructive text-xs mt-1">{errors.payment_gateway}</p>
                    )}
                </div>
            </div>

            {/* Smart Suggestion & Daily Breakdown — blocked when dates unavailable */}
            {suggestion && breakdown.length > 0 && !datesUnavailable && (
                <>
                    {/* Summary */}
                    <div className="bg-secondary border border-border rounded-lg p-4">
                        <p className="text-sm font-medium text-secondary-foreground mb-2">{texts.summary.title}</p>
                        <div className="grid grid-cols-3 gap-4 text-sm">
                            <div>
                                <p className="text-foreground font-medium">{suggestion.weekday_count} {texts.summary.weekdaysLabel}</p>
                                <p className="text-muted-foreground text-xs">
                                    Rp {(suggestion.weekday_price * suggestion.weekday_count).toLocaleString('id-ID')}
                                </p>
                            </div>
                            <div>
                                <p className="text-foreground font-medium">{suggestion.friday_count} {texts.summary.fridaysLabel}</p>
                                <p className="text-muted-foreground text-xs">
                                    Rp {(suggestion.friday_price * suggestion.friday_count).toLocaleString('id-ID')}
                                </p>
                            </div>
                            <div>
                                <p className="text-foreground font-medium">{suggestion.weekend_count} {texts.summary.weekendsLabel}</p>
                                <p className="text-muted-foreground text-xs">
                                    Rp {(suggestion.weekend_price * suggestion.weekend_count).toLocaleString('id-ID')}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Price Inputs */}
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <label className="block text-sm font-medium">{texts.pricing.dailyPrices}</label>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleResetSuggestion}
                            >
                                {texts.pricing.resetToSuggestion}
                            </Button>
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                            <div>
                                <label className="block text-xs font-medium text-muted-foreground mb-1">{texts.pricing.weekdayPriceLabel}</label>
                                <PriceInput
                                    value={formData.weekday_price || 0}
                                    onChange={(val) => handleInputChange('weekday_price', val)}
                                    placeholder="0"
                                    error={errors.weekday_price}
                                />
                                {errors.weekday_price && (
                                    <p className="text-destructive text-xs mt-1">{errors.weekday_price}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-muted-foreground mb-1">{texts.pricing.fridayPriceLabel}</label>
                                <PriceInput
                                    value={formData.friday_price || 0}
                                    onChange={(val) => handleInputChange('friday_price', val)}
                                    placeholder="0"
                                    error={errors.friday_price}
                                />
                                {errors.friday_price && (
                                    <p className="text-destructive text-xs mt-1">{errors.friday_price}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-muted-foreground mb-1">{texts.pricing.weekendPriceLabel}</label>
                                <PriceInput
                                    value={formData.weekend_price || 0}
                                    onChange={(val) => handleInputChange('weekend_price', val)}
                                    placeholder="0"
                                    error={errors.weekend_price}
                                />
                                {errors.weekend_price && (
                                    <p className="text-destructive text-xs mt-1">{errors.weekend_price}</p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Total Validation */}
                    {errors.total && (
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{errors.total}</AlertDescription>
                        </Alert>
                    )}

                    <div
                        className={`rounded-lg p-3 flex items-start gap-2 text-sm ${dailyTotalMatches
                            ? 'bg-primary/5 border border-primary/20'
                            : 'bg-destructive/10 border border-destructive/20'
                            }`}
                    >
                        {dailyTotalMatches ? (
                            <CheckCircle2 className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                        ) : (
                            <TrendingDown className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
                        )}
                        <div className={dailyTotalMatches ? 'text-primary' : 'text-destructive'}>
                            <p className="font-medium">
                                {texts.pricing.dailyTotal}: Rp {currentDaily.toLocaleString('id-ID')}
                            </p>
                            {!dailyTotalMatches && (
                                <p className="text-xs mt-1 text-destructive">
                                    Rp {Math.abs(dailyDifference).toLocaleString('id-ID')} {dailyDifference > 0
                                        ? texts.messages.moreThanFixedPrice
                                        : texts.messages.lessThanFixedPrice}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Date Breakdown Table */}
                    <div>
                        <p className="text-sm font-medium mb-2">{texts.breakdown.title}</p>
                        <div className="max-h-64 overflow-y-auto border border-border rounded-lg">
                            <Table>
                                <TableHeader className="bg-muted sticky top-0">
                                    <TableRow>
                                        <TableHead>{texts.breakdown.dateColumn}</TableHead>
                                        <TableHead>{texts.breakdown.dayColumn}</TableHead>
                                        <TableHead>{texts.breakdown.typeColumn}</TableHead>
                                        <TableHead className="text-right">{texts.breakdown.priceColumn}</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {breakdown.map((day, idx) => (
                                        <TableRow key={idx}>
                                            <TableCell>{day.date}</TableCell>
                                            <TableCell>{day.day_name}</TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant={day.day_type === 'weekday'
                                                        ? 'secondary'
                                                        : day.day_type === 'friday'
                                                            ? 'outline'
                                                            : 'default'
                                                        }
                                                >
                                                    {day.day_type === 'weekday'
                                                        ? texts.dayType.weekday
                                                        : day.day_type === 'friday'
                                                            ? texts.dayType.friday
                                                            : texts.dayType.weekend}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                Rp{' '}
                                                {(day.day_type === 'weekday'
                                                    ? formData.weekday_price
                                                    : day.day_type === 'friday'
                                                        ? formData.friday_price
                                                        : formData.weekend_price
                                                ).toLocaleString('id-ID')}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </div>

                    {/* Legend */}
                    <div className="bg-muted/50 rounded-lg p-3 text-xs space-y-1">
                        <p className="font-medium text-muted-foreground">{texts.rules.title}</p>
                        <p>{texts.rules.rule1}</p>
                        <p>{texts.rules.rule2}</p>
                        <p>{texts.rules.rule3}</p>
                    </div>
                </>
            )}

            {/* Action Buttons */}
            <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => {
                    setFormData({
                        checkin_date: '',
                        checkout_date: '',
                        fixed_total_price: 0,
                        weekday_price: 0,
                        friday_price: 0,
                        weekend_price: 0,
                        capacity: undefined,
                        note: '',
                        payment_gateway: '',  // cleared on reset — admin must re-select
                    });
                    setHasUserCustomizedPrices(false);
                }}>
                    {texts.actions.clear}
                </Button>
                <Button
                    onClick={handleSubmit}
                    disabled={!dailyTotalMatches || formData.fixed_total_price <= 0 || loading || datesUnavailable || availStatus === 'checking'}
                    className="gap-2"
                >
                    {loading ? texts.actions.calculating : texts.actions.createPricing}
                </Button>
            </div>
        </div>
    );
}
