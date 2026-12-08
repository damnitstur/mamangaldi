import React, { ReactNode } from 'react'
import { Users, Bed, Wifi } from 'lucide-react'
import { formatHargaSingkat, formatYMD, getPriceInfo } from './utils'
import {
  calendarStyles,
  calendarTokens,
  getDayHeaderStyle,
  getDayCellStyle,
  getDayNumberStyle,
  getDayPriceStyle,
} from './style'

const DAYS_OF_WEEK = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

interface CalendarData {
  bookedDateSet?: Set<string>
  __bookedDateSet?: Set<string>
  bookedDates?: string[]
  [key: string]: any
}

interface LastUpdateInfo {
  formatted: string
  iso: string
}

interface CalendarProps {
  villaData: CalendarData
  year?: number | null
  month?: number | null
  format?: 'K' | '000.000' | 'short'
  villaName?: string
  templateLastUpdateInfo?: LastUpdateInfo | null
  headerBackgroundImage?: string | null
  hideGallery?: boolean
  bookedDates?: string[]
}

export function getImageUrl(url: string | undefined): string | undefined {
  if (!url) return undefined
  if (url.startsWith('http')) return url
  const path = url.startsWith('/') ? url : `/${url}`
  return path.startsWith('/storage/') ? path : `/storage${path}`
}

function resolveBookedDateSet(calendarData: CalendarData): Set<string> {
  if (calendarData.bookedDateSet instanceof Set) {
    return calendarData.bookedDateSet as Set<string>
  }
  if (calendarData.__bookedDateSet instanceof Set) {
    return calendarData.__bookedDateSet as Set<string>
  }
  const set: Set<string> = new Set((calendarData.bookedDates ?? []).map(formatYMD))
  Object.defineProperty(calendarData, '__bookedDateSet', {
    value: set, configurable: true, writable: false, enumerable: false,
  })
  return set
}

