import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { linkBookingsService } from '@/api/LinkBookingsService';
import { reservationApiClient } from '@/api/ReservationApiClient';
import { BookingLink, GenerateLinkRequest } from '@/types/booking-link';
import content from '@/data/generateBookingLinksContent.json';

export interface Villa {
  id: number;
  nama_villa: string;
  slug: string;
}

export interface SkippedVilla {
  property_id: number;
  villa_name?: string;
  reason: 'no_pricing' | 'not_available' | 'internal_error' | string;
  message?: string;
  conflicting_bookings?: Array<{
    layer?: 'reservation' | 'soft_hold' | 'booking_link';
    type?: string;
    booking_code: string;
    guest_name: string;
    checkin: string;
    checkout: string;
    status: string;
    expires_at?: string;
  }>;
}

export interface GenerateResult {
  created: number;
  updated: number;
  failed: number;
  links: BookingLink[];
  skipped?: SkippedVilla[];
}

export function useBookingLinksPage() {
  const navigate = useNavigate();

  // ── Standard tab state ─────────────────────────────────────────────
  const [selectedVillas, setSelectedVillas]   = useState<number[]>([]);
  const [whatsappNumber, setWhatsappNumber]   = useState('');
  const [isActive, setIsActive]               = useState(true);
  const [paymentGateway, setPaymentGateway]   = useState<'midtrans' | 'xendit' | 'default'>('default');
  const [generating, setGenerating]           = useState(false);
  const [generateError, setGenerateError]     = useState<string | null>(null);
  const [result, setResult]                   = useState<GenerateResult | null>(null);

  // ── Fixed pricing tab state ────────────────────────────────────────
  const [selectedVillaForPricing, setSelectedVillaForPricing] = useState<number | null>(null);
  const [selectedPricingForEdit, setSelectedPricingForEdit]   = useState<any>(null);
  const [selectedVillaForView, setSelectedVillaForView]       = useState<number | null>(null);
  const [selectedVillaData, setSelectedVillaData]             = useState<Villa | null>(null);
  const [selectedVillaLink, setSelectedVillaLink]             = useState<BookingLink | null>(null);
  const [pricingRecords, setPricingRecords]                   = useState<any[]>([]);
  const [pricingSuccess, setPricingSuccess]                   = useState<string | null>(null);
  const [actionError, setActionError]                         = useState<string | null>(null);
  const [defaultTab, setDefaultTab]                           = useState<'standard' | 'fixed'>('fixed');

  // ── TanStack: villa list ───────────────────────────────────────────
  const {
    data: villas = [],
    isLoading: loadingVillas,
    error: villasError,
  } = useQuery({
    queryKey: ['villas-for-booking-links'],
    queryFn: async (): Promise<Villa[]> => {
      const res = await reservationApiClient.getProperties();
      if (Array.isArray(res)) return res;
      if (res?.data?.items && Array.isArray(res.data.items)) return res.data.items;
      if (res?.data && Array.isArray(res.data)) return res.data;
      if (res?.items && Array.isArray(res.items)) return res.items;
      return [];
    },
  });

  // ── TanStack: pricing mutations ────────────────────────────────────
  const createPricingMutation = useMutation({
    mutationFn: async ({ linkId, data }: { linkId: number; data: any }) =>
      linkBookingsService.createBookingLinkPricing(linkId, data),
    onSuccess: async (_, { linkId }) => {
      await refreshPricingRecords(linkId);
      setPricingSuccess('Pricing berhasil dibuat');
      setSelectedVillaForPricing(null);
      setTimeout(() => setPricingSuccess(null), 5000);
    },
  });

  const updatePricingMutation = useMutation({
    mutationFn: async ({ linkId, pricingId, data }: { linkId: number; pricingId: number; data: any }) =>
      linkBookingsService.updateBookingLinkPricing(linkId, pricingId, data),
    onSuccess: async (_, { linkId }) => {
      await refreshPricingRecords(linkId);
      setPricingSuccess('Pricing berhasil diperbarui');
      setSelectedPricingForEdit(null);
      setTimeout(() => setPricingSuccess(null), 5000);
    },
  });

  const deletePricingMutation = useMutation({
    mutationFn: async ({ linkId, pricingId }: { linkId: number; pricingId: number }) =>
      linkBookingsService.deleteBookingLinkPricing(linkId, pricingId),
    onSuccess: async (_, { linkId }) => {
      await refreshPricingRecords(linkId);
      setPricingSuccess('Pricing berhasil dihapus');
      setTimeout(() => setPricingSuccess(null), 3000);
    },
  });

  // ── Derived state ──────────────────────────────────────────────────
  const pricingMutationError =
    createPricingMutation.error || updatePricingMutation.error || deletePricingMutation.error;
  const pricingError = pricingMutationError
    ? ((pricingMutationError as any)?.response?.data?.message ||
       (pricingMutationError as any)?.message ||
       'Terjadi kesalahan')
    : null;
  const creatingPricing = createPricingMutation.isPending || updatePricingMutation.isPending;
  const allSelected = villas.length > 0 && selectedVillas.length === villas.length;

  // ── Helpers ────────────────────────────────────────────────────────
  async function refreshPricingRecords(linkId: number) {
    if (!selectedVillaData) return;
    const allLinks = await linkBookingsService.getBookingLinks(1, 1000);
    const villaLinks = allLinks.data.filter((l) => l.property_id === selectedVillaData.id);
    const pricings = await linkBookingsService.getBookingLinkPricings(linkId);
    setPricingRecords(
      pricings.map((pricing) => ({
        ...pricing,
        bookingLink: villaLinks.find((l) => l.booking_link_pricing_id === pricing.id),
      }))
    );
  }

  // ── Standard tab handlers ──────────────────────────────────────────
  function handleVillaToggle(id: number) {
    setSelectedVillas((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  // id here refers to the unified property ID
  function handleSelectAll(checked: boolean) {
    setSelectedVillas(checked ? villas.map((v) => v.id) : []);
  }

  async function handleGenerate() {
    if (selectedVillas.length === 0) {
      setGenerateError(content.standardTab.validation.selectAtLeast);
      return;
    }
    if (whatsappNumber && !whatsappNumber.match(/^[0-9]{10,15}$/)) {
      setGenerateError(content.standardTab.validation.invalidWhatsApp);
      return;
    }
    try {
      setGenerating(true);
      setGenerateError(null);
      setResult(null);

      const payload: GenerateLinkRequest = {
        property_ids: selectedVillas,
        whatsapp_number: whatsappNumber || undefined,
        is_active: isActive,
        payment_gateway: paymentGateway !== 'default' ? paymentGateway : undefined,
      };

      const response = await linkBookingsService.generateMultipleLinks(payload);
      setResult(response);

      if ((response.skipped?.length ?? 0) === 0) {
        setSelectedVillas([]);
        setWhatsappNumber('');
        setIsActive(true);
        setPaymentGateway('default');
      }
    } catch (err) {
      setGenerateError((err as Error).message || content.standardTab.validation.failedGenerate);
    } finally {
      setGenerating(false);
    }
  }

  // ── Fixed pricing tab handlers ─────────────────────────────────────
  async function handleVillaViewChange(postId: string) {
    const villaId = parseInt(postId);
    setSelectedVillaForView(villaId);
    try {
      const villa = villas.find((v) => v.id === villaId);
      if (villa) setSelectedVillaData(villa);

      const allLinks = await linkBookingsService.getBookingLinks(1, 1000);
      const villaLinks = allLinks.data.filter((l) => l.property_id === villaId);
      const mainLink = villaLinks.find((l) => !l.booking_link_pricing_id);
      setSelectedVillaLink(mainLink || null);

      if (mainLink) {
        const pricings = await linkBookingsService.getBookingLinkPricings(mainLink.id);
        setPricingRecords(
          pricings.map((pricing) => ({
            ...pricing,
            bookingLink: villaLinks.find((l) => l.booking_link_pricing_id === pricing.id),
          }))
        );
      } else {
        setPricingRecords([]);
      }
    } catch (err) {
      console.error('Error fetching villa data:', err);
      setSelectedVillaData(null);
      setSelectedVillaLink(null);
      setPricingRecords([]);
    }
  }

  function handleEditLink() {
    if (selectedVillaLink) {
      navigate(`/admin/booking-links/${selectedVillaLink.id}/edit`);
    }
  }

  async function handleDeleteLink() {
    if (!selectedVillaLink) return;
    if (!confirm('Apakah anda yakin ingin menghapus booking link ini?')) return;
    try {
      await linkBookingsService.deleteBookingLink(selectedVillaLink.id);
      setPricingSuccess('Booking link berhasil dihapus');
      setSelectedVillaData(null);
      setSelectedVillaLink(null);
      setSelectedVillaForView(null);
      setPricingRecords([]);
      setTimeout(() => setPricingSuccess(null), 3000);
    } catch (err) {
      setActionError((err as Error).message || 'Gagal menghapus booking link');
    }
  }

  async function handleRegenerateToken() {
    if (!selectedVillaLink || !selectedVillaData) return;
    if (!confirm('Token lama akan tidak valid. Link yang sudah dibagikan perlu diperbarui. Lanjutkan?')) return;
    try {
      setActionError(null);
      await linkBookingsService.regenerateToken(selectedVillaLink.id, {
        property_id: selectedVillaData.id,
      });
      setPricingSuccess('Token berhasil diperbarui. Link baru sudah aktif.');
      await handleVillaViewChange(String(selectedVillaData.id));
      setTimeout(() => setPricingSuccess(null), 5000);
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'Gagal memperbarui token');
    }
  }

  function handleEditPricing(pricingId: number) {
    const pricing = pricingRecords.find((p) => p.id === pricingId);
    if (pricing) setSelectedPricingForEdit(pricing);
  }

  function handleDeletePricing(pricingId: number) {
    if (!selectedVillaLink) return;
    if (!confirm('Apakah anda yakin ingin menghapus pricing ini?')) return;
    deletePricingMutation.mutate({ linkId: selectedVillaLink.id, pricingId });
  }

  function handlePricingReady(pricingData: any) {
    if (!selectedVillaData || !selectedVillaLink) {
      createPricingMutation.reset();
      return;
    }

    const link = selectedVillaLink;
    const isEditing = !!selectedPricingForEdit;

    // Preserve capacity=0; only omit if truly absent
    const capacityValue =
      pricingData.capacity != null && pricingData.capacity !== ''
        ? Math.floor(Number(pricingData.capacity))
        : undefined;

    const payload = {
      checkin_date:      pricingData.checkin_date,
      checkout_date:     pricingData.checkout_date,
      fixed_total_price: pricingData.fixed_total_price,
      weekday_price:     pricingData.weekday_price,
      friday_price:      pricingData.friday_price,
      weekend_price:     pricingData.weekend_price,
      capacity:          capacityValue,
      note:              pricingData.note,
    };

    if (isEditing) {
      updatePricingMutation.mutate({
        linkId:    link.id,
        pricingId: selectedPricingForEdit.id,
        data:      payload,
      });
    } else {
      createPricingMutation.mutate({ linkId: link.id, data: payload });
    }
  }

  return {
    // Villa list
    villas,
    loadingVillas,
    villasError,

    // Standard tab
    selectedVillas,
    setSelectedVillas,
    whatsappNumber,
    setWhatsappNumber,
    isActive,
    setIsActive,
    paymentGateway,
    setPaymentGateway,
    generating,
    generateError,
    result,
    allSelected,
    handleVillaToggle,
    handleSelectAll,
    handleGenerate,

    // Fixed pricing tab
    selectedVillaForPricing,
    setSelectedVillaForPricing,
    selectedPricingForEdit,
    setSelectedPricingForEdit,
    selectedVillaForView,
    selectedVillaData,
    selectedVillaLink,
    pricingRecords,
    pricingSuccess,
    pricingError,
    actionError,
    creatingPricing,
    defaultTab,
    setDefaultTab,
    handleVillaViewChange,
    handleEditLink,
    handleDeleteLink,
    handleRegenerateToken,
    handleEditPricing,
    handleDeletePricing,
    handlePricingReady,
  };
}
