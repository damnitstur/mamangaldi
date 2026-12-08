import React, { useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import PublicLayout from '@/components/layouts/PublicLayout';
import BookingForm from '@/components/public/BookingForm/BookingForm';
import ErrorBoundary from '@/components/ErrorBoundary';
import { getPlatformFromUrl, getRedirectUrl } from '@/utils/platformRouter';

export default function BookingPage() {
  const { villaId } = useParams<{ villaId: string }>();
  const [searchParams] = useSearchParams();
  const ref = searchParams.get('ref');
  const targetPlatform = getPlatformFromUrl();

  useEffect(() => {
    if (targetPlatform === 'laravel' && villaId && ref) {
      console.log('🔀 Redirecting to Laravel booking form...');
      const laravelUrl = getRedirectUrl(villaId, ref, 'laravel');
      window.location.href = laravelUrl;
    }
  }, [targetPlatform, villaId, ref]);

  if (targetPlatform === 'laravel') {
    return (
      <PublicLayout>
        <div className='max-w-4xl mx-auto px-4 sm:px-6 lg:px-8'>
          <div className='bg-background rounded-lg shadow-lg overflow-hidden p-8'>
            <div className='text-center'>
              <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto'></div>
              <p className='mt-4 text-muted-foreground'>Mengalihkan ke booking form...</p>
            </div>
          </div>
        </div>
      </PublicLayout>
    );
  }

  console.log('=== BOOKING PAGE DEBUG (REACT) ===');
  console.log('Villa ID from params:', villaId);
  console.log('Ref from search params:', ref);
  console.log('Platform:', targetPlatform || 'react (default)');

  return (
    <PublicLayout>
      <ErrorBoundary>
        <BookingForm villaId={villaId} bookingRef={ref} />
      </ErrorBoundary>
    </PublicLayout>
  );
}
