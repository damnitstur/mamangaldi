import { useState, useEffect, useRef } from 'react';

export interface GalleryImage {
    id?: string;
    imageUrl: string;
    image_url?: string;
    url?: string;
    category?: string;
    title?: string;
    altText?: string;
    featured?: boolean;
}

// Cache untuk menyimpan gallery images per villaId
const galleryCache = new Map<string, GalleryImage[]>();
const fetchingPromises = new Map<string, Promise<GalleryImage[]>>();

export function useGalleryImages(villaId: string | null) {
    const [images, setImages] = useState<GalleryImage[]>([]);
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
            setImages([]);
            return;
        }

        const villaIdStr = String(villaId);

        // Check if data is already in cache
        if (galleryCache.has(villaIdStr)) {
            setImages(galleryCache.get(villaIdStr) || []);
            return;
        }

        // Check if request is already in progress
        if (fetchingPromises.has(villaIdStr)) {
            const existingPromise = fetchingPromises.get(villaIdStr)!;
            setLoading(true);
            existingPromise
                .then((cachedImages) => {
                    if (isMountedRef.current) {
                        setImages(cachedImages);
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

        const fetchGallery = async (): Promise<GalleryImage[]> => {
            try {
                setLoading(true);
                setError(null);

                const response = await fetch(`/api/gallery?villa_id=${villaIdStr}&per_page=100`, {
                    headers: {
                        Accept: 'application/json',
                        'X-Requested-By': 'elhafz-frontend',
                    },
                });

                if (!response.ok) {
                    throw new Error(`Failed to fetch gallery: ${response.statusText}`);
                }

                const data = await response.json();
                const galleryImages = data.data || [];

                // Cache the result
                galleryCache.set(villaIdStr, galleryImages);

                if (isMountedRef.current) {
                    setImages(galleryImages);
                    setError(null);
                }

                return galleryImages;
            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : 'Failed to fetch gallery';
                console.error('Error fetching gallery:', err);

                if (isMountedRef.current) {
                    setError(errorMessage);
                    setImages([]);
                }

                throw err;
            } finally {
                if (isMountedRef.current) {
                    setLoading(false);
                }
                // Clean up the fetching promise
                fetchingPromises.delete(villaIdStr);
            }
        };

        // Store the promise to prevent duplicate requests
        const fetchPromise = fetchGallery();
        fetchingPromises.set(villaIdStr, fetchPromise);
    }, [villaId]);

    return { images, loading, error };
}
