import { useState, useEffect, useRef } from 'react';

export interface VillaListing {
    id?: string;
    name?: string;
    capacity?: number;
    bedrooms?: number;
    bathrooms?: number;
    thumbnail?: string;
    media?: {
        thumbnail?: string;
        gallery?: string[];
        cover_image?: {
            image_url?: string;
        };
    };
}

// Cache untuk menyimpan villa listing per villaId
const listingCache = new Map<string, VillaListing>();
const fetchingListingPromises = new Map<string, Promise<VillaListing>>();

export function useVillaListing(villaId: string | null) {
    const [listing, setListing] = useState<VillaListing | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const isMountedRef = useRef(true);

    useEffect(() => {
        return () => {
            isMountedRef.current = false;
        };
    }, []);

    useEffect(() => {
        if (!villaId) {
            setListing(null);
            return;
        }

        const villaIdStr = String(villaId);

        // Check if data is already in cache
        if (listingCache.has(villaIdStr)) {
            setListing(listingCache.get(villaIdStr) || null);
            return;
        }

        // Check if request is already in progress
        if (fetchingListingPromises.has(villaIdStr)) {
            const existingPromise = fetchingListingPromises.get(villaIdStr)!;
            setLoading(true);
            existingPromise
                .then((cachedListing) => {
                    if (isMountedRef.current) {
                        setListing(cachedListing);
                        setLoading(false);
                    }
                })
                .catch((err) => {
                    if (isMountedRef.current) {
                        setError(err.message);
                        setLoading(false);
                    }
                });
            return;
        }

        const fetchListing = async (): Promise<VillaListing> => {
            try {
                setLoading(true);
                setError(null);

                const response = await fetch(`/api/villas/${villaIdStr}`, {
                    headers: {
                        Accept: 'application/json',
                        'X-Requested-By': 'elhafz-frontend',
                    },
                });

                if (!response.ok) {
                    throw new Error(`Failed to fetch listing: ${response.statusText}`);
                }

                const data = await response.json();

                // Cache the result
                listingCache.set(villaIdStr, data);

                if (isMountedRef.current) {
                    setListing(data);
                    setError(null);
                }

                return data;
            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : 'Failed to fetch listing';
                console.error('Error fetching listing:', err);

                if (isMountedRef.current) {
                    setError(errorMessage);
                    setListing(null);
                }

                throw err;
            } finally {
                if (isMountedRef.current) {
                    setLoading(false);
                }
                // Clean up the fetching promise
                fetchingListingPromises.delete(villaIdStr);
            }
        };

        // Store the promise to prevent duplicate requests
        const fetchPromise = fetchListing();
        fetchingListingPromises.set(villaIdStr, fetchPromise);
    }, [villaId]);

    return { listing, loading, error };
}
