import { useState, useEffect, useRef, useMemo } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { galleryApiClient, GalleryImage } from '@/api/GalleryApiClient'
import { useProperties } from '@/hooks/queries/useProperties'
import { usePropertyMedia } from '@/hooks/queries/usePropertyMedia'
import { useDeletePropertyMedia } from '@/hooks/mutations/useDeletePropertyMedia'
import titles from '@/config/titles.json'
import { applyAutoOrder } from '@/utils/GalleryAutoOrdering'
import { GALLERY_SELECTED_VILLA_KEY } from './galleryConstants'

export function useGalleryManager() {
  const queryClient = useQueryClient()

  // Properties / Villas query
  const { data: propertiesData, isLoading: villasLoading } = useProperties()
  const villas = propertiesData?.villas || []

  const [selectedVillaId, setSelectedVillaIdState] = useState<number | null>(null)
  const setSelectedVillaId = (id: number | null) => {
    setSelectedVillaIdState(id)
    setCategoryFilter('all')
    if (id !== null) {
      try {
        localStorage.setItem(GALLERY_SELECTED_VILLA_KEY, String(id))
      } catch {}
    }
  }
  const selectedVilla = useMemo(
    () => villas.find((v) => v.id === selectedVillaId),
    [villas, selectedVillaId]
  )

  // Media query
  const {
    data: rawGalleryImages,
    isLoading: galleryLoading,
    refetch: refetchGallery,
  } = usePropertyMedia(selectedVillaId)
  const galleryImages = useMemo(() => rawGalleryImages ?? [], [rawGalleryImages])
  const deleteMutation = useDeletePropertyMedia(selectedVillaId)

  // Page State
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)
  const [categoryFilter, setCategoryFilter] = useState<string>('all')

  // Draft state (unsaved batch edits — cover changes & reorder)
  const [draftImages, setDraftImages] = useState<GalleryImage[]>([])
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [savingEdits, setSavingEdits] = useState(false)

  // Ref for grid item scroll
  const gridItemRefs = useRef<(HTMLDivElement | null)[]>([])

  // Hitung jumlah per kategori
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    draftImages.forEach((img) => {
      const cat = (img.category || 'general').toLowerCase()
      counts[cat] = (counts[cat] || 0) + 1
    })
    return counts
  }, [draftImages])

  // Filter gambar sesuai kategori aktif
  const filteredImages = useMemo(() => {
    if (categoryFilter === 'all') return draftImages
    return draftImages.filter(
      (img) => (img.category || 'general').toLowerCase() === categoryFilter
    )
  }, [draftImages, categoryFilter])

  // Sync draft dengan gallery ketika data server dimuat
  useEffect(() => {
    if (galleryImages.length === 0 && draftImages.length === 0) return
    setDraftImages(JSON.parse(JSON.stringify(galleryImages)))
  }, [galleryImages])

  // Restore villa terakhir dari localStorage saat villas pertama kali dimuat
  useEffect(() => {
    if (villas.length > 0 && selectedVillaId === null) {
      let restoredId: number | null = null
      try {
        const saved = localStorage.getItem(GALLERY_SELECTED_VILLA_KEY)
        if (saved) {
          const match = villas.find(
            (v) => String(v.id) === saved || (v.slug && v.slug === saved)
          )
          if (match) restoredId = match.id
        }
      } catch {}
      setSelectedVillaIdState(restoredId ?? villas[0].id)
    }
  }, [villas, selectedVillaId])

  // Quick action: Set cover foto (draf lokal, perlu saveAllChanges untuk persist)
  const handleSetCover = (imageId: number) => {
    const updated = draftImages.map((img) => ({
      ...img,
      is_cover: img.id === imageId,
    }))
    setDraftImages(updated)
    setHasUnsavedChanges(true)
  }

  // Simpan semua perubahan draf ke server
  const saveAllChanges = async () => {
    if (!selectedVillaId) return

    try {
      setSavingEdits(true)
      setError('')

      const orderedImages = applyAutoOrder(draftImages)
      const changes = orderedImages.filter((newImg) => {
        const original = galleryImages.find((o) => o.id === newImg.id)
        if (!original) return false
        return (
          original.title !== newImg.title ||
          original.category !== newImg.category ||
          original.description !== newImg.description ||
          original.sort_order !== newImg.sort_order ||
          original.is_featured !== newImg.is_featured ||
          original.is_cover !== newImg.is_cover
        )
      })

      if (changes.length === 0) {
        setHasUnsavedChanges(false)
        setSuccess('Tidak ada perubahan untuk disimpan')
        setTimeout(() => setSuccess(''), 2000)
        return
      }

      const batchUpdateData = changes.map((img) => ({
        id: img.id,
        property_id: selectedVillaId,
        title: img.title || img.alt_text,
        alt_text: img.title || img.alt_text,
        category: img.category,
        description: img.description,
        sort_order: img.sort_order,
        is_featured: img.is_featured,
        is_cover: img.is_cover,
      }))

      await galleryApiClient.batchUpdateGalleryImages(selectedVillaId, batchUpdateData)

      queryClient.setQueryData(['property-media', selectedVillaId], orderedImages)
      queryClient.invalidateQueries({ queryKey: ['property-media', selectedVillaId] })

      setDraftImages(orderedImages)
      setHasUnsavedChanges(false)

      setSuccess(`Berhasil menyimpan perubahan (${changes.length} foto)`)
      setTimeout(() => setSuccess(''), 3000)
    } catch (err: any) {
      const errMsg = err.response?.data?.message || err.message || 'Gagal menyimpan perubahan'
      setError(`Error: ${errMsg}`)
    } finally {
      setSavingEdits(false)
    }
  }

  // Buang semua perubahan draf
  const discardChanges = () => {
    if (!window.confirm('Batalkan semua perubahan yang belum disimpan?')) return
    setDraftImages(JSON.parse(JSON.stringify(galleryImages)))
    setHasUnsavedChanges(false)
  }

  // Hapus single image (membersihkan dari Cloudflare R2 juga)
  const handleDeleteImage = async (imageId: number) => {
    if (!selectedVillaId) return
    if (!window.confirm(titles.pages.gallery.deleteConfirm)) return

    try {
      setLoading(true)
      await deleteMutation.mutateAsync([imageId])

      const updated = draftImages.filter((img) => img.id !== imageId)
      setDraftImages(updated)

      setSuccess(titles.pages.gallery.successMessages.deleted)
      setTimeout(() => setSuccess(''), 3000)
    } catch (err: any) {
      setError(`Gagal menghapus foto: ${err.message || 'Unknown error'}`)
      await refetchGallery()
    } finally {
      setLoading(false)
    }
  }

  // Hapus semua image villa
  const handleDeleteAllImages = async () => {
    if (!selectedVillaId || draftImages.length === 0) return
    if (
      !window.confirm(
        `Apakah Anda yakin ingin menghapus SEMUA (${draftImages.length}) foto di villa ini? Foto akan dibersihkan dari Cloudflare R2.`
      )
    ) {
      return
    }

    try {
      setLoading(true)
      setError('')

      const imageIds = draftImages.map((img) => img.id)
      await deleteMutation.mutateAsync(imageIds)

      setDraftImages([])

      setSuccess(`Semua foto (${imageIds.length} foto) berhasil dihapus dari galeri & R2`)
      setTimeout(() => setSuccess(''), 3000)
    } catch (err: any) {
      setError(`Gagal menghapus semua foto: ${err.message || 'Unknown error'}`)
      await refetchGallery()
    } finally {
      setLoading(false)
    }
  }

  return {
    villas,
    villasLoading,
    selectedVillaId,
    setSelectedVillaId,
    selectedVilla,
    galleryImages,
    galleryLoading,
    refetchGallery,
    loading,
    error,
    setError,
    success,
    setSuccess,
    isUploadModalOpen,
    setIsUploadModalOpen,
    categoryFilter,
    setCategoryFilter,
    draftImages,
    hasUnsavedChanges,
    savingEdits,
    gridItemRefs,
    categoryCounts,
    filteredImages,
    handleSetCover,
    saveAllChanges,
    discardChanges,
    handleDeleteImage,
    handleDeleteAllImages,
  }
}
