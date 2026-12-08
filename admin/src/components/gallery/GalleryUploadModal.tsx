import React, { useRef } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Progress } from '@/components/ui/progress'
import {
  Upload,
  AlertCircle,
  Loader2,
  Layers,
  CloudUpload,
} from 'lucide-react'
import { GALLERY_CATEGORIES, formatBytes } from './galleryConstants'
import { GalleryStagedItemCard } from './GalleryStagedItemCard'
import { useGalleryUploadQueue } from './useGalleryUploadQueue'

interface GalleryUploadModalProps {
  isOpen: boolean
  onClose: () => void
  villaId: number
  villaName: string
  villaSlug: string
  currentPhotoCount: number
  maxQuota?: number
  onUploadSuccess: () => void
}

export function GalleryUploadModal({
  isOpen,
  onClose,
  villaId,
  villaName,
  villaSlug,
  currentPhotoCount,
  maxQuota = 40,
  onUploadSuccess,
}: GalleryUploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const {
    stagedFiles,
    isResizing,
    isUploading,
    uploadProgressText,
    error,
    bulkCategory,
    setBulkCategory,
    isQuotaFull,
    totalCompressedBytes,
    readyCount,
    handleClose,
    handleFileSelect,
    handleUpdateCategory,
    handleApplyBulkCategory,
    handleUpdateAltText,
    handleUpdateCover,
    handleRemoveStaged,
    handleSaveAndUpload,
  } = useGalleryUploadQueue({
    villaId,
    villaName,
    currentPhotoCount,
    maxQuota,
    onUploadSuccess,
    onClose,
  })

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-4xl max-h-[92vh] flex flex-col p-0 overflow-hidden">
        {/* Header */}
        <DialogHeader className="p-6 pb-4 border-b bg-muted/20">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <DialogTitle className="text-xl flex items-center gap-2">
                <CloudUpload className="h-5 w-5 text-primary" />
                Upload & Optimasi Galeri ({villaName})
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-1">
                Setiap foto otomatis di-resize ke 4 variasi ukuran WebP & disimpan terstruktur di Cloudflare R2
              </DialogDescription>
            </div>

            {/* Quota Indicator Badge */}
            <div className="flex items-center gap-2 bg-background border rounded-lg px-3 py-1.5 shadow-sm">
              <div className="text-xs">
                <span className="text-muted-foreground">Kuota Foto: </span>
                <span className={`font-semibold ${isQuotaFull ? 'text-destructive' : 'text-primary'}`}>
                  {currentPhotoCount + stagedFiles.length} / {maxQuota}
                </span>
              </div>
              <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    isQuotaFull ? 'bg-destructive' : 'bg-primary'
                  }`}
                  style={{
                    width: `${Math.min(100, ((currentPhotoCount + stagedFiles.length) / maxQuota) * 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </DialogHeader>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="bg-destructive/10 border border-destructive/20 text-destructive rounded-lg p-3 text-sm flex items-start gap-2">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <div className="flex-1">{error}</div>
            </div>
          )}

          {/* Upload Dropzone */}
          <div
            onClick={() => !isResizing && !isUploading && !isQuotaFull && fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer ${
              isQuotaFull
                ? 'border-destructive/40 bg-destructive/5 cursor-not-allowed opacity-60'
                : isResizing || isUploading
                ? 'border-primary/40 bg-primary/5 cursor-wait'
                : 'border-muted-foreground/25 hover:border-primary/60 hover:bg-muted/30'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={(e) => handleFileSelect(Array.from(e.target.files || []))}
              className="hidden"
              disabled={isQuotaFull || isResizing || isUploading}
            />

            <div className="flex flex-col items-center justify-center gap-2">
              <div className="p-3 bg-primary/10 text-primary rounded-full">
                <Upload className="h-6 w-6" />
              </div>
              <div className="font-medium text-sm">
                {isQuotaFull
                  ? 'Batas Kuota Tercapai (40/40)'
                  : 'Klik atau Seret Foto ke Sini (Maks. 5–10 Foto per Upload)'}
              </div>
              <p className="text-xs text-muted-foreground max-w-md">
                Format yang didukung: JPG, PNG, WebP. Sistem akan me-generate 4 resolusi WebP:
                <br />
                <span className="font-semibold text-foreground">Thumbnail (360px)</span> •{' '}
                <span className="font-semibold text-foreground">Medium (768px)</span> •{' '}
                <span className="font-semibold text-foreground">High (1440px)</span> •{' '}
                <span className="font-semibold text-foreground">Original (2048px)</span>
              </p>
            </div>
          </div>

          {/* Background Resize Progress Banner */}
          {isResizing && (
            <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-primary flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  Sedang me-resize foto di background...
                </span>
                <span className="text-muted-foreground">
                  {readyCount} dari {stagedFiles.length} foto selesai
                </span>
              </div>
              <Progress
                value={stagedFiles.length > 0 ? (readyCount / stagedFiles.length) * 100 : 0}
                className="h-2"
              />
            </div>
          )}

          {/* Staged Photos Section */}
          {stagedFiles.length > 0 && (
            <div className="space-y-4">
              {/* Batch category toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-muted/40 p-3 rounded-xl border">
                <div className="flex items-center gap-2 text-xs font-medium">
                  <Layers className="h-4 w-4 text-primary" />
                  <span>Daftar Foto Siap ({stagedFiles.length} foto)</span>
                  {totalCompressedBytes > 0 && (
                    <Badge variant="secondary" className="text-[10px] font-normal">
                      Total WebP: {formatBytes(totalCompressedBytes)}
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Terapkan Kategori ke Semua:</span>
                  <Select value={bulkCategory} onValueChange={setBulkCategory}>
                    <SelectTrigger className="h-8 w-44 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {GALLERY_CATEGORIES.map((cat) => (
                        <SelectItem key={cat.value} value={cat.value} className="text-xs">
                          {cat.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleApplyBulkCategory}
                    className="h-8 text-xs"
                    disabled={isResizing || isUploading}
                  >
                    Terapkan
                  </Button>
                </div>
              </div>

              {/* Photo Cards Grid */}
              <div className="space-y-3">
                {stagedFiles.map((item, index) => (
                  <GalleryStagedItemCard
                    key={item.id}
                    item={item}
                    index={index}
                    villaSlug={villaSlug}
                    isUploading={isUploading}
                    onUpdateCategory={handleUpdateCategory}
                    onUpdateAltText={handleUpdateAltText}
                    onUpdateCover={handleUpdateCover}
                    onRemove={handleRemoveStaged}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Uploading indicator */}
        {isUploading && (
          <div className="px-6 py-3 bg-primary/10 border-t flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 font-medium text-primary">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              {uploadProgressText}
            </span>
          </div>
        )}

        {/* Footer */}
        <DialogFooter className="p-4 border-t bg-muted/10 flex flex-row items-center justify-between sm:justify-between">
          <div className="text-xs text-muted-foreground">
            {readyCount > 0 ? (
              <span>
                <strong className="text-foreground">{readyCount}</strong> foto siap disimpan ke Cloudflare R2
              </span>
            ) : (
              <span>Pilih foto untuk mulai me-resize</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClose}
              disabled={isUploading}
            >
              Batal
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={handleSaveAndUpload}
              disabled={isUploading || isResizing || readyCount === 0}
              className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Mengunggah ke R2...
                </>
              ) : (
                <>
                  <CloudUpload className="h-4 w-4" />
                  Simpan & Kirim ke Cloudflare ({readyCount})
                </>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
