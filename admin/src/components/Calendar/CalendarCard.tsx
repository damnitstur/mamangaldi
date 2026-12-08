import React from 'react'
import Calendar, { getImageUrl } from './Calendar'
import { CalendarEvent } from '@/api/CalendarApiClient'

interface VillaGalleryImage {
  category?: string
  image_url?: string
  url?: string
  is_cover?: boolean
  [key: string]: any
}

interface Villa {
  id: number;
  nama_villa?: string
  kapasitas?: number
  bedroom?: number
  wifi?: boolean
  thumbnail?: string
  thumbnail_image?: string
  gallery_images?: VillaGalleryImage[]
  gallery?: VillaGalleryImage[]
  lastCalendarUpdate?: string
  last_calendar_update?: string
  discounts?: any[]
  prices?: {
    prices_minggu_kamis?: number
    prices_jumat?: number
    prices_sabtu?: number
  }
  bookedDates?: string[]
  [key: string]: any
}

interface LastUpdateInfo {
  formatted: string
  iso: string
}

interface CalendarCardProps {
  villa: Villa
  year: number
  month: number
  format: 'K' | '000.000' | 'short'
  viewMode?: 'full'
  bookedStyle?: string
  hideGallery?: boolean
  events?: CalendarEvent[]
}

function resolveLastUpdate(villa: Villa): string | null {
  return villa?.lastCalendarUpdate ?? villa?.last_calendar_update ?? null
}

function formatLastUpdate(value: string | null): LastUpdateInfo | null {
  if (!value) {
    return null
  }

  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return null
  }

  const formatted = parsed.toLocaleString('id-ID', {
    dateStyle: 'long',
    timeStyle: 'short',
    hour12: false,
  })

  const cleanedFormatted = formatted.replace(/\s+pukul\s+/, ', ')

  return {
    formatted: `${cleanedFormatted} WIB`,
    iso: parsed.toISOString(),
  }
}

function getOptimizedVillaName(villaName: string | undefined): string {
  if (!villaName) return ''

  if (villaName.length > 15 && villaName.toLowerCase().startsWith('villa ')) {
    return villaName.substring(6)
  }

  return villaName
}

const CalendarCard: React.FC<CalendarCardProps> = ({
  villa,
  year,
  month,
  format,
  viewMode = 'full',
  bookedStyle = 'style1',
  hideGallery = false,
  events = [],
}) => {
  const lastUpdateInfo = formatLastUpdate(resolveLastUpdate(villa))
  const discountLookup = new Map<string, any>()

  const bookedDates = events
    .filter(e => !e.is_calendar_block)
    .flatMap(event => {
      const start = new Date(event.start)
      const end = new Date(event.end)
      const dates = []
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        dates.push(d.toISOString().split('T')[0])
      }
      return dates
    })

  const discountArray = villa.discounts || villa.diskon || []

  if (Array.isArray(discountArray)) {
    discountArray.forEach((discountEntry: any) => {
      if (!discountEntry) return
      const startDate = discountEntry.start_date || discountEntry.date
      const endDate = discountEntry.end_date || discountEntry.date
      if (startDate && endDate) {
        const startParts = startDate.split('-')
        const endParts = endDate.split('-')
        const start = new Date(
          Date.UTC(
            parseInt(startParts[0]),
            parseInt(startParts[1]) - 1,
            parseInt(startParts[2])
          )
        )
        const end = new Date(
          Date.UTC(parseInt(endParts[0]), parseInt(endParts[1]) - 1, parseInt(endParts[2]))
        )
        const current = new Date(start)
        while (current <= end) {
          const dateKey = current.toISOString().split('T')[0]
          discountLookup.set(dateKey, {
            discount: discountEntry.discount || discountEntry.discount_value || 0,
            discount_type: discountEntry.discount_type || 'percentage',
            date: dateKey,
          })
          current.setUTCDate(current.getUTCDate() + 1)
        }
      }
    })
  }

  const villaData = {
    ...villa,
    discounts: discountArray,
    bookedDates: villa.bookedDates || [],
    prices: {
      prices_minggu_kamis: villa.harga_minggu_kamis || villa.prices?.prices_minggu_kamis || 0,
      prices_jumat: villa.harga_jumat || villa.prices?.prices_jumat || 0,
      prices_sabtu: villa.harga_sabtu || villa.prices?.prices_sabtu || 0,
    },
    discountLookup: discountLookup,
    bookedDateSet: new Set(villa.bookedDates || []),
  }

  if (villaData.prices.prices_minggu_kamis === 0 && villaData.prices.prices_jumat === 0 && villaData.prices.prices_sabtu === 0) {
    console.warn('[CalendarCard] All prices are 0:', {
      villaName: villa.nama_villa,
      villaId: villa.id,
      apiPrices: {
        harga_minggu_kamis: villa.harga_minggu_kamis,
        harga_jumat: villa.harga_jumat,
        harga_sabtu: villa.harga_sabtu,
      },
      nestedPrices: villa.prices,
      fullVilla: villa,
    })
  }

  const optimizedVillaName = getOptimizedVillaName(villa?.nama_villa)

  const getHeaderImage = (): string | null => {
    const gallery = villa?.gallery_images || villa?.gallery || []
    if (!Array.isArray(gallery) || gallery.length === 0) {
      return null
    }

    const exteriorImage = gallery.find((img) => (img?.category === 'outdoor' || img?.category === 'exterior') && !img?.is_cover)
    if (exteriorImage) {
      const imageUrl = (exteriorImage?.image_url || exteriorImage?.url) as string | null
      return imageUrl ? getImageUrl(imageUrl) : null
    }

    const poolImage = gallery.find((img) => img?.category === 'pool' && !img?.is_cover)
    if (poolImage) {
      const imageUrl = (poolImage?.image_url || poolImage?.url) as string | null
      return imageUrl ? getImageUrl(imageUrl) : null
    }

    const viewImage = gallery.find((img) => (img?.category === 'view' || img?.category === 'other') && !img?.is_cover)
    if (viewImage) {
      const imageUrl = (viewImage?.image_url || viewImage?.url) as string | null
      return imageUrl ? getImageUrl(imageUrl) : null
    }

    const validImage = gallery.find(
      (img) => img?.category && img?.category !== 'other' && img?.category !== 'lainnya' && !img?.is_cover
    )
    if (validImage) {
      const imageUrl = (validImage?.image_url || validImage?.url) as string | null
      return imageUrl ? getImageUrl(imageUrl) : null
    }

    const firstImage = gallery.find((img) => !img?.is_cover)
    if (firstImage) {
      const imageUrl = (firstImage?.image_url || firstImage?.url) as string | null
      return imageUrl ? getImageUrl(imageUrl) : null
    }

    return null
  }

  const headerImage = getHeaderImage()

  return (
    <div data-villa-id={villa.id}>
      <Calendar
        villaData={villaData}
        year={year}
        month={month}
        format={format}
        villaName={optimizedVillaName}
        templateLastUpdateInfo={lastUpdateInfo}
        headerBackgroundImage={headerImage}
        hideGallery={hideGallery}
        bookedDates={bookedDates}
      />
    </div>
  )
}

export default CalendarCard
