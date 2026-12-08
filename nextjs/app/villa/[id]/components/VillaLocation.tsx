'use client';

import { useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { MapPin, Navigation } from 'lucide-react';

interface VillaLocationProps {
  location: {
    area?: string;
    regency?: string;
    address?: string;
    city?: string;
    maps_text?: string;
    maps_url?: string;
    gmaps?: string;
    latitude?: string;
    longitude?: string;
    dari_jalan_utama?: string;
  };
}

export const VillaLocation = ({ location }: VillaLocationProps) => {
  const t = useTranslations('villa.location');
  const mapContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!location.gmaps || !mapContainerRef.current) return;

    mapContainerRef.current.innerHTML = '';

    let iframeSrc: string | null = null;

    if (location.gmaps.includes('<iframe')) {
      const iframeMatch = location.gmaps.match(/src=["']([^"']+)["']/);
      iframeSrc = iframeMatch?.[1] || null;
    } else if (location.gmaps.includes('output=embed') || location.gmaps.includes('/maps/embed')) {
      iframeSrc = location.gmaps;
    } else if (location.latitude && location.longitude) {
      iframeSrc = `https://maps.google.com/maps?q=${location.latitude},${location.longitude}&hl=id&z=15&output=embed`;
    } else if (location.gmaps.startsWith('http')) {
      iframeSrc = `https://maps.google.com/maps?q=${encodeURIComponent(location.gmaps)}&hl=id&z=15&output=embed`;
    }

    if (iframeSrc) {
      const iframe = document.createElement('iframe');
      iframe.src = iframeSrc;
      iframe.width = '100%';
      iframe.height = '100%';
      iframe.style.border = 'none';
      iframe.style.minHeight = '400px';
      iframe.loading = 'lazy';
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = 'no-referrer-when-downgrade';
      mapContainerRef.current.appendChild(iframe);
    } else {
      mapContainerRef.current.innerHTML = `
        <div class="flex items-center justify-center h-full bg-muted text-muted-foreground text-center p-5">
          <div>
            <p class="mb-2 font-medium">${t('unableToLoadMap')}</p>
            <p class="text-sm">${t('invalidMapFormat')}</p>
          </div>
        </div>
      `;
    }

    return () => {
      if (mapContainerRef.current) {
        mapContainerRef.current.innerHTML = '';
      }
    };
  }, [location.gmaps]);

  const mainRoadDist = location.dari_jalan_utama;

  const locationSpecs = [
    {
      label: 'Jarak dari Jalan Utama',
      value: mainRoadDist ? `${mainRoadDist} dari jalan utama` : 'Belum diisi',
      isSet: Boolean(mainRoadDist),
      icon: Navigation,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-heading mb-3">{t('title')}</h2>

        {/* Alamat & area */}
        {(location.area || location.regency || location.address || location.city) && (
          <div className="space-y-1 mb-4">
            {location.address && (
              <p className="text-muted-foreground text-xs flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-primary" />
                <span>
                  {location.address}
                  {location.city ? `, ${location.city}` : ''}
                </span>
              </p>
            )}
            {(location.area || location.regency) && (
              <p className="text-xs text-muted-foreground">
                {location.area}
                {location.area && location.regency && ', '}
                {location.regency}
              </p>
            )}
          </div>
        )}

        {/* Grid Spesifikasi Akses Lokasi */}
        <div className="grid grid-cols-1 gap-3 mb-3">
          {locationSpecs.map((spec) => {
            const Icon = spec.icon;
            return (
              <div
                key={spec.label}
                className="flex items-center justify-between p-3.5 rounded-xl border border-border/70 bg-card/50 text-sm"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-muted text-muted-foreground">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-muted-foreground text-xs font-medium">{spec.label}</span>
                </div>
                <span
                  className={`font-medium text-xs text-right ${spec.isSet ? 'text-foreground' : 'text-destructive'
                    }`}
                >
                  {spec.value}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Map Container */}
      {location.gmaps ? (
        <div className="w-full h-[400px] md:h-[450px] rounded-xl overflow-hidden bg-muted shadow-md">
          <div ref={mapContainerRef} className="w-full h-full" />
        </div>
      ) : (
        <div className="w-full h-[400px] md:h-[450px] rounded-xl overflow-hidden bg-muted shadow-md flex items-center justify-center">
          <p className="text-muted-foreground">{t('noMapData')}</p>
        </div>
      )}
    </div>
  );
};
