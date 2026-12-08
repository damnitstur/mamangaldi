import { useEffect, useState } from 'react';

const MIDTRANS_SCRIPT_URL = 'https://app.sandbox.midtrans.com/snap/snap.js';
// Replace with your actual Midtrans Client Key
const MIDTRANS_CLIENT_KEY = import.meta.env.VITE_MIDTRANS_CLIENT_KEY || 'Mid-client-gUQoR_aR2114iQjg';

export function useMidtrans() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    // Check if script is already loaded
    if ((window as any).snap) {
      setIsLoaded(true);
      return;
    }

    // Check if script tag already exists but hasn't loaded yet
    let script = document.querySelector(`script[src="${MIDTRANS_SCRIPT_URL}"]`) as HTMLScriptElement;

    if (!script) {
      script = document.createElement('script');
      script.src = MIDTRANS_SCRIPT_URL;
      script.setAttribute('data-client-key', MIDTRANS_CLIENT_KEY);
      script.async = true;
      document.body.appendChild(script);
    }

    const handleLoad = () => setIsLoaded(true);
    const handleError = () => setError(true);

    script.addEventListener('load', handleLoad);
    script.addEventListener('error', handleError);

    return () => {
      script.removeEventListener('load', handleLoad);
      script.removeEventListener('error', handleError);
    };
  }, []);

  return { isLoaded, error };
}
