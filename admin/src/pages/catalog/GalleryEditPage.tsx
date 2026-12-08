import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { ProtectedPage } from '@/components/ProtectedPage'
import { AdminLayout } from '@/components/layouts/AdminLayout'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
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
import {
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  ExternalLink,
  Trash2,
  Loader2,
  AlertCircle,
  Save,
  RotateCcw,
} from 'lucide-react'
import { galleryApiClient, GalleryImage } from '@/api/GalleryApiClient'
import { useAuth } from '@/context/AuthContext'
import titles from '@/config/titles.json'
import {
  GALLERY_CATEGORIES,
  GALLERY_SELECTED_VILLA_KEY,
} from '@/components/gallery/galleryConstants'
import { generateAutoTitle } from '@/utils/GalleryAutoOrdering'

interface PhotoDraft {
  title: string
  category: string
  description: string
  sort_order: number
  is_featured: boolean
  is_cover: boolean
}

function getBaseValues(img: GalleryImage): PhotoDraft {
  return {
    title: img.title || img.alt_text || '',
    category: (img.category || 'general').toLowerCase(),
    description: img.description || '',
    sort_order: img.sort_order || 1,
    is_featured: Boolean(img.is_featured),
    is_cover: Boolean(img.is_cover),
  }
}

function isSameDraft(a: PhotoDraft, b: PhotoDraft): boolean {
  return (
    a.title === b.title &&
    a.category === b.category &&
    a.description === b.description &&
    a.sort_order === b.sort_order &&
    a.is_featured === b.is_featured &&
    a.is_cover === b.is_cover
  )
}

