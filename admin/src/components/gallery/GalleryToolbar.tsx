import React from 'react'
import { CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Loader2, Upload, Image as ImageIcon } from 'lucide-react'
import titles from '@/config/titles.json'

interface GalleryToolbarProps {
  totalPhotos: number
  maxQuota?: number
  hasUnsavedChanges: boolean
  savingEdits: boolean
  onOpenUploadModal: () => void
  onSaveAllChanges: () => void
  onDiscardChanges: () => void
  onDeleteAll: () => void
}

export function GalleryToolbar({
  totalPhotos,
  maxQuota = 40,
  hasUnsavedChanges,
  savingEdits,
  onOpenUploadModal,
  onSaveAllChanges,
  onDiscardChanges,
  onDeleteAll,
}: GalleryToolbarProps) {
  const isQuotaFull = totalPhotos >= maxQuota
  const quotaPercent = Math.min(100, (totalPhotos / maxQuota) * 100)

  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      {/* Title & Quota */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-3">
          <CardTitle className="text-lg font-bold flex items-center gap-2">
            <ImageIcon className="h-5 w-5 text-primary" />
            {titles.pages.gallery.galleryImages} ({totalPhotos} Foto)
          </CardTitle>

          {/* Quota Indicator Badge */}
          <div className="flex items-center gap-2 bg-muted/70 border rounded-lg px-2.5 py-1 text-xs">
            <span className="text-muted-foreground font-normal">Kuota:</span>
            <span
              className={`font-semibold font-mono ${
                isQuotaFull ? 'text-destructive font-bold' : 'text-foreground'
              }`}
            >
              {totalPhotos} / {maxQuota} Foto
            </span>
            <div className="w-12 h-1.5 bg-muted rounded-full overflow-hidden">
              <div
                className={`h-full transition-all ${
                  isQuotaFull ? 'bg-destructive' : 'bg-primary'
                }`}
                style={{ width: `${quotaPercent}%` }}
              />
            </div>
            {isQuotaFull && (
              <Badge variant="destructive" className="text-[9px] py-0 px-1 font-bold">
                PENUH
              </Badge>
            )}
          </div>
        </div>

        {hasUnsavedChanges && (
          <p className="text-xs text-amber-600 dark:text-amber-300 font-medium">
            ⚠️ Ada perubahan urutan/metadata yang belum disimpan
          </p>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Tombol Upload Baru */}
        <Button
          onClick={onOpenUploadModal}
          disabled={isQuotaFull}
          size="sm"
          className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2 font-medium shadow-sm"
        >
          <Upload className="h-4 w-4" />
          Upload Foto (Multi-Resolusi)
        </Button>

        {hasUnsavedChanges && (
          <>
            <Button
              onClick={onSaveAllChanges}
              disabled={savingEdits}
              variant="default"
              size="sm"
            >
              {savingEdits ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>Save All Changes</>
              )}
            </Button>
            <Button
              onClick={onDiscardChanges}
              disabled={savingEdits}
              variant="outline"
              size="sm"
            >
              Discard
            </Button>
          </>
        )}

        {totalPhotos > 0 && !hasUnsavedChanges && (
          <Button
            variant="destructive"
            size="sm"
            onClick={onDeleteAll}
          >
            {titles.pages.gallery.deleteAllButton} ({totalPhotos})
          </Button>
        )}
      </div>
    </div>
  )
}
