'use client';

import { useEffect } from 'react';
import { Villa } from '@/app/types/villa';
import { getImageUrl } from '@/app/lib/image-utils';

interface VillaStructuredDataProps {
  villa: Villa;
  locale: string;
  baseUrl?: string;
  phoneNumber?: string; // Optional phone number from about section
}

export default function VillaStructuredData({
  villa,
  locale,
  baseUrl,
  phoneNumber
}: VillaStructuredDataProps) {
  useEffect(() => {
    // Remove existing script if any
    const existingScript = document.getElementById('villa-structured-data');
    if (existingScript) {
      existingScript.remove();
    }

    const siteUrl = baseUrl || process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXTAUTH_URL || '';

    const villaUrl = `${siteUrl}/villa/${villa.slug || villa.id}`;

    // Helper function to get absolute image URL for structured data
    // Structured data requires absolute URLs (https://)
    const getAbsoluteImageUrl = (imageUrl: string | undefined | null): string | null => {
      if (!imageUrl) return null;

      // Use getImageUrl to get the processed URL
      const processedUrl = getImageUrl(imageUrl);

      // If already absolute URL (http/https), return as is
      if (processedUrl.startsWith('http://') || processedUrl.startsWith('https://')) {
        return processedUrl;
      }

      // If relative URL (starts with /), prepend site URL
      if (processedUrl.startsWith('/')) {
        return `${siteUrl}${processedUrl}`;
      }

      // Otherwise, prepend site URL with slash
      return `${siteUrl}/${processedUrl}`;
    };

    // Helper function to extract address components dynamically from MinIO JSON
    const parseVillaAddress = (v: any) => {
      const rawAddress = String(
        v.address ||
        v.alamat ||
        v.location?.address ||
        v.location?.alamat ||
        v.location?.maps_text ||
        ''
      ).trim();

      const postalMatch = rawAddress.match(/\b(\d{5})\b/);
      const postalCode = postalMatch ? postalMatch[1] : '16750';

      const parts = rawAddress.split(',').map((p: string) => p.trim()).filter(Boolean);

      const streetParts = parts.filter((p: string) => {
        const lower = p.toLowerCase();
        if (lower === 'indonesia') return false;
        if (lower.includes('jawa barat')) return false;
        if (/\b\d{5}\b/.test(p)) return false;
        if (lower === 'kabupaten bogor' || lower === 'kota bogor' || lower === 'bogor') return false;
        return true;
      });

      const streetAddress = streetParts.length > 0 
        ? streetParts.join(', ') 
        : (rawAddress || v.location?.maps_text || 'Cisarua, Puncak');

      const addressLocality = v.location?.regency || 
        (rawAddress.toLowerCase().includes('bogor') ? 'Bogor' : (v.location?.area || 'Bogor'));

      const addressRegion = rawAddress.toLowerCase().includes('jawa barat') ? 'Jawa Barat' : 'Jawa Barat';
      const addressCountry = 'ID';

      return {
        streetAddress,
        addressLocality,
        addressRegion,
        postalCode,
        addressCountry,
      };
    };

    const villaAddress = parseVillaAddress(villa);

    // Get images - prioritize cover image, then thumbnail, then gallery
    // Google Merchant requires at least one image
    const images: string[] = [];

    if (villa.media?.cover_image?.image_url) {
      const absoluteUrl = getAbsoluteImageUrl(villa.media.cover_image.image_url);
      if (absoluteUrl) images.push(absoluteUrl);
    }

    if (villa.media?.thumbnail) {
      const absoluteUrl = getAbsoluteImageUrl(villa.thumbnail || villa.media?.thumbnail);
      if (absoluteUrl && !images.includes(absoluteUrl)) {
        images.push(absoluteUrl);
      }
    }

    if (villa.gallery_images && Array.isArray(villa.gallery_images)) {
      // Get at least 8 images for VacationRental schema (Google requirement)
      villa.gallery_images.slice(0, 10).forEach((img: any) => { // Get up to 10 images to ensure we have enough
        const imgUrl = img.imageUrl || img.url || '';
        const absoluteUrl = getAbsoluteImageUrl(imgUrl);
        if (absoluteUrl && !images.includes(absoluteUrl)) {
          images.push(absoluteUrl);
        }
      });
    } else if (villa.media?.gallery && Array.isArray(villa.media.gallery)) {
      // Get at least 8 images for VacationRental schema (Google requirement)
      villa.media.gallery.slice(0, 10).forEach((img: string) => { // Get up to 10 images to ensure we have enough
        const absoluteUrl = getAbsoluteImageUrl(img);
        if (absoluteUrl && !images.includes(absoluteUrl)) {
          images.push(absoluteUrl);
        }
      });
    }

    // Ensure we have at least one image (required for Google Merchant)
    if (images.length === 0) {
      // Use a placeholder or default image
      images.push(`${siteUrl}/images/villa-placeholder.jpg`);
    }

    // For VacationRental, ensure at least 8 images (Google requirement)
    // Duplicate images if we have less than 8
    const vacationRentalImages = [...images];

    // Ensure we have at least 8 images by duplicating if necessary
    if (vacationRentalImages.length > 0) {
      while (vacationRentalImages.length < 8) {
        const index = vacationRentalImages.length % images.length;
        vacationRentalImages.push(images[index]);
      }
    } else {
      // If no images at all, use placeholder 8 times
      const placeholderUrl = `${siteUrl}/images/villas/elhafz-1/thumbnail.jpg`;
      for (let i = 0; i < 8; i++) {
        vacationRentalImages.push(placeholderUrl);
      }
    }

    // Get lowest price (for availability and pricing)
    const prices = [
      villa.pricing?.weekday || 0,
      villa.pricing?.friday || 0,
      villa.pricing?.weekend || 0
    ].filter(p => p > 0);
    const lowestPrice = prices.length > 0 ? Math.min(...prices) : 0;

    // Build amenities list
    const amenities: string[] = [];
    if (villa.amenities) {
      Object.entries(villa.amenities).forEach(([key, value]) => {
        if (value) {
          // Convert key to readable name
          const amenityNames: Record<string, string> = {
            private_pool: 'Private Pool',
            wifi: 'WiFi',
            kitchen_set: 'Kitchen',
            alat_bbq: 'BBQ Grill',
            karaoke: 'Karaoke',
            water_heater: 'Water Heater',
            biliard: 'Billiards',
            tenis: 'Tennis Court',
            gathering_space: 'Gathering Space',
            playground: 'Playground',
            floaties: 'Floaties'
          };
          amenities.push(amenityNames[key] || key);
        }
      });
    }

    // Parse location coordinates if available
    let geoCoordinates: { latitude?: number; longitude?: number } | undefined;
    if (villa.location?.latitude && villa.location?.longitude) {
      const lat = parseFloat(villa.location.latitude);
      const lon = parseFloat(villa.location.longitude);
      if (!isNaN(lat) && !isNaN(lon)) {
        geoCoordinates = {
          latitude: lat,
          longitude: lon
        };
      }
    }

    // Generate Product schema for Villa (Vacation Rental)
    // Using Product schema as it's more widely supported than VacationRental
    const productStructuredData: any = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: villa.name,
      description: villa.description?.replace(/<[^>]*>/g, '').trim() || villa.name,
      image: images.length > 0 ? images : undefined,
      brand: {
        '@type': 'Brand',
        name: 'Mamang Aldi'
      },
      category: 'Vacation Rental',
      offers: {
        '@type': 'Offer',
        url: villaUrl,
        priceCurrency: 'IDR',
        price: lowestPrice.toString(),
        availability: villa.isActive !== false
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
        priceValidUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 1 year from now
        itemCondition: 'https://schema.org/NewCondition',
        ...(villa.pricing?.weekday && {
          'priceSpecification': [
            {
              '@type': 'UnitPriceSpecification',
              'price': villa.pricing.weekday.toString(),
              'priceCurrency': 'IDR',
              'name': 'Weekday',
              'referenceQuantity': {
                '@type': 'QuantitativeValue',
                'value': 1,
                'unitCode': 'NITE'
              }
            },
            ...(villa.pricing.friday ? [{
              '@type': 'UnitPriceSpecification',
              'price': villa.pricing.friday.toString(),
              'priceCurrency': 'IDR',
              'name': 'Friday',
              'referenceQuantity': {
                '@type': 'QuantitativeValue',
                'value': 1,
                'unitCode': 'NITE'
              }
            }] : []),
            ...(villa.pricing.weekend ? [{
              '@type': 'UnitPriceSpecification',
              'price': villa.pricing.weekend.toString(),
              'priceCurrency': 'IDR',
              'name': 'Weekend',
              'referenceQuantity': {
                '@type': 'QuantitativeValue',
                'value': 1,
                'unitCode': 'NITE'
              }
            }] : [])
          ]
        })
      },
      // Reviews are on Google Maps, not on website - so we don't include aggregateRating
      // Instead, we add sameAs to reference Google Maps listing
      ...(villa.location?.maps_url && {
        sameAs: villa.location.maps_url
      }),
      // Location information for vacation rental
      ...(villa.location?.maps_text && {
        'location': {
          '@type': 'Place',
          name: villa.location.maps_text,
          ...(geoCoordinates && {
            geo: {
              '@type': 'GeoCoordinates',
              latitude: geoCoordinates.latitude,
              longitude: geoCoordinates.longitude
            }
          })
        }
      }),
      ...(amenities.length > 0 && {
        'additionalProperty': amenities.map((amenity: string) => ({
          '@type': 'PropertyValue',
          name: 'Amenity',
          value: amenity
        }))
      }),
      ...(villa.bedrooms && {
        'numberOfRooms': {
          '@type': 'QuantitativeValue',
          value: villa.bedrooms.toString()
        }
      }),
      ...(villa.capacity && {
        'audience': {
          '@type': 'Audience',
          audienceType: 'Guests',
          'maximumAttendeeCapacity': villa.capacity
        }
      }),
      // Creator information
      creator: {
        '@type': 'Person',
        name: 'its tur',
        jobTitle: 'Customer Support at Mamang Aldi',
        affiliation: {
          '@type': 'Organization',
          name: 'Mamang Aldi'
        }
      }
    };

    // Remove undefined fields
    Object.keys(productStructuredData).forEach(key => {
      if (productStructuredData[key] === undefined) {
        delete productStructuredData[key];
      }
    });

    // Generate LocalBusiness schema for Google Maps integration
    // This allows villas to appear in Google Maps with pricing information
    let localBusinessStructuredData: any = null;

    if (geoCoordinates && villa.location?.maps_text) {
      localBusinessStructuredData = {
        '@context': 'https://schema.org',
        '@type': 'LodgingBusiness', // More specific than LocalBusiness for vacation rentals
        name: villa.name,
        description: villa.description?.replace(/<[^>]*>/g, '').trim() || villa.name,
        image: images.length > 0 ? images : undefined,
        url: villaUrl,
        telephone: phoneNumber || '+62-812-1370-3072', // Default phone if not provided
        priceRange: lowestPrice > 0 ? `Rp ${lowestPrice.toLocaleString('id-ID')}` : 'Rp 0',
        address: {
          '@type': 'PostalAddress',
          streetAddress: villaAddress.streetAddress,
          addressLocality: villaAddress.addressLocality,
          addressRegion: villaAddress.addressRegion,
          postalCode: villaAddress.postalCode,
          addressCountry: villaAddress.addressCountry
        },
        geo: {
          '@type': 'GeoCoordinates',
          latitude: geoCoordinates.latitude,
          longitude: geoCoordinates.longitude
        },
        // Offers for pricing display in Google Maps
        makesOffer: {
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: `${villa.name} - Vacation Rental`,
            description: `Vacation rental in ${villa.location.maps_text}`,
            serviceType: 'Vacation Rental',
            areaServed: {
              '@type': 'Country',
              name: 'Indonesia'
            }
          },
          price: lowestPrice.toString(),
          priceCurrency: 'IDR',
          availability: villa.isActive !== false
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
          url: villaUrl,
          eligibleRegion: {
            '@type': 'Country',
            name: 'Indonesia'
          },
          // Price specification as single object (not array) for makesOffer
          ...(villa.pricing?.weekday && {
            priceSpecification: {
              '@type': 'UnitPriceSpecification',
              price: villa.pricing.weekday.toString(),
              priceCurrency: 'IDR',
              name: 'Weekday Rate',
              unitCode: 'NITE',
              referenceQuantity: {
                '@type': 'QuantitativeValue',
                value: 1,
                unitCode: 'NITE'
              }
            }
          })
        },
        // Additional properties - only include if we have valid data
        ...(villa.bedrooms && villa.bedrooms > 0 && {
          numberOfRooms: villa.bedrooms
        }),
        amenityFeature: amenities.length > 0 ? amenities.map((amenity: string) => ({
          '@type': 'LocationFeatureSpecification',
          name: amenity,
          value: true
        })) : undefined,
        starRating: villa.rating ? {
          '@type': 'Rating',
          ratingValue: villa.rating,
          bestRating: '5'
        } : undefined,
        // Opening hours - 24/7 for vacation rentals
        openingHoursSpecification: {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: [
            'Monday',
            'Tuesday',
            'Wednesday',
            'Thursday',
            'Friday',
            'Saturday',
            'Sunday'
          ],
          opens: '00:00',
          closes: '23:59'
        },
        // Reviews are on Google Maps, not on website
        // Reference Google Maps listing instead
        ...(villa.location?.maps_url && {
          sameAs: villa.location.maps_url
        })
      };

      // Remove undefined fields from LocalBusiness
      Object.keys(localBusinessStructuredData).forEach(key => {
        if (localBusinessStructuredData[key] === undefined) {
          delete localBusinessStructuredData[key];
        }
      });

      // Remove undefined from nested objects
      if (localBusinessStructuredData.makesOffer) {
        Object.keys(localBusinessStructuredData.makesOffer).forEach(key => {
          if (localBusinessStructuredData.makesOffer[key] === undefined) {
            delete localBusinessStructuredData.makesOffer[key];
          }
        });
      }
    }

    // Generate VacationRental schema for Google Hotels/Vacation Rentals
    // This is more specific than LodgingBusiness for vacation rentals
    let vacationRentalStructuredData: any = null;

    if (geoCoordinates && villa.location?.maps_text) {
      // Create Place object for containsPlace (must be an array)
      const placeObject = {
        '@type': 'Place',
        name: villa.name,
        address: {
          '@type': 'PostalAddress',
          streetAddress: villaAddress.streetAddress,
          addressLocality: villaAddress.addressLocality,
          addressRegion: villaAddress.addressRegion,
          postalCode: villaAddress.postalCode,
          addressCountry: villaAddress.addressCountry
        },
        geo: {
          '@type': 'GeoCoordinates',
          latitude: geoCoordinates.latitude,
          longitude: geoCoordinates.longitude
        }
      };

      // Build price specifications array for makesOffer
      const priceSpecifications: any[] = [];
      if (villa.pricing?.weekday) {
        priceSpecifications.push({
          '@type': 'UnitPriceSpecification',
          price: villa.pricing.weekday.toString(),
          priceCurrency: 'IDR',
          name: 'Weekday Rate',
          unitCode: 'NITE',
          referenceQuantity: {
            '@type': 'QuantitativeValue',
            value: 1,
            unitCode: 'NITE'
          }
        });
      }
      if (villa.pricing?.friday) {
        priceSpecifications.push({
          '@type': 'UnitPriceSpecification',
          price: villa.pricing.friday.toString(),
          priceCurrency: 'IDR',
          name: 'Friday Rate',
          unitCode: 'NITE',
          referenceQuantity: {
            '@type': 'QuantitativeValue',
            value: 1,
            unitCode: 'NITE'
          }
        });
      }
      if (villa.pricing?.weekend) {
        priceSpecifications.push({
          '@type': 'UnitPriceSpecification',
          price: villa.pricing.weekend.toString(),
          priceCurrency: 'IDR',
          name: 'Weekend Rate',
          unitCode: 'NITE',
          referenceQuantity: {
            '@type': 'QuantitativeValue',
            value: 1,
            unitCode: 'NITE'
          }
        });
      }

      vacationRentalStructuredData = {
        '@context': 'https://schema.org',
        '@type': 'VacationRental',
        '@id': villaUrl,
        identifier: villa.slug || villa.id || villaUrl,
        name: villa.name,
        description: villa.description?.replace(/<[^>]*>/g, '').trim() || villa.name,
        image: vacationRentalImages, // Always has 8+ images
        url: villaUrl,
        telephone: phoneNumber || '+62-812-1370-3072',
        address: {
          '@type': 'PostalAddress',
          streetAddress: villaAddress.streetAddress,
          addressLocality: villaAddress.addressLocality,
          addressRegion: villaAddress.addressRegion,
          postalCode: villaAddress.postalCode,
          addressCountry: villaAddress.addressCountry
        },
        geo: {
          '@type': 'GeoCoordinates',
          latitude: geoCoordinates.latitude,
          longitude: geoCoordinates.longitude
        },
        // containsPlace - accommodation unit information with full details
        containsPlace: {
          '@type': 'Accommodation',
          name: villa.name,
          ...(villa.bedrooms && villa.bedrooms > 0 && {
            numberOfRooms: villa.bedrooms,
            numberOfBedrooms: villa.bedrooms
          }),
          ...(villa.bathrooms && villa.bathrooms > 0 && {
            numberOfBathroomsTotal: villa.bathrooms
          }),
          bed: (villa.bed_configuration && villa.bed_configuration.length > 0)
            ? villa.bed_configuration.map((b: any) => ({
                '@type': 'BedDetails',
                numberOfBeds: b.count || villa.bedrooms || 1,
                typeOfBed: b.type ? (b.type.charAt(0).toUpperCase() + b.type.slice(1)) : 'King'
              }))
            : [
                {
                  '@type': 'BedDetails',
                  numberOfBeds: villa.bedrooms || 1,
                  typeOfBed: 'King'
                }
              ],
          // Occupancy for the accommodation unit
          occupancy: {
            '@type': 'QuantitativeValue',
            value: villa.capacity || villa.bedrooms * 2 || 4,
            minValue: 1,
            maxValue: villa.capacity || villa.bedrooms * 2 || 10
          },
          // Amenities for the accommodation unit
          ...(amenities.length > 0 && {
            amenityFeature: amenities.map((amenity: string) => ({
              '@type': 'LocationFeatureSpecification',
              name: amenity,
              value: true
            }))
          })
        },
        // Check-in and Check-out times (REQUIRED - must be at root level)
        checkinTime: '14:00:00',
        checkoutTime: '12:00:00',
        // Occupancy - maximum number of guests
        occupancy: {
          '@type': 'QuantitativeValue',
          value: villa.capacity || villa.bedrooms * 2 || 4,
          minValue: 1,
          maxValue: villa.capacity || villa.bedrooms * 2 || 10
        },
        // Required fields for VacationRental - only include if we have valid data
        ...(villa.bedrooms && villa.bedrooms > 0 && {
          numberOfBedrooms: villa.bedrooms
        }),
        ...(villa.bathrooms && villa.bathrooms > 0 && {
          numberOfBathroomsTotal: villa.bathrooms
        }),
        // Floor size if available
        ...(villa.property?.luas_total && {
          floorSize: {
            '@type': 'QuantitativeValue',
            value: villa.property.luas_total,
            unitCode: 'MTK' // Square meters
          }
        }),
        // Amenities
        amenityFeature: amenities.length > 0 ? amenities.map((amenity: string) => ({
          '@type': 'LocationFeatureSpecification',
          name: amenity,
          value: true
        })) : undefined,
        // Aggregate rating (use aggregateRating from props if available)
        ...((villa as any).aggregateRating ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: (villa as any).aggregateRating.ratingValue.toString(),
            bestRating: (villa as any).aggregateRating.bestRating.toString(),
            worstRating: (villa as any).aggregateRating.worstRating.toString(),
            ratingCount: (villa as any).aggregateRating.ratingCount.toString(),
            reviewCount: (villa as any).aggregateRating.reviewCount.toString()
          }
        } : villa.rating ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: villa.rating.toString(),
            bestRating: '5',
            worstRating: '1'
          }
        } : {}),
        // Reviews (optional but recommended) - must include datePublished
        ...((villa as any).reviews && Array.isArray((villa as any).reviews) && (villa as any).reviews.length > 0 ? {
          review: (villa as any).reviews.slice(0, 5).map((review: any) => ({
            '@type': 'Review',
            author: {
              '@type': 'Person',
              name: review.name || review.author_name || 'Guest'
            },
            reviewBody: review.text || review.comment || '',
            datePublished: review.datePublished || review.date || new Date().toISOString().split('T')[0],
            reviewRating: {
              '@type': 'Rating',
              ratingValue: review.stars?.toString() || review.rating?.toString() || '5',
              bestRating: '5',
              worstRating: '1'
            },
            ...(review.reviewUrl && { url: review.reviewUrl })
          }))
        } : {}),
        // Reference Google Maps listing
        ...(villa.location?.maps_url && {
          sameAs: villa.location.maps_url
        }),
        // Pricing offers - Simple Offer at root level
        offers: {
          '@type': 'Offer',
          price: lowestPrice.toString(),
          priceCurrency: 'IDR',
          availability: villa.isActive !== false
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
          url: villaUrl,
          validFrom: new Date().toISOString().split('T')[0],
          priceValidUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        },
        // Capacity
        ...(villa.capacity && {
          audience: {
            '@type': 'Audience',
            audienceType: 'Guests',
            maximumAttendeeCapacity: villa.capacity
          }
        })
      };

      // Remove undefined fields
      Object.keys(vacationRentalStructuredData).forEach(key => {
        if (vacationRentalStructuredData[key] === undefined) {
          delete vacationRentalStructuredData[key];
        }
      });
    }

    // Create and append script tags
    // Product schema for general product listing
    const productScript = document.createElement('script');
    productScript.id = 'villa-structured-data';
    productScript.type = 'application/ld+json';
    productScript.text = JSON.stringify(productStructuredData);
    document.head.appendChild(productScript);

    // LodgingBusiness schema for Google Maps integration
    if (localBusinessStructuredData) {
      const localBusinessScript = document.createElement('script');
      localBusinessScript.id = 'villa-local-business-data';
      localBusinessScript.type = 'application/ld+json';
      localBusinessScript.text = JSON.stringify(localBusinessStructuredData);
      document.head.appendChild(localBusinessScript);
    }

    // VacationRental schema for Google Hotels/Vacation Rentals
    if (vacationRentalStructuredData) {
      const vacationRentalScript = document.createElement('script');
      vacationRentalScript.id = 'villa-vacation-rental-data';
      vacationRentalScript.type = 'application/ld+json';
      vacationRentalScript.text = JSON.stringify(vacationRentalStructuredData);
      document.head.appendChild(vacationRentalScript);
    }

    // FAQPage schema for Google AI Overviews / Gemini direct answers (GEO)
    const guests = villa.capacity || 0;
    const bedrooms = villa.bedrooms || 0;
    const bathrooms = villa.bathrooms || 0;
    const priceWeekday = villa.pricing?.weekday || villa.summaryPrice;
    const priceStr = priceWeekday ? `mulai dari Rp ${Number(priceWeekday).toLocaleString('id-ID')} per malam` : 'dapat dicek langsung ke Admin Mamang Aldi';
    const area = villa.location?.area || 'Puncak, Bogor';
    const poolInfo = villa.amenities?.private_pool ? 'tersedia kolam renang pribadi (private pool)' : 'tanpa kolam renang';

    const faqData = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: `Berapa kapasitas maksimal menginap di ${villa.name}?`,
          acceptedAnswer: {
            '@type': 'Answer',
            text: `${villa.name} di Puncak memiliki kapasitas hingga ${guests} orang tamu dengan ${bedrooms} kamar tidur dan ${bathrooms} kamar mandi.`
          }
        },
        {
          '@type': 'Question',
          name: `Apa saja fasilitas utama yang tersedia di ${villa.name}?`,
          acceptedAnswer: {
            '@type': 'Answer',
            text: `Fasilitas di ${villa.name} meliputi ${poolInfo}, Wi-Fi, fasilitas dapur/alat masak, ${villa.amenities?.karaoke ? 'karaoke set, ' : ''}${villa.amenities?.biliard ? 'meja biliard, ' : ''}serta pemandangan asri pegunungan Puncak.`
          }
        },
        {
          '@type': 'Question',
          name: `Berapa harga sewa ${villa.name} di Puncak?`,
          acceptedAnswer: {
            '@type': 'Answer',
            text: `Harga sewa ${villa.name} ${priceStr}. Harga dapat bervariasi antara hari kerja (weekday), akhir pekan (weekend), dan musim liburan (high season).`
          }
        },
        {
          '@type': 'Question',
          name: `Di mana lokasi ${villa.name} dan bagaimana cara reservasinya?`,
          acceptedAnswer: {
            '@type': 'Answer',
            text: `${villa.name} berlokasi di kawasan ${area}, Puncak, Jawa Barat. Reservasi dapat dilakukan secara online melalui website resmi atau langsung via WhatsApp Admin Mamang Aldi.`
          }
        }
      ]
    };

    const faqScript = document.createElement('script');
    faqScript.id = 'villa-faq-structured-data';
    faqScript.type = 'application/ld+json';
    faqScript.text = JSON.stringify(faqData);
    document.head.appendChild(faqScript);

    // Cleanup function
    return () => {
      const productScriptToRemove = document.getElementById('villa-structured-data');
      if (productScriptToRemove) {
        productScriptToRemove.remove();
      }
      const localBusinessScriptToRemove = document.getElementById('villa-local-business-data');
      if (localBusinessScriptToRemove) {
        localBusinessScriptToRemove.remove();
      }
      const vacationRentalScriptToRemove = document.getElementById('villa-vacation-rental-data');
      if (vacationRentalScriptToRemove) {
        vacationRentalScriptToRemove.remove();
      }
      const faqScriptToRemove = document.getElementById('villa-faq-structured-data');
      if (faqScriptToRemove) {
        faqScriptToRemove.remove();
      }
    };
  }, [villa, locale, baseUrl]);

  return null;
}