export default function GalleryEditPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { villaSlug, mediaId } = useParams<{ villaSlug: string; mediaId: string }>()
  const { user, isLoading: authLoading } = useAuth()

  // All gallery images for this villa (for prev/next navigation)
  const [images, setImages] = useState<GalleryImage[]>([])
  // Multi-photo local drafts keyed by mediaId (persists across Next/Prev!)
  const [drafts, setDrafts] = useState<Record<number, PhotoDraft>>({})
  const [loadingGallery, setLoadingGallery] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Current image derived from params
  const currentMediaId = mediaId ? parseInt(mediaId) : null
  const currentImage = useMemo(
    () => images.find((img) => img.id === currentMediaId) ?? null,
    [images, currentMediaId]
  )
  const currentIndex = useMemo(
    () => images.findIndex((img) => img.id === currentMediaId),
    [images, currentMediaId]
  )
  const prevImage = currentIndex > 0 ? images[currentIndex - 1] : null
  const nextImage = currentIndex < images.length - 1 ? images[currentIndex + 1] : null

  // Effective values for current photo (draft if edited, else original server data)
  const currentValues = useMemo<PhotoDraft>(() => {
    if (!currentImage) {
      return {
        title: '',
        category: 'general',
        description: '',
        sort_order: 1,
        is_featured: false,
        is_cover: false,
      }
    }
    return drafts[currentImage.id] ?? getBaseValues(currentImage)
  }, [currentImage, drafts])

  const changedIds = useMemo(
    () => Object.keys(drafts).map(Number),
    [drafts]
  )
  const changedCount = changedIds.length
  const isCurrentDirty = currentImage ? Boolean(drafts[currentImage.id]) : false

  // Persist active villa to localStorage so returning to /gallery selects the same villa
  useEffect(() => {
    if (images.length > 0 && images[0].property_id) {
      try {
        localStorage.setItem(GALLERY_SELECTED_VILLA_KEY, String(images[0].property_id))
      } catch {}
    } else if (villaSlug) {
      try {
        localStorage.setItem(GALLERY_SELECTED_VILLA_KEY, villaSlug)
      } catch {}
    }
  }, [images, villaSlug])

  // Load gallery images for the villa
  useEffect(() => {
    if (!villaSlug) return
    setLoadingGallery(true)
    setDrafts({})
    galleryApiClient
      .getGallery(villaSlug as any)
      .then((imgs) => setImages(imgs))
      .catch((err) => setError(`Gagal memuat galeri: ${err.message}`))
      .finally(() => setLoadingGallery(false))
  }, [villaSlug])

  // Clear transient alerts when switching photos (keep drafts intact!)
  useEffect(() => {
    setError('')
    setSuccess('')
  }, [currentImage?.id])

  const handleBackToGallery = useCallback(() => {
    if (
      changedCount > 0 &&
      !window.confirm(
        `Masih ada ${changedCount} foto di draf yang belum disimpan. Yakin kembali ke Gallery tanpa menyimpan?`
      )
    ) {
      return
    }
    navigate('/gallery')
  }, [changedCount, navigate])

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const active = document.activeElement
      const isTyping =
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        active?.getAttribute('role') === 'combobox' ||
        active?.getAttribute('contenteditable') === 'true'
      if (isTyping) return

      if (e.key === 'ArrowRight' && nextImage) {
        navigate(`/gallery/${villaSlug}/${nextImage.id}`)
      } else if (e.key === 'ArrowLeft' && prevImage) {
        navigate(`/gallery/${villaSlug}/${prevImage.id}`)
      } else if (e.key === 'Escape') {
        handleBackToGallery()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [villaSlug, prevImage, nextImage, navigate, handleBackToGallery])

  // Redirect if not authed
  useEffect(() => {
    if (!authLoading && !user) navigate('/login')
  }, [user, authLoading, navigate])

  // Update a field in draft for the current photo (auto-clean if reverted to original)
  const updateCurrentDraft = useCallback(
    (patch: Partial<PhotoDraft>) => {
      if (!currentImage) return
      const targetId = currentImage.id
      const base = getBaseValues(currentImage)

      setDrafts((prev) => {
        const nextMap: Record<number, PhotoDraft> = { ...prev }
        const existing = nextMap[targetId] ?? base
        const updated: PhotoDraft = { ...existing, ...patch }

        // If setting this photo as cover, unset cover on any other photo
        if (patch.is_cover === true) {
          for (const img of images) {
            if (img.id === targetId) continue
            const imgBase = getBaseValues(img)
            const imgCurrent = nextMap[img.id] ?? imgBase
            if (imgCurrent.is_cover) {
              const cleared = { ...imgCurrent, is_cover: false }
              if (isSameDraft(cleared, imgBase)) {
                delete nextMap[img.id]
              } else {
                nextMap[img.id] = cleared
              }
            }
          }
        }

        if (isSameDraft(updated, base)) {
          delete nextMap[targetId]
        } else {
          nextMap[targetId] = updated
        }
        return nextMap
      })
    },
    [currentImage, images]
  )

  const handleDiscardAllDrafts = () => {
    if (changedCount === 0) return
    if (!window.confirm(`Batalkan draf perubahan pada ${changedCount} foto?`)) return
    setDrafts({})
    setError('')
    setSuccess('')
  }

  // Save ONLY photos that actually changed in a single batch-update request
  const handleSaveAll = async () => {
    if (!currentImage || !villaSlug) return
    if (changedCount === 0) {
      setSuccess('Tidak ada perubahan untuk disimpan.')
      setTimeout(() => setSuccess(''), 2000)
      return
    }

    try {
      setSaving(true)
      setError('')
      const villaId = currentImage.property_id

      const changedPayload = changedIds.map((id) => {
        const d = drafts[id]
        return {
          id,
          property_id: villaId,
          title: d.title,
          alt_text: d.title,
          category: d.category,
          description: d.description,
          sort_order: d.sort_order,
          is_featured: d.is_featured,
          is_cover: d.is_cover,
        }
      })

      await galleryApiClient.batchUpdateGalleryImages(villaId, changedPayload)

      // Apply saved changes to local images list
      const updatedImages = images.map((img) => {
        const d = drafts[img.id]
        if (!d) return img
        return {
          ...img,
          title: d.title,
          alt_text: d.title,
          category: d.category,
          description: d.description,
          sort_order: d.sort_order,
          is_featured: d.is_featured,
          is_cover: d.is_cover,
        }
      })

      setImages(updatedImages)
      setDrafts({})
      queryClient.setQueryData(['property-media', villaId], updatedImages)
      queryClient.invalidateQueries({ queryKey: ['property-media', villaId] })

      try {
        localStorage.setItem(GALLERY_SELECTED_VILLA_KEY, String(villaId))
      } catch {}

      setSuccess(`Berhasil menyimpan perubahan untuk ${changedPayload.length} foto!`)
      setTimeout(() => {
        setSuccess('')
        navigate('/gallery')
      }, 900)
    } catch (err: any) {
      setError(`Gagal menyimpan: ${err.response?.data?.message || err.message}`)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!currentImage || !villaSlug) return
    if (!window.confirm(titles.pages.gallery.deleteConfirm)) return
    try {
      setDeleting(true)
      setError('')
      const villaId = currentImage.property_id
      await galleryApiClient.deleteGalleryImage(villaId, currentImage.id)
      // Remove deleted image from local state & drafts
      setImages((prev) => prev.filter((img) => img.id !== currentImage.id))
      setDrafts((prev) => {
        const next = { ...prev }
        delete next[currentImage.id]
        return next
      })
      queryClient.invalidateQueries({ queryKey: ['property-media', villaId] })

      // Navigate to next, prev, or back to gallery
      if (nextImage) {
        navigate(`/gallery/${villaSlug}/${nextImage.id}`, { replace: true })
      } else if (prevImage) {
        navigate(`/gallery/${villaSlug}/${prevImage.id}`, { replace: true })
      } else {
        navigate('/gallery')
      }
    } catch (err: any) {
      setError(`Gagal menghapus: ${err.message}`)
    } finally {
      setDeleting(false)
    }
  }

  const getPreviewUrl = useCallback((img: GalleryImage) => {
    if (img.sizes?.thumbnail) return img.sizes.thumbnail
    if (img.sizes?.medium) return img.sizes.medium
    if (img.sizes?.high) return img.sizes.high
    if (img.sizes?.original) return img.sizes.original
    return img.image_url || img.url || ''
  }, [])

  // Preload adjacent thumbnails (prev + next 2) so Next/Prev navigation feels instant
  useEffect(() => {
    if (currentIndex < 0 || images.length === 0) return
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
  }, [currentIndex, images, getPreviewUrl])

  if (authLoading || loadingGallery) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!user) return null

  if (!currentImage) {
    return (
      <ProtectedPage requiredPermissions={['ViewAny:Gallery']}>
        <AdminLayout title="Edit Foto" contentClassName="flex flex-col gap-4">
          <div className="flex flex-col items-center justify-center py-24 gap-4 text-muted-foreground">
            <AlertCircle className="h-10 w-10" />
            <p>Foto tidak ditemukan.</p>
            <Button variant="outline" onClick={() => navigate('/gallery')}>
              <ArrowLeft className="h-4 w-4 mr-2" /> Kembali ke Gallery
            </Button>
          </div>
        </AdminLayout>
      </ProtectedPage>
    )
  }

  const previewUrl = getPreviewUrl(currentImage)

  return (
    <ProtectedPage requiredPermissions={['ViewAny:Gallery']}>
      <AdminLayout title="Edit Foto" contentClassName="flex flex-col gap-4">
        {/* Top Navigation Bar */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={handleBackToGallery}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Gallery
            </Button>
            <div className="text-sm text-muted-foreground hidden sm:block">
              <span className="font-medium capitalize">{villaSlug?.replace(/-/g, ' ')}</span>
              {' · '}
              <span>
                {currentIndex + 1} / {images.length} foto
              </span>
            </div>
            {changedCount > 0 && (
              <div className="flex items-center gap-2">
                <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                  {changedCount} foto dalam draf
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleDiscardAllDrafts}
                  disabled={saving}
                  className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive gap-1"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Draf
                </Button>
              </div>
            )}
          </div>

          {/* Prev / Next navigation */}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!prevImage}
              onClick={() => prevImage && navigate(`/gallery/${villaSlug}/${prevImage.id}`)}
              className="gap-1.5"
            >
              <ChevronLeft className="h-4 w-4" />
              Sebelumnya
            </Button>
            <span className="text-xs text-muted-foreground font-mono px-1">
              {currentIndex + 1}/{images.length}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={!nextImage}
              onClick={() => nextImage && navigate(`/gallery/${villaSlug}/${nextImage.id}`)}
              className="gap-1.5"
            >
              Berikutnya
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Error / Success */}
        {error && (
          <div className="bg-destructive/10 border border-destructive/20 text-destructive rounded-lg p-3 text-sm flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}
        {success && (
          <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 rounded-lg p-3 text-sm font-medium">
            {success}
          </div>
        )}

        {/* Main 2-column layout */}
        <div className="grid lg:grid-cols-[1fr_400px] gap-6 items-start">
          {/* Left: Image Viewer */}
          <Card className="overflow-hidden">
            <CardContent className="p-0 relative">
              {/* Prev overlay button */}
              {prevImage && (
                <button
                  onClick={() => navigate(`/gallery/${villaSlug}/${prevImage.id}`)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 transition-all shadow-lg"
                  title="Foto sebelumnya (←)"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
              )}

              <img
                key={currentImage.id}
                src={previewUrl}
                alt={currentValues.title || currentImage.alt_text}
                decoding="async"
                className="w-full max-h-[70vh] object-contain bg-muted/40"
              />

              {/* Next overlay button */}
              {nextImage && (
                <button
                  onClick={() => navigate(`/gallery/${villaSlug}/${nextImage.id}`)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 transition-all shadow-lg"
                  title="Foto berikutnya (→)"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              )}

              {/* Multi-size links overlay */}
              {currentImage.sizes && (
                <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 bg-black/70 backdrop-blur-md p-2 rounded-lg border border-white/20 shadow-lg z-10">
                  <span className="text-[10px] text-white/60 font-medium self-center px-1">
                    4 Ukuran WebP:
                  </span>
                  {Object.entries(currentImage.sizes).map(([sz, szUrl]) => (
                    <a
                      key={sz}
                      href={szUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[10px] bg-white/20 hover:bg-white/40 text-white px-2 py-0.5 rounded flex items-center gap-1 font-mono transition-colors"
                      title={`Buka ${sz} di tab baru`}
                    >
                      <span className="capitalize">{sz}</span>
                      <ExternalLink className="h-2.5 w-2.5 opacity-80" />
                    </a>
                  ))}
                </div>
              )}

              {/* Bottom counter + badges */}
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                <Badge className="bg-black/60 text-white border-0 backdrop-blur-sm">
                  {currentIndex + 1} / {images.length}
                </Badge>
                <div className="flex gap-1">
                  {isCurrentDirty && (
                    <Badge className="bg-amber-600 border-0 text-white text-[10px]">DRAF</Badge>
                  )}
                  {currentValues.is_cover && (
                    <Badge className="bg-amber-500 border-0 text-white text-[10px]">COVER</Badge>
                  )}
                  {currentValues.is_featured && (
                    <Badge className="bg-emerald-600 border-0 text-white text-[10px]">UNGGULAN</Badge>
                  )}
                  {currentImage.sizes && (
                    <Badge className="bg-primary border-0 text-primary-foreground text-[10px]">
                      4 SIZES
                    </Badge>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Right: Edit Form */}
          <Card>
            <CardContent className="p-6 space-y-5">
              {/* Header info */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-semibold text-lg">{titles.pages.gallery.editPhoto}</h2>
                  {isCurrentDirty && (
                    <Badge variant="secondary" className="text-xs bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                      Diubah (Draf)
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground truncate">
                  {currentValues.title || currentImage.alt_text || `Foto #${currentImage.id}`}
                </p>
              </div>

              <Separator />

              <FieldGroup>
                <FieldSet className="w-full">
                  <FieldGroup>
                    {/* Category (placed right at top for quick multi-photo categorization) */}
                    <Field>
                      <FieldLabel>{titles.pages.gallery.categoryLabel}</FieldLabel>
                      <Select
                        value={currentValues.category}
                        onValueChange={(val) => updateCurrentDraft({ category: val })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih kategori" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {GALLERY_CATEGORIES.map((cat) => (
                              <SelectItem key={cat.value} value={cat.value}>
                                {cat.label}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>

                    {/* Title */}
                    <Field>
                      <FieldLabel>{titles.pages.gallery.titleLabel}</FieldLabel>
                      <Input
                        value={currentValues.title}
                        onChange={(e) => updateCurrentDraft({ title: e.target.value })}
                        placeholder="Judul foto..."
                      />
                      <Button
                        variant="link"
                        size="sm"
                        className="h-auto p-0 text-xs self-start"
                        onClick={() =>
                          updateCurrentDraft({
                            title: generateAutoTitle(currentValues.category, currentValues.is_cover),
                          })
                        }
                      >
                        Reset Judul Otomatis
                      </Button>
                    </Field>

                    {/* Description */}
                    <Field>
                      <FieldLabel>{titles.pages.gallery.descriptionLabel}</FieldLabel>
                      <Textarea
                        rows={3}
                        value={currentValues.description}
                        onChange={(e) => updateCurrentDraft({ description: e.target.value })}
                        placeholder="Deskripsi foto opsional..."
                      />
                    </Field>

                    {/* Featured */}
                    <Field orientation="horizontal">
                      <Checkbox
                        id="edit-featured"
                        checked={currentValues.is_featured}
                        onCheckedChange={(val) => updateCurrentDraft({ is_featured: !!val })}
                      />
                      <FieldLabel htmlFor="edit-featured" className="cursor-pointer">
                        {titles.pages.gallery.markFeatured}
                      </FieldLabel>
                    </Field>

                    {/* Cover */}
                    <Field orientation="horizontal">
                      <Checkbox
                        id="edit-cover"
                        checked={currentValues.is_cover}
                        onCheckedChange={(val) =>
                          updateCurrentDraft({
                            is_cover: !!val,
                            title: generateAutoTitle(currentValues.category, !!val),
                          })
                        }
                      />
                      <FieldLabel htmlFor="edit-cover" className="cursor-pointer">
                        {titles.pages.gallery.markCover}
                      </FieldLabel>
                    </Field>
                  </FieldGroup>
                </FieldSet>
              </FieldGroup>

              <Separator />

              {/* Actions */}
              <div className="flex items-center justify-between gap-3">
                <Button
                  onClick={handleSaveAll}
                  disabled={saving || deleting || changedCount === 0}
                  className="flex-1 gap-2"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Menyimpan ({changedCount} foto)...
                    </>
                  ) : changedCount > 0 ? (
                    <>
                      <Save className="h-4 w-4" />
                      Simpan Semua Perubahan ({changedCount})
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Belum Ada Perubahan
                    </>
                  )}
                </Button>

                <Button
                  variant="destructive"
                  size="icon"
                  onClick={handleDelete}
                  disabled={saving || deleting}
                  title="Hapus foto ini"
                >
                  {deleting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                </Button>
              </div>

              {/* Meta info */}
              <div className="pt-2 border-t space-y-1 text-xs text-muted-foreground font-mono">
                <div>ID: {currentImage.id}</div>
                <div>Sort: #{currentValues.sort_order}</div>
                <div className="truncate" title={currentImage.url}>
                  URL: {currentImage.url}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </AdminLayout>
    </ProtectedPage>
  )
}