const Calendar: React.FC<CalendarProps> = ({
  villaData,
  year = null,
  month = null,
  format = '000.000',
  villaName = '',
  templateLastUpdateInfo = null,
  headerBackgroundImage = null,
  hideGallery = false,
  bookedDates: propBookedDates = [],
}) => {
  const today = new Date()
  const targetYear = year ?? today.getFullYear()
  const targetMonth = month ?? today.getMonth()

  const firstDayOfMonth = new Date(targetYear, targetMonth, 1)
  const lastDayOfMonth = new Date(targetYear, targetMonth + 1, 0)

  const bookedDates = propBookedDates.length > 0
    ? new Set(propBookedDates.map(formatYMD))
    : resolveBookedDateSet(villaData)

  // Get cover image (is_cover) for thumbnail
  const getCoverImage = (): string | undefined => {
    const gallery = villaData?.gallery_images || villaData?.gallery || []
    const coverImg = gallery.find((img: any) => img?.is_cover === true)
    return coverImg ? (coverImg?.image_url || coverImg?.url) : undefined
  }
  const coverImage = getCoverImage()
  const thumbnailImage = coverImage || villaData?.thumbnail_image || villaData?.thumbnail

  const prevMonthLastDay = new Date(targetYear, targetMonth, 0).getDate()
  const firstDayIndex = firstDayOfMonth.getDay()
  const lastDayIndex = lastDayOfMonth.getDay()
  const trailingDays = (7 - (lastDayIndex + 1)) % 7

  const prevDays: number[] = []
  for (let index = firstDayIndex - 1; index >= 0; index -= 1) {
    prevDays.push(prevMonthLastDay - index)
  }

  const currentDays: any[] = []
  for (let day = 1; day <= lastDayOfMonth.getDate(); day += 1) {
    const date = new Date(targetYear, targetMonth, day)
    const formattedDate = formatYMD(date)
    const isBooked = bookedDates.has(formattedDate)
    const { final, discount } = getPriceInfo(date, villaData)
    currentDays.push({ day, date, formattedDate, isBooked, final, discount })
  }

  const nextDays: number[] = []
  for (let day = 1; day <= trailingDays; day += 1) {
    nextDays.push(day)
  }

  const renderDateCell = ({ day, date, formattedDate, isBooked, final, discount }: any): ReactNode => {
    const dayOfWeek = date.getDay()
    return (
      <div key={formattedDate} style={getDayCellStyle(isBooked, dayOfWeek)}>
        <div style={getDayNumberStyle(isBooked)}>{day}</div>
        <div style={getDayPriceStyle(isBooked, !!discount, format)}>
          {formatHargaSingkat(final, format)}
        </div>
      </div>
    )
  }

  return (
    <div style={calendarStyles.calendarVilla}>
      {/* Header */}
      <div
        style={{
          ...calendarStyles.calendarFullHeader,
          position: 'relative',
          overflow: 'hidden',
          backgroundImage: headerBackgroundImage
            ? `url('${headerBackgroundImage}')`
            : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          backgroundColor: '#e5e7eb',
        }}
      >
        {headerBackgroundImage && (
          <div style={calendarStyles.calendarHeaderOverlay as React.CSSProperties}></div>
        )}
        {!headerBackgroundImage && (
          <div style={{ ...calendarStyles.calendarHeaderOverlay as React.CSSProperties, backgroundColor: 'rgba(0,0,0,0.2)' }}></div>
        )}

        <div style={calendarStyles.calendarFullHeaderContent}>
          <div style={calendarStyles.calendarFullHeaderContentDetails}>
            <div
              style={{
                ...calendarStyles.calendarFullListingThumbnail,
                ...(thumbnailImage
                  ? {
                    backgroundImage: `url('${getImageUrl(thumbnailImage)}')`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }
                  : { backgroundColor: '#e5e7eb' }),
              }}
            >
              {!thumbnailImage && (
                <svg style={{ width: '100%', height: '100%', color: '#9ca3af' }} fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
            </div>
            <div style={calendarStyles.calendarFullListingInfo}>
              <div style={calendarStyles.calendarFullListingName}>{villaName}</div>
              <div style={calendarStyles.calendarFullListingDetails}>
                {villaData?.kapasitas && (
                  <div style={calendarStyles.calendarFullListingDetail}>
                    <Users size={10.68} style={calendarStyles.calendarFullListingIcon} />
                    <span>{villaData.kapasitas} orang</span>
                  </div>
                )}
                {villaData?.bedroom && (
                  <div style={calendarStyles.calendarFullListingDetail}>
                    <Bed size={10.68} style={calendarStyles.calendarFullListingIcon} />
                    <span>{villaData.bedroom} kamar</span>
                  </div>
                )}
                {villaData?.wifi !== undefined && (
                  <div style={calendarStyles.calendarFullListingDetail}>
                    <Wifi size={10.68} style={calendarStyles.calendarFullListingIcon} />
                    <span>{villaData.wifi ? 'Free wifi' : 'No wifi'}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        <div style={calendarStyles.calendarFullHeaderDivider}></div>
      </div>

      {/* Calendar Body */}
      <div style={calendarStyles.calendarFullWrapper}>
        {/* Gallery */}
        {!hideGallery && (
          <div style={calendarStyles.calendarGallerySection}>
            {(() => {
              const gallery = villaData?.gallery_images || villaData?.gallery || villaData?.images || []
              if (!gallery || gallery.length === 0) return null

              const galleryWithoutCover = gallery.filter((img: any) => !img?.is_cover)
              if (galleryWithoutCover.length === 0) return null

              const categoryOrder = ['bedroom', 'pool', 'living', 'outdoor', 'exterior', 'kamar', 'kolam_renang', 'ruang_tamu']
              const selectedPhotos: Array<{ url: string; category: string }> = []
              const usedIndexes = new Set<number>()

              categoryOrder.forEach((category) => {
                const index = galleryWithoutCover.findIndex(
                  (img: any) => (img?.category === category || img?.kategori === category) && !usedIndexes.has(galleryWithoutCover.indexOf(img))
                )
                if (index !== -1 && !usedIndexes.has(index)) {
                  const photo = galleryWithoutCover[index]
                  const imageUrl = photo?.image_url || photo?.image || photo?.url || (typeof photo === 'string' ? photo : null)
                  if (imageUrl) {
                    selectedPhotos.push({ url: imageUrl, category: photo?.category || photo?.kategori || category })
                    usedIndexes.add(index)
                  }
                }
              })

              if (selectedPhotos.length < 4) {
                for (let i = 0; i < galleryWithoutCover.length && selectedPhotos.length < 4; i++) {
                  if (!usedIndexes.has(i)) {
                    const photo = galleryWithoutCover[i]
                    const imageUrl = photo?.image_url || photo?.image || photo?.url || (typeof photo === 'string' ? photo : null)
                    if (imageUrl) {
                      selectedPhotos.push({ url: imageUrl, category: photo?.category || photo?.kategori || 'other' })
                      usedIndexes.add(i)
                    }
                  }
                }
              }

              if (selectedPhotos.length === 0) return null

              const totalPhotos = galleryWithoutCover.length
              const remainingPhotos = Math.max(0, totalPhotos - usedIndexes.size)

              return (
                <div style={calendarStyles.calendarGalleryGrid}>
                  {selectedPhotos.slice(0, 4).map((photo, index) => (
                    <div
                      key={index}
                      style={{
                        ...calendarStyles.calendarGalleryItem,
                        backgroundImage: photo.url
                          ? `url('${getImageUrl(photo.url)}')`
                          : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        backgroundColor: '#e5e7eb',
                      }}
                    >
                      {index === 3 && remainingPhotos > 0 && (
                        <div style={calendarStyles.calendarGalleryOverlay}>
                          <span style={calendarStyles.calendarGalleryCount}>+{remainingPhotos}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )
            })()}
          </div>
        )}

        {/* Month Label */}
        <div style={calendarStyles.calendarFullMonth}>
          <span>{firstDayOfMonth.toLocaleString('id-ID', { month: 'long', year: 'numeric' })}</span>
        </div>

        {/* Grid */}
        <div style={calendarStyles.calendarFullGrid}>
          {DAYS_OF_WEEK.map((day, idx) => (
            <div key={day} style={getDayHeaderStyle(idx)}>
              {day}
            </div>
          ))}

          {prevDays.map((day, index) => (
            <div key={`prev-${index}`} style={calendarStyles.calendarFullDayOutside}>
              {day}
            </div>
          ))}

          {currentDays.map(renderDateCell)}

          {nextDays.map((day, index) => (
            <div key={`next-${index}`} style={calendarStyles.calendarFullDayOutside}>
              {day}
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      {hideGallery && (
        <div style={calendarStyles.calendarFooter}>
          <div style={calendarStyles.calendarFooterLeft}>
            <span style={calendarStyles.calendarFooterLabel}>Terakhir diperbarui</span>
            {templateLastUpdateInfo ? (
              <time style={calendarStyles.calendarFooterLabel} dateTime={templateLastUpdateInfo.iso}>
                {templateLastUpdateInfo.formatted}
              </time>
            ) : (
              <span style={calendarStyles.calendarFooterError}>Tidak ada pembaharuan data</span>
            )}
          </div>
          <div style={calendarStyles.calendarFooterRight}>
            <span style={calendarStyles.calendarFooterLabel}>Non Refundable</span>
            <span style={calendarStyles.calendarFooterLabel}>Reschedule Maksimal H-7</span>
          </div>
        </div>
      )}

      {/* Copyright */}
      <div style={calendarStyles.calendarCopyright}>
        <span>© {new Date().getFullYear()} Kuy Village. All rights reserved.</span>
      </div>
    </div>
  )
}

export default Calendar
