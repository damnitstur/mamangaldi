import { useReducer, useEffect } from 'react';

// State and Action Types
interface VillaUIState {
  isWishlisted: boolean;
  showBookingForm: boolean;
  showGalleryDialog: boolean;
  showLightbox: boolean;
  lightboxIndex: number;
}

type VillaUIAction =
  | { type: 'TOGGLE_WISHLIST' }
  | { type: 'SET_WISHLIST_STATUS'; payload: boolean }
  | { type: 'SHOW_BOOKING_FORM' }
  | { type: 'HIDE_BOOKING_FORM' }
  | { type: 'SHOW_GALLERY_DIALOG' }
  | { type: 'HIDE_GALLERY_DIALOG' }
  | { type: 'SHOW_LIGHTBOX'; payload: number }
  | { type: 'HIDE_LIGHTBOX' }
  | { type: 'SET_LIGHTBOX_INDEX'; payload: number };

// Reducer
const villaUIReducer = (state: VillaUIState, action: VillaUIAction): VillaUIState => {
  switch (action.type) {
    case 'TOGGLE_WISHLIST':
      return { ...state, isWishlisted: !state.isWishlisted };
    case 'SET_WISHLIST_STATUS':
      return { ...state, isWishlisted: action.payload };
    case 'SHOW_BOOKING_FORM':
      return { ...state, showBookingForm: true };
    case 'HIDE_BOOKING_FORM':
      return { ...state, showBookingForm: false };
    case 'SHOW_GALLERY_DIALOG':
      return { ...state, showGalleryDialog: true };
    case 'HIDE_GALLERY_DIALOG':
      return { ...state, showGalleryDialog: false };
    case 'SHOW_LIGHTBOX':
      return { ...state, showLightbox: true, lightboxIndex: action.payload };
    case 'HIDE_LIGHTBOX':
      return { ...state, showLightbox: false };
    case 'SET_LIGHTBOX_INDEX':
      return { ...state, lightboxIndex: action.payload };
    default:
      return state;
  }
};

// Initial State
const initialUIState: VillaUIState = {
  isWishlisted: false,
  showBookingForm: false,
  showGalleryDialog: false,
  showLightbox: false,
  lightboxIndex: 0,
};

// Custom Hook
export const useVillaUIState = (villaId: string) => {
  const [state, dispatch] = useReducer(villaUIReducer, initialUIState);

  useEffect(() => {
    // Check wishlist status from local storage on mount
    const wishlist = JSON.parse(localStorage.getItem('wishlist') || '[]');
    if (wishlist.includes(villaId)) {
      dispatch({ type: 'SET_WISHLIST_STATUS', payload: true });
    }
  }, [villaId]);

  const handleToggleWishlist = () => {
    const wishlist = JSON.parse(localStorage.getItem('wishlist') || '[]');
    const newWishlist = state.isWishlisted
      ? wishlist.filter((id: string) => id !== villaId)
      : [...wishlist, villaId];
    localStorage.setItem('wishlist', JSON.stringify(newWishlist));
    dispatch({ type: 'TOGGLE_WISHLIST' });
    // Here you would also make an API call to sync the wishlist
  };

  return { state, dispatch, handleToggleWishlist };
};