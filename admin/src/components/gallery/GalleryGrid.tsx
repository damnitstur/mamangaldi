import React from 'react'
import { Button } from '@/components/ui/button'
import { Loader2, Upload, Image as ImageIcon } from 'lucide-react'
import { GalleryImage } from '@/api/GalleryApiClient'
import { GalleryItemCard } from './GalleryItemCard'
import titles from '@/config/titles.json'

interface GalleryGridProps {
  images: GalleryImage[]
  draftImages: GalleryImage[]
  loading: boolean
  hasUnsavedChanges: boolean
  categoryFilter: string
  gridItemRefs: React.MutableRefObject<(HTMLDivElement | null)[]>
  onOpenLightbox: (filteredIndex: number) => void
  onEdit: (image: GalleryImage) => void
  onDelete: (imageId: number) => void
  onSetCover: (imageId: number) => void
  onOpenUploadModal: () => void
}

export function GalleryGrid({
  images,
  draftImages,
  loading,
  hasUnsavedChanges,
  categoryFilter,
  gridItemRefs,
  onOpenLightbox,
  onEdit,
  onDelete,
  onSetCover,
  onOpenUploadModal,
}: GalleryGridProps) {
  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (images.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground flex flex-col items-center gap-3">
        <ImageIcon className="h-10 w-10 text-muted-foreground/40" />
        <p className="text-sm">
          {categoryFilter === 'all'
            ? titles.pages.gallery.noImages
            : `Tidak ada foto di kategori "${categoryFilter.replace(/-/g, ' ')}"`}
        </p>
        {categoryFilter === 'all' && (
          <Button
            variant="outline"
            size="sm"
            onClick={onOpenUploadModal}
            className="gap-2 mt-2"
          >
            <Upload className="h-4 w-4" />
            Mulai Upload Foto Pertama
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      {images.map((image, filteredIndex) => {
        const originalIndex = draftImages.findIndex((img) => img.id === image.id)

        return (
          <GalleryItemCard
            key={image.id}
            image={image}
            hasUnsavedChanges={hasUnsavedChanges}
            innerRef={(el) => {
              if (el && originalIndex >= 0) {
                gridItemRefs.current[originalIndex] = el
              }
            }}
            onClick={() => onOpenLightbox(filteredIndex)}
            onEdit={() => onEdit(image)}
            onDelete={() => onDelete(image.id)}
            onSetCover={() => onSetCover(image.id)}
          />
        )
      })}
    </div>
  )
}
