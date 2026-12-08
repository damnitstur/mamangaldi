/**
 * Platform Router Utility
 * Smart routing between Laravel and React booking forms
 * 
 * Detects which platform a booking link should open on
 * based on the `platform` parameter in URL
 */

export type PlatformType = 'react' | 'laravel';

interface PlatformConfig {
  react: {
    host: string;
    port: number;
    path: string;
  };
  laravel: {
    host: string;
    port: number;
    path: string;
  };
}

const platformConfig: PlatformConfig = {
  react: {
    host: 'localhost',
    port: 5173,
    path: '/booking',
  },
  laravel: {
    host: 'localhost',
    port: 80,
    path: '/booking',
  },
};

/**
 * Get the current platform based on window location
 * @returns Platform type: 'react' or 'laravel'
 */
export const getCurrentPlatform = (): PlatformType => {
  if (typeof window === 'undefined') return 'react';
  
  const port = window.location.port;
  
  if (port === '5173') return 'react';
  if (port === '8000' || port === '80' || port === '443') return 'laravel';
  
  // Default to React if port not recognized
  return 'react';
};

/**
 * Get platform from URL parameter
 * @returns Platform type or null if not specified
 */
export const getPlatformFromUrl = (): PlatformType | null => {
  if (typeof window === 'undefined') return null;
  
  const params = new URLSearchParams(window.location.search);
  const platform = params.get('platform');
  
  if (platform === 'laravel' || platform === 'react') {
    return platform as PlatformType;
  }
  
  return null;
};

/**
 * Build booking URL for a specific platform
 * @param villaId - Villa ID
 * @param ref - Booking reference token
 * @param targetPlatform - Target platform ('react' or 'laravel')
 * @returns Complete URL for the booking form
 */
export const buildBookingUrl = (
  villaId: string | number,
  ref: string,
  targetPlatform: PlatformType = 'react'
): string => {
  const config = platformConfig[targetPlatform];
  const protocol = window?.location?.protocol || 'http:';
  
  // Don't include default ports (80 for http, 443 for https)
  const isDefaultPort = 
    (protocol === 'http:' && config.port === 80) ||
    (protocol === 'https:' && config.port === 443);
  
  const baseUrl = isDefaultPort
    ? `${protocol}//${config.host}`
    : `${protocol}//${config.host}:${config.port}`;
  
  const url = new URL(`${config.path}/${villaId}`, baseUrl);
  
  url.searchParams.set('ref', ref);
  url.searchParams.set('platform', targetPlatform);
  
  return url.toString();
};

/**
 * Check if should redirect to different platform
 * @param currentPlatform - Current platform
 * @param targetPlatform - Target platform from URL param
 * @returns true if should redirect
 */
export const shouldRedirectToPlatform = (
  currentPlatform: PlatformType,
  targetPlatform: PlatformType | null
): boolean => {
  // If no target platform specified, stay on current
  if (!targetPlatform) return false;
  
  // Redirect if target is different from current
  return targetPlatform !== currentPlatform;
};

/**
 * Get redirect URL to different platform
 * @param villaId - Villa ID
 * @param ref - Booking reference
 * @param targetPlatform - Target platform
 * @returns URL to redirect to
 */
export const getRedirectUrl = (
  villaId: string | number,
  ref: string,
  targetPlatform: PlatformType
): string => {
  return buildBookingUrl(villaId, ref, targetPlatform);
};

/**
 * Create booking link with platform hint
 * @param villaId - Villa ID
 * @param ref - Booking reference
 * @param sourcePlatform - Which platform created the link
 * @returns Object with URLs for both platforms
 */
export const createBookingLinks = (villaId: string | number, ref: string) => {
  return {
    react: buildBookingUrl(villaId, ref, 'react'),
    laravel: buildBookingUrl(villaId, ref, 'laravel'),
    // Smart redirect - user clicks this, it opens on their expected platform
    smart: buildBookingUrl(villaId, ref, getCurrentPlatform()),
  };
};
