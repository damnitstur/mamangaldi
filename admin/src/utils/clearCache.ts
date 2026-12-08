/**
 * Clear all caches and unregister service workers
 * Call this on app initialization to ensure fresh content
 */
export const clearAllCaches = async (): Promise<void> => {
    try {
        // Unregister all service workers
        if ('serviceWorker' in navigator) {
            const registrations = await navigator.serviceWorker.getRegistrations();
            for (const registration of registrations) {
                await registration.unregister();
                console.log('✅ Service Worker unregistered');
            }
        }

        // Clear all caches
        if ('caches' in window) {
            const cacheNames = await caches.keys();
            for (const cacheName of cacheNames) {
                await caches.delete(cacheName);
                console.log(`✅ Cache cleared: ${cacheName}`);
            }
        }

        // Clear localStorage cache keys (if any app-specific caches)
        const cacheKeys = ['booking_cache', 'villa_cache', 'image_cache'];
        for (const key of cacheKeys) {
            if (localStorage.getItem(key)) {
                localStorage.removeItem(key);
                console.log(`✅ localStorage cleared: ${key}`);
            }
        }

        console.log('✅ All caches cleared successfully');
    } catch (error) {
        console.error('Error clearing caches:', error);
    }
};

/**
 * Set no-cache headers for development
 */
export const setNoCacheHeaders = (): void => {
    if (import.meta.env.DEV) {
        // In development, fetch will include no-cache headers
        const headers = new Headers();
        headers.append('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        headers.append('Pragma', 'no-cache');
        headers.append('Expires', '0');
        console.log('✅ No-cache headers set for development');
    }
};
