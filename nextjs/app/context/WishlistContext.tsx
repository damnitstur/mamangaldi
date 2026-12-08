'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';

export interface WishlistVilla {
  id?: string | number;
  slug: string;
  name: string;
  thumbnail?: string;
  capacity?: number;
  bedrooms?: number;
  price?: number;
  locationArea?: string;
}

interface WishlistContextType {
  wishlist: WishlistVilla[];
  wishlistCount: number;
  isInWishlist: (slugOrId: string | number) => boolean;
  toggleWishlist: (villa: WishlistVilla) => void;
  removeFromWishlist: (slugOrId: string | number) => void;
  clearWishlist: () => void;
  isChatModalOpen: boolean;
  setIsChatModalOpen: (open: boolean) => void;
  openChatModal: () => void;
  closeChatModal: () => void;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

const STORAGE_KEY = 'elhafz_wishlist';

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [wishlist, setWishlist] = useState<WishlistVilla[]>([]);
  const [isChatModalOpen, setIsChatModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Load from localStorage on client mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setWishlist(parsed);
        }
      }
    } catch (e) {
      console.error('Error reading wishlist from localStorage:', e);
    }
    setMounted(true);
  }, []);

  // Save to localStorage whenever wishlist changes (after mounted)
  useEffect(() => {
    if (!mounted) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(wishlist));
    } catch (e) {
      console.error('Error saving wishlist to localStorage:', e);
    }
  }, [wishlist, mounted]);

  const isInWishlist = useCallback(
    (slugOrId: string | number) => {
      const target = String(slugOrId).toLowerCase();
      return wishlist.some(
        (item) =>
          item.slug.toLowerCase() === target || (item.id && String(item.id).toLowerCase() === target)
      );
    },
    [wishlist]
  );

  const toggleWishlist = useCallback(
    (villa: WishlistVilla) => {
      const targetSlug = villa.slug.toLowerCase();
      setWishlist((prev) => {
        const exists = prev.some((item) => item.slug.toLowerCase() === targetSlug);
        if (exists) {
          const filtered = prev.filter((item) => item.slug.toLowerCase() !== targetSlug);
          toast.info(`"${villa.name}" dihapus dari favorit`, {
            duration: 2500,
          });
          return filtered;
        } else {
          toast.success(`"${villa.name}" ditambahkan ke favorit`, {
            description: 'Klik Chat di menu atas untuk booking atau konsultasi via WhatsApp.',
            duration: 3000,
          });
          return [...prev, villa];
        }
      });
    },
    []
  );

  const removeFromWishlist = useCallback((slugOrId: string | number) => {
    const target = String(slugOrId).toLowerCase();
    setWishlist((prev) => {
      const itemToRemove = prev.find(
        (item) => item.slug.toLowerCase() === target || (item.id && String(item.id).toLowerCase() === target)
      );
      if (itemToRemove) {
        toast.info(`"${itemToRemove.name}" dihapus dari favorit`);
      }
      return prev.filter(
        (item) => item.slug.toLowerCase() !== target && (!item.id || String(item.id).toLowerCase() !== target)
      );
    });
  }, []);

  const clearWishlist = useCallback(() => {
    setWishlist([]);
    toast.info('Daftar favorit telah dikosongkan');
  }, []);

  const openChatModal = useCallback(() => setIsChatModalOpen(true), []);
  const closeChatModal = useCallback(() => setIsChatModalOpen(false), []);

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        wishlistCount: wishlist.length,
        isInWishlist,
        toggleWishlist,
        removeFromWishlist,
        clearWishlist,
        isChatModalOpen,
        setIsChatModalOpen,
        openChatModal,
        closeChatModal,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
}
