import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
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
} from 'lucide-react'
import { galleryApiClient, GalleryImage } from '@/api/GalleryApiClient'
import { useAuth } from '@/context/AuthContext'
import titles from '@/config/titles.json'
import { GALLERY_CATEGORIES } from '@/components/gallery/galleryConstants'
import { generateAutoTitle } from '@/utils/GalleryAutoOrdering'

export default function GalleryEditPage() {
  const navigate = useNavigate()
  const { villaSlug, mediaId } = useParams<{ villaSlug: string; mediaId: string }>()
  const { user, isLoading: authLoading } = useAuth()

  // All gallery images for this villa (for prev/next navigation)
  const [images, setImages] = useState<GalleryImage[]>([])
  const [loadingGallery, setLoadingGallery] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Edit form state
  const [editTitle, setEditTitle] = useState('')
  const [editCategory, setEditCategory] = useState('general')
  const [editDescription, setEditDescription] = useState('')
  const [editSortOrder, setEditSortOrder] = useState(1)
  const [editIsFeatured, setEditIsFeatured] = useState(false)
  const [editIsCover, setEditIsCover] = useState(false)
  const [isDirty, setIsDirty] = useState(false)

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

  // Load gallery images for the villa
  useEffect(() => {
    if (!villaSlug) return
    setLoadingGallery(true)
    galleryApiClient
      .getGallery(villaSlug as any)
      .then((imgs) => setImages(imgs))
      .catch((err) => setError(`Gagal memuat galeri: ${err.message}`))
      .finally(() => setLoadingGallery(false))
  }, [villaSlug])

  // Sync form fields when current image changes
  useEffect(() => {
    if (!currentImage) return
    const autoTitle = generateAutoTitle(currentImage.category, currentImage.is_cover)
    setEditTitle(currentImage.title || autoTitle)
    setEditCategory(currentImage.category || 'general')
    setEditDescription(currentImage.description || '')
    setEditSortOrder(currentImage.sort_order || 1)
    setEditIsFeatured(currentImage.is_featured || false)
    setEditIsCover(currentImage.is_cover || false)
    setIsDirty(false)
    setError('')
    setSuccess('')
  }, [currentImage?.id])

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
        navigate('/gallery')
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [villaSlug, prevImage, nextImage, navigate])

  // Redirect if not authed
  useEffect(() => {
    if (!authLoading && !user) navigate('/login')
  }, [user, authLoading, navigate])

  const markDirty = useCallback(() => setIsDirty(true), [])

  const handleSave = async () => {
    if (!currentImage || !villaSlug) return
    try {
      setSaving(true)
      setError('')
      // Resolve villa numeric ID from the gallery data
      const villaId = currentImage.property_id
      await galleryApiClient.updateGalleryImage(villaId, currentImage.id, {
        title: editTitle,
        alt_text: editTitle,
        category: editCategory,
        description: editDescription,
        sort_order: editSortOrder,
        is_featured: editIsFeatured,
        is_cover: editIsCover,
      })
      setIsDirty(false)
      setSuccess('Foto berhasil disimpan!')
      // Update local list
      setImages((prev) =>
        prev.map((img) =>
          img.id === currentImage.id
            ? {
                ...img,
                title: editTitle,
                alt_text: editTitle,
                category: editCategory,
                description: editDescription,
                sort_order: editSortOrder,
                is_featured: editIsFeatured,
                is_cover: editIsCover,
              }
            : img
        )
      )
      setTimeout(() => {
        setSuccess('')
        navigate('/gallery')
      }, 1200)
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
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/gallery')}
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
                alt={currentImage.title || currentImage.alt_text}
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
                  {currentImage.is_cover && (
                    <Badge className="bg-amber-500 border-0 text-white text-[10px]">COVER</Badge>
                  )}
                  {currentImage.is_featured && (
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
                <h2 className="font-semibold text-lg">{titles.pages.gallery.editPhoto}</h2>
                <p className="text-sm text-muted-foreground truncate">
                  {currentImage.title || currentImage.alt_text || `Foto #${currentImage.id}`}
                </p>
                {isDirty && (
                  <Badge variant="secondary" className="text-xs">
                    Ada perubahan belum disimpan
                  </Badge>
                )}
              </div>

              <Separator />

              <FieldGroup>
                <FieldSet className="w-full">
                  <FieldGroup>
                    {/* Title */}
                    <Field>
                      <FieldLabel>{titles.pages.gallery.titleLabel}</FieldLabel>
                      <Input
                        value={editTitle}
                        onChange={(e) => { setEditTitle(e.target.value); markDirty() }}
                        placeholder="Judul foto..."
                      />
                      <Button
                        variant="link"
                        size="sm"
                        className="h-auto p-0 text-xs self-start"
                        onClick={() => {
                          setEditTitle(generateAutoTitle(editCategory, editIsCover))
                          markDirty()
                        }}
                      >
                        Reset Judul Otomatis
                      </Button>
                    </Field>

                    {/* Category */}
                    <Field>
                      <FieldLabel>{titles.pages.gallery.categoryLabel}</FieldLabel>
                      <Select
                        value={editCategory}
                        onValueChange={(val) => { setEditCategory(val); markDirty() }}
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

                    {/* Description */}
                    <Field>
                      <FieldLabel>{titles.pages.gallery.descriptionLabel}</FieldLabel>
                      <Textarea
                        rows={3}
                        value={editDescription}
                        onChange={(e) => { setEditDescription(e.target.value); markDirty() }}
                        placeholder="Deskripsi foto opsional..."
                      />
                    </Field>

                    {/* Featured */}
                    <Field orientation="horizontal">
                      <Checkbox
                        id="edit-featured"
                        checked={editIsFeatured}
                        onCheckedChange={(val) => { setEditIsFeatured(!!val); markDirty() }}
                      />
                      <FieldLabel htmlFor="edit-featured" className="cursor-pointer">
                        {titles.pages.gallery.markFeatured}
                      </FieldLabel>
                    </Field>

                    {/* Cover */}
                    <Field orientation="horizontal">
                      <Checkbox
                        id="edit-cover"
                        checked={editIsCover}
                        onCheckedChange={(val) => {
                          setEditIsCover(!!val)
                          setEditTitle(generateAutoTitle(editCategory, !!val))
                          markDirty()
                        }}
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
                  onClick={handleSave}
                  disabled={saving || deleting}
                  className="flex-1 gap-2"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Simpan Perubahan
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
                <div>Sort: #{currentImage.sort_order}</div>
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
