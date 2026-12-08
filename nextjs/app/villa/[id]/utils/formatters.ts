import { format } from 'date-fns';
import { id } from 'date-fns/locale';

export const formatCurrency = (amount: number | undefined | null, currency: string = 'IDR', showAskAdmin: boolean = false): string => {
  // Handle undefined, null, 0, or falsy values
  if (amount === undefined || amount === null || amount === 0 || !amount) {
    return showAskAdmin ? 'Ask Admin' : 'Rp 0';
  }
  
  const formatter = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  
  return formatter.format(amount);
};

export const formatPrice = (amount: number | undefined | null, showAskAdmin: boolean = true): string => {
  return formatCurrency(amount, 'IDR', showAskAdmin);
};

export const formatDate = (date: Date | string, formatStr: string = 'dd MMM yyyy'): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return format(dateObj, formatStr, { locale: id });
};

export const getImageUrl = (url: string, width?: number, height?: number): string => {
  if (!url) return '/images/fallback.webp';
  
  // Handle external URLs
  if (url.startsWith('http')) return url;
  
  // Handle relative URLs
  if (url.startsWith('/')) return url;
  
  // Handle image optimization with Cloudinary or similar
  if (process.env.NEXT_PUBLIC_IMAGE_CDN && width) {
    const cdnUrl = process.env.NEXT_PUBLIC_IMAGE_CDN;
    const dimensions = height ? `w_${width},h_${height},c_fill` : `w_${width}`;
    return `${cdnUrl}/${dimensions}/${url}`;
  }
  
  return `/api/images/${url}`;
};

export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    } else {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      return true;
    }
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
    return false;
  }
};

export const shareVilla = async (villa: any): Promise<void> => {
  const shareData = {
    title: villa.name || 'Villa',
    text: villa.description || 'Check out this amazing villa!',
    url: window.location.href,
  };

  try {
    if (navigator.share && navigator.canShare(shareData)) {
      await navigator.share(shareData);
    } else {
      // Fallback to clipboard
      await copyToClipboard(window.location.href);
      alert('Link copied to clipboard!');
    }
  } catch (error) {
    console.error('Failed to share:', error);
    // Fallback to clipboard
    await copyToClipboard(window.location.href);
    alert('Link copied to clipboard!');
  }
};