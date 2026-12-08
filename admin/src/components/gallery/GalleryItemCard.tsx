import React from 'react'
import { Button } from '@/components/ui/button'
import { Trash2 } from 'lucide-react'
import { GalleryImage } from '@/api/GalleryApiClient'
import titles from '@/config/titles.json'

interface GalleryItemCardProps {
  image: GalleryImage
  hasUnsavedChanges: boolean
  onClick: () => void
  onEdit: () => void
  onDelete: () => void
  onSetCover: () => void
  innerRef?: (el: HTMLDivElement | null) => void
}

export function GalleryItemCard({
  image,
  hasUnsavedChanges,
  onClick,
  onEdit,
  onDelete,
  onSetCover,
  innerRef,
}: GalleryItemCardProps) {
  // Resolusi thumbnail yang cepat
  const getThumbnailSrc = () => {
    if (image.sizes?.thumbnail) return image.sizes.thumbnail
    if (image.sizes?.medium) return image.sizes.medium
    const raw = image.image_url || image.url || ''
    if (raw.startsWith('http://') || raw.startsWith('https://')) return raw
    const path = raw.startsWith('/') ? raw : `/${raw}`
    return path.startsWith('/storage/') ? path : `/storage${path}`
  }

  const thumbSrc = getThumbnailSrc()

  return (
    <div
      ref={innerRef}
      className={`group relative aspect-square overflow-hidden rounded-xl border border-input bg-muted cursor-pointer transition-all hover:shadow-md ${
        hasUnsavedChanges ? 'ring-2 ring-amber-500' : ''
      }`}
      onClick={onClick}
    >
      <img
        src={thumbSrc}
        alt={image.title || image.alt_text}
        loading="lazy"
        className="h-full w-full object-cover transition-transform group-hover:scale-105 duration-300"
        onError={(e) =>
          console.error(`[Gallery] Image failed to load:`, {
            originalUrl: image.image_url,
            resolvedUrl: thumbSrc,
          })
        }
      />

      {/* Top Badges */}
      <div className="absolute top-2 left-2 right-2 flex flex-wrap items-center justify-between gap-1 pointer-events-none">
        <div className="flex flex-wrap items-center gap-1">
          <span className="bg-background/90 backdrop-blur-sm text-foreground text-[10px] px-1.5 py-0.5 rounded font-mono font-bold shadow-sm">
            #{image.sort_order}
          </span>
          <span className="bg-background/90 backdrop-blur-sm text-foreground text-[10px] px-1.5 py-0.5 rounded capitalize font-medium shadow-sm">
            {image.category || 'general'}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {image.sizes && (
            <span className="bg-emerald-600/90 text-white text-[9px] px-1.5 py-0.5 rounded font-mono font-bold shadow-sm">
              4 SIZES
            </span>
          )}
          {image.is_cover && (
            <span className="bg-amber-500 text-white text-[9px] px-1.5 py-0.5 rounded font-bold shadow-sm">
              COVER
            </span>
          )}
        </div>
      </div>

      {/* Hover Overlay Actions */}
      <div className="absolute inset-0 bg-black/60 opacity-0 transition-opacity group-hover:opacity-100 flex flex-col justify-between p-3">
        <div className="flex justify-end gap-1">
          {!image.is_cover && (
            <Button
              size="sm"
              variant="secondary"
              className="h-7 text-[10px] px-2 bg-background/80 hover:bg-background"
              onClick={(e) => {
                e.stopPropagation()
                onSetCover()
              }}
            >
              Set Cover
            </Button>
          )}
        </div>

        <div className="flex items-center justify-center gap-2">
          <Button
            size="sm"
            variant="default"
            className="h-8 text-xs gap-1.5"
            onClick={(e) => {
              e.stopPropagation()
              onEdit()
            }}
          >
            {titles.pages.gallery.editButton}
          </Button>
          <Button
            size="sm"
            variant="destructive"
            className="h-8 w-8 p-0"
            onClick={(e) => {
              e.stopPropagation()
              onDelete()
            }}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>

        {/* Title bottom strip */}
        <div className="text-[11px] text-white line-clamp-1 text-center font-medium drop-shadow">
          {image.title || image.alt_text}
        </div>
      </div>
    </div>
  )
}
