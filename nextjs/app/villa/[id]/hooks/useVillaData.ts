import { useState, useEffect } from 'react';
import { fetchPricing } from '@/app/lib/api';
import {
  VillaCalendar,
  VillaSpecsResponse,
  VillaCalendarResponse,
  ApiResponse,
} from '../types/villa';

export function useVillaData(villaId: string) {
  const [calendar, setCalendar] = useState<VillaCalendar | null>(null);
  const [specs, setSpecs] = useState<VillaSpecsResponse | null>(null); // Dipertahankan untuk compatibility type, tapi tidak di-fetch
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    if (!villaId) return;
    
    setLoading(true);
    setError(null);

    try {
      // Kita hanya butuh fetch pricing real-time jika ada, tidak perlu fetch specs lagi karena sudah dari SSR
      const pricingData = await fetchPricing({ id: villaId });
      
      if (pricingData && pricingData.data && pricingData.data.length > 0) {
        setCalendar(pricingData.data[0].pricing as any);
      }
    } catch (err: any) {
      setError(err.message || 'An unknown error occurred');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (villaId) {
      fetchData();
    }
  }, [villaId]);

  return { calendar, specs, loading, error, refetch: fetchData };
}
