import { useState, useEffect } from 'react';

interface WishlistItem {
  id: string;
  sessionId: string;
  villaId: string;
  villaSlug?: string;
  villaName?: string;
  createdAt: string;
}

export function useWishlist() {
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Load wishlist on mount
  useEffect(() => {
    loadWishlist();
  }, []);

  const loadWishlist = async () => {
    try {
      const response = await fetch('/api/wishlist');
      const data = await response.json();
      setWishlist(data.data || []);
    } catch (error) {
      console.error('Error loading wishlist:', error);
    } finally {
      setLoading(false);
    }
  };

  const addToWishlist = async (villaId: string, villaSlug?: string, villaName?: string) => {
    try {
      const response = await fetch('/api/wishlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ villaId, villaSlug, villaName }),
      });

      const data = await response.json();

      if (response.ok) {
        setWishlist((prev) => [data.data, ...prev]);
        return { success: true, data: data.data };
      } else if (response.status === 409) {
        // Already in wishlist
        return { success: false, error: 'Already in wishlist' };
      } else {
        return { success: false, error: data.error };
      }
    } catch (error) {
      console.error('Error adding to wishlist:', error);
      return { success: false, error: 'Failed to add to wishlist' };
    }
  };

  const removeFromWishlist = async (villaId: string) => {
    try {
      const response = await fetch(`/api/wishlist?villaId=${villaId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setWishlist((prev) => prev.filter((item) => item.villaId !== villaId));
        return { success: true };
      } else {
        const data = await response.json();
        return { success: false, error: data.error };
      }
    } catch (error) {
      console.error('Error removing from wishlist:', error);
      return { success: false, error: 'Failed to remove from wishlist' };
    }
  };

  const isInWishlist = (villaId: string) => {
    return wishlist.some((item) => item.villaId === villaId);
  };

  const toggleWishlist = async (villaId: string, villaSlug?: string, villaName?: string) => {
    if (isInWishlist(villaId)) {
      return await removeFromWishlist(villaId);
    } else {
      return await addToWishlist(villaId, villaSlug, villaName);
    }
  };

  return {
    wishlist,
    loading,
    addToWishlist,
    removeFromWishlist,
    isInWishlist,
    toggleWishlist,
    refresh: loadWishlist,
  };
}
