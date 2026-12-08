'use client';
import { useEffect } from 'react';

export default function ReactScanInit() {
  useEffect(() => {
    if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
      import('react-scan')
        .then(({ scan }) => {
          scan({
            enabled: true,
            log: true,
          });
          console.log('👀 [REACT-SCAN] Initialized successfully in development mode');
        })
        .catch((err) => {
          console.error('❌ [REACT-SCAN] Failed to load:', err);
        });
    }
  }, []);

  return null;
}
