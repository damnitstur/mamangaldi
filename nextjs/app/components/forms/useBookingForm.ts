'use client';

import { useRouter, usePathname } from 'next/navigation';

export function useBookingForm() {
  const router = useRouter();
  const pathname = usePathname();
  const locale = pathname?.split('/')[1] || 'id';

  const openBookingForm = (mode: 'villa-specific' | 'general' = 'general', villaSlug?: string) => {
    if (villaSlug) {
      router.push(`/booking?villa=${villaSlug}`);
    } else {
      router.push('/booking');
    }
  };

  const closeBookingForm = () => {
    // No-op for backward compatibility
  };

  return {
    isBookingFormOpen: false,
    bookingFormMode: 'general' as const,
    preselectedVilla: '',
    openBookingForm,
    closeBookingForm
  };
}