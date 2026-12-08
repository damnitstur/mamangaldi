import React, { useEffect, useCallback } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldSet,
} from '@/components/ui/field'
import { ChevronLeft, ChevronRight, ExternalLink, Trash2 } from 'lucide-react'
import { GalleryImage } from '@/api/GalleryApiClient'
import titles from '@/config/titles.json'

interface GalleryLightboxModalProps {
  isOpen: boolean
  onClose: () => void
  currentIndex: number | null
  images: GalleryImage[]
  onPrev: () => void
  onNext: () => void
  editingImageId: number | null
  editTitle: string
  editCategory: string
  editDescription: string
  editSortOrder: number
  editIsFeatured: boolean
  editIsCover: boolean
  hasUnsavedChanges: boolean
  onChangeField: (field: string, value: any) => void
  onResetTitle: () => void
  onSaveToDraft: () => void
  onDelete: (imageId: number) => void
}

export function GalleryLightboxModal({
  isOpen,
  onClose,
  currentIndex,
  images,
  onPrev,
  onNext,
  editingImageId,
  editTitle,
  editCategory,
  editDescription,
  editSortOrder,
  editIsFeatured,
  editIsCover,
  hasUnsavedChanges,
  onChangeField,
  onResetTitle,
  onSaveToDraft,
  onDelete,
}: GalleryLightboxModalProps) {
  const getPreviewUrl = useCallback((img: GalleryImage) => {
    if (img.sizes?.thumbnail) return img.sizes.thumbnail
    if (img.sizes?.medium) return img.sizes.medium
    if (img.sizes?.high) return img.sizes.high
    if (img.sizes?.original) return img.sizes.original
    const raw = img.image_url || img.url || ''
    if (raw.startsWith('http://') || raw.startsWith('https://')) return raw
    const path = raw.startsWith('/') ? raw : `/${raw}`
    return path.startsWith('/storage/') ? path : `/storage${path}`
  }, [])

  // Preload adjacent thumbnails for instant Prev/Next switching
  useEffect(() => {
    if (!isOpen || currentIndex === null) return
    const candidates = [
      images[currentIndex - 1],
      images[currentIndex + 1],
      images[currentIndex + 2],
    ].filter((img): img is GalleryImage => Boolean(img))

    candidates.forEach((img) => {
      const url = getPreviewUrl(img)
      if (url) {
        const preloader = new window.Image()
        preloader.decoding = 'async'
        preloader.src = url
      }
    })
  }, [isOpen, currentIndex, images, getPreviewUrl])

  if (currentIndex === null || !images[currentIndex]) return null

  const currentImage = images[currentIndex]
  const isEditingThis = editingImageId === currentImage.id
  const previewUrl = getPreviewUrl(currentImage)

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="!w-full !max-w-max max-sm:h-full max-sm:overflow-y-auto">
        <div className="grid max-sm:grid-cols-1 lg:grid-cols-[1fr_0.5fr] gap-4">
          {/* Image Viewer Section */}
          <div className="relative flex items-center justify-center basis-2/3 min-h-[360px] bg-black/5 rounded-lg overflow-hidden">
            {currentIndex > 0 && (
              <Button
                size="icon"
                className="absolute left-4 top-1/2 -translate-y-1/2 z-10 shadow"
                onClick={onPrev}
              >
                <ChevronLeft className="h-5 w-5" />
              </Button>
            )}

            <img
              key={currentImage.id}
              src={previewUrl}
              alt={currentImage.title || currentImage.alt_text}
              decoding="async"
              className="max-w-full max-h-[calc(90vh-128px)] object-contain rounded-lg shadow-lg"
            />

            {/* Multi-Size Badges & Direct Links to R2 */}
            {currentImage.sizes && (
              <div className="absolute top-4 left-4 flex flex-wrap gap-1.5 bg-black/75 backdrop-blur-md p-2 rounded-lg border border-white/20 shadow-lg z-10">
                <span className="text-[10px] text-white/70 font-medium self-center px-1">
                  4 Resolusi WebP:
                </span>
                {Object.entries(currentImage.sizes).map(([sz, szUrl]) => (
                  <a
                    key={sz}
                    href={szUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[10px] bg-white/20 hover:bg-white/40 text-white px-2 py-0.5 rounded flex items-center gap-1 font-mono transition-colors"
                    title={`Buka file ${sz} di tab baru`}
                  >
                    <span className="capitalize">{sz}</span>
                    <ExternalLink className="h-2.5 w-2.5 opacity-80" />
                  </a>
                ))}
              </div>
            )}

            {currentIndex < images.length - 1 && (
              <Button
                size="icon"
                className="absolute right-4 top-1/2 -translate-y-1/2 z-10 shadow"
                onClick={onNext}
              >
                <ChevronRight className="h-5 w-5" />
              </Button>
            )}

            <Badge className="absolute bottom-4 left-4 z-10">
              {currentIndex + 1} / {images.length}
            </Badge>
          </div>

          {/* Side Panel: Metadata Editor */}
          <div className="flex flex-col basis-1/3">
            {/* Header */}
            <DialogHeader className="px-4 py-3 border-b">
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle>{titles.pages.gallery.editPhoto}</DialogTitle>
                  <DialogDescription className="truncate max-w-[240px]">
                    {currentImage.title || currentImage.alt_text}
                  </DialogDescription>
                </div>
                {hasUnsavedChanges && <Badge variant="secondary">Unsaved</Badge>}
              </div>
            </DialogHeader>

            {/* Form */}
            <ScrollArea className="flex-1 px-4 py-4 max-h-[calc(90vh-200px)]">
              <FieldGroup>
                <FieldSet className="w-full max-w-sm">
                  <FieldGroup>
                    {/* Title */}
                    <Field>
                      <FieldLabel>{titles.pages.gallery.titleLabel}</FieldLabel>
                      <Input
                        value={isEditingThis ? editTitle : currentImage.title || ''}
                        onChange={(e) => onChangeField('title', e.target.value)}
                      />
                      <Button
                        variant="link"
                        size="sm"
                        className="h-auto p-0 text-xs self-start"
                        onClick={onResetTitle}
                      >
                        Reset Judul Otomatis
                      </Button>
                    </Field>

                    {/* Category */}
                    <Field>
                      <FieldLabel>{titles.pages.gallery.categoryLabel}</FieldLabel>
                      <Select
                        value={isEditingThis ? editCategory : currentImage.category || 'general'}
                        onValueChange={(val) => onChangeField('category', val)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih kategori" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {Object.entries(titles.pages.gallery.categories).map(([key, label]) => (
                              <SelectItem key={key} value={key}>
                                {label}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>

                    {/* Description */}
                    <Field>
                      <FieldLabel>{titles.pages.gallery.descriptionLabel}</FieldLabel>
                      <Textarea
                        rows={3}
                        value={isEditingThis ? editDescription : currentImage.description || ''}
                        onChange={(e) => onChangeField('description', e.target.value)}
                        placeholder="Deskripsi foto opsional..."
                      />
                    </Field>

                    {/* Featured Checkbox */}
                    <Field orientation="horizontal">
                      <Checkbox
                        checked={isEditingThis ? editIsFeatured : currentImage.is_featured}
                        onCheckedChange={(val) => onChangeField('is_featured', !!val)}
                      />
                      <FieldLabel className="cursor-pointer">
                        {titles.pages.gallery.markFeatured}
                      </FieldLabel>
                    </Field>

                    {/* Cover Checkbox */}
                    <Field orientation="horizontal">
                      <Checkbox
                        checked={isEditingThis ? editIsCover : currentImage.is_cover}
                        onCheckedChange={(val) => onChangeField('is_cover', !!val)}
                      />
                      <FieldLabel className="cursor-pointer">
                        {titles.pages.gallery.markCover}
                      </FieldLabel>
                    </Field>
                  </FieldGroup>
                </FieldSet>

                <Separator className="my-2" />

                {/* Actions: Save to draft & Delete */}
                <Field orientation="horizontal" className="justify-between gap-2">
                  <Button
                    onClick={onSaveToDraft}
                    disabled={editingImageId === null}
                    className="flex-1"
                  >
                    {editingImageId === null ? 'Tidak ada perubahan' : 'Simpan ke Draf'}
                  </Button>

                  <Button
                    variant="destructive"
                    size="icon"
                    onClick={() => onDelete(currentImage.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </Field>
              </FieldGroup>
            </ScrollArea>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
