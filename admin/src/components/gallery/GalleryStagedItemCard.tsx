import React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  CheckCircle2,
  Loader2,
  Trash2,
  FileImage,
  FolderTree,
} from 'lucide-react'
import {
  MultiSizeImageItem,
  SIZE_CONFIGS,
} from '@/utils/multiSizeConverter'
import { GALLERY_CATEGORIES, formatBytes } from './galleryConstants'

interface GalleryStagedItemCardProps {
  item: MultiSizeImageItem
  index: number
  villaSlug: string
  isUploading: boolean
  onUpdateCategory: (id: string, category: string) => void
  onUpdateAltText: (id: string, altText: string) => void
  onUpdateCover: (id: string, isCover: boolean) => void
  onRemove: (id: string) => void
}

export function GalleryStagedItemCard({
  item,
  index,
  villaSlug,
  isUploading,
  onUpdateCategory,
  onUpdateAltText,
  onUpdateCover,
  onRemove,
}: GalleryStagedItemCardProps) {
  const previewSrc =
    item.sizes.thumbnail?.previewUrl ||
    item.sizes.medium?.previewUrl ||
    ''

  return (
    <div className="border rounded-xl p-3 bg-card flex flex-col md:flex-row gap-4 items-start md:items-center hover:border-primary/40 transition-all shadow-sm">
      {/* Thumbnail Preview with Status Overlay */}
      <div className="relative w-24 h-24 rounded-lg overflow-hidden bg-muted shrink-0 border">
        {previewSrc ? (
          <img
            src={previewSrc}
            alt={item.originalFileName}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground">
            {item.status === 'resizing' ? (
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            ) : (
              <FileImage className="h-6 w-6 opacity-40" />
            )}
          </div>
        )}

        {item.isCover && (
          <div className="absolute top-1 left-1 bg-primary text-primary-foreground text-[9px] px-1.5 py-0.5 rounded font-bold shadow">
            COVER
          </div>
        )}
      </div>

      {/* Photo Details & Controls */}
      <div className="flex-1 space-y-2 min-w-0 w-full">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            className="text-xs font-semibold truncate max-w-[280px]"
            title={item.originalFileName}
          >
            {index + 1}. {item.originalFileName}
          </div>
          <span className="text-[11px] text-muted-foreground">
            Asli: {formatBytes(item.originalSizeBytes)}
          </span>
        </div>

        {/* 4 Sizes Progress Indicators */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 py-1">
          {SIZE_CONFIGS.map((cfg) => {
            const isDone = item.completedSizes.includes(cfg.key)
            const isCurrent = item.currentSizeStep === cfg.key && !isDone
            const sizeObj = item.sizes[cfg.key]

            return (
              <div
                key={cfg.key}
                className={`text-[11px] px-2 py-1 rounded flex items-center justify-between border ${
                  isDone
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                    : isCurrent
                    ? 'bg-primary/10 border-primary/30 text-primary animate-pulse'
                    : 'bg-muted/40 border-muted text-muted-foreground'
                }`}
              >
                <span className="capitalize font-medium">{cfg.key}</span>
                {isDone ? (
                  <span className="flex items-center gap-1 font-mono text-[10px]">
                    {sizeObj?.sizeBytes ? formatBytes(sizeObj.sizeBytes) : '✓'}
                    <CheckCircle2 className="h-3 w-3" />
                  </span>
                ) : isCurrent ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <span className="text-[10px] opacity-60">Wait</span>
                )}
              </div>
            )
          })}
        </div>

        {/* Staging Fields: Category, Caption & Cover */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1 items-center">
          {/* Category Select */}
          <div className="sm:col-span-4">
            <Select
              value={item.category}
              onValueChange={(val) => onUpdateCategory(item.id, val)}
              disabled={isUploading}
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="Kategori..." />
              </SelectTrigger>
              <SelectContent>
                {GALLERY_CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value} className="text-xs">
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Caption / Alt Text */}
          <div className="sm:col-span-5">
            <Input
              value={item.altText}
              onChange={(e) => onUpdateAltText(item.id, e.target.value)}
              placeholder="Deskripsi / Alt text..."
              className="h-8 text-xs"
              disabled={isUploading}
            />
          </div>

          {/* Cover Checkbox */}
          <div className="sm:col-span-3 flex items-center gap-2">
            <Checkbox
              id={`cover-${item.id}`}
              checked={item.isCover}
              onCheckedChange={(c) => onUpdateCover(item.id, !!c)}
              disabled={isUploading}
            />
            <Label
              htmlFor={`cover-${item.id}`}
              className="text-xs cursor-pointer font-normal"
            >
              Jadikan Cover
            </Label>
          </div>
        </div>

        {/* R2 Destination Path Preview */}
        <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-mono bg-muted/30 px-2 py-0.5 rounded border border-dashed">
          <FolderTree className="h-3 w-3 text-primary shrink-0" />
          <span className="truncate">
            villas/{villaSlug}/{item.category}/[size]/{item.category}-N.webp
          </span>
        </div>
      </div>

      {/* Remove Button */}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => onRemove(item.id)}
        disabled={isUploading}
        className="text-muted-foreground hover:text-destructive h-8 w-8 shrink-0"
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  )
}
