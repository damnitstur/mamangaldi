import { useState } from 'react';

/**
 * Simple toast implementation
 * This is a minimal implementation for the Invoice components
 * For production, consider using a full-featured toast library like react-hot-toast or sonner
 */

// Standalone toast function for non-hook usage
export function toast({ variant = 'default', title, description, duration = 3000 }) {
  const message = `${title || ''}: ${description || ''}`;

  if (variant === 'destructive') {
    console.error(message);
    // Optionally show alert for errors in development
    if (process.env.NODE_ENV === 'development') {
      // alert(message); // Uncomment if you want alerts
    }
  } else {
    console.log(message);
  }
}

/**
 * Toast hook for React components
 */
export function useToast() {
  const [toasts, setToasts] = useState([]);

  const toastFn = ({ variant = 'default', title, description, duration = 3000 }) => {
    // Use standalone toast function
    toast({ variant, title, description, duration });

    // Store toast for potential future UI implementation
    const id = Date.now();
    const newToast = { id, variant, title, description, duration };
    setToasts(prev => [...prev, newToast]);

    // Auto-remove after duration
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, duration);
  };

  return {
    toast: toastFn,
    toasts,
  };
}
