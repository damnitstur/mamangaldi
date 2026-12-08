import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ProtectedPage } from '@/components/ProtectedPage'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Loader2, AlertCircle } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import titles from '@/config/titles.json'
import { AdminLayout } from '@/components/layouts/AdminLayout'

// Modular Gallery Sub-components & Custom Hook
import { useGalleryManager } from '@/components/gallery/useGalleryManager'
import { GalleryVillaSelector } from '@/components/gallery/GalleryVillaSelector'
import { GalleryToolbar } from '@/components/gallery/GalleryToolbar'
import { GalleryCategoryFilter } from '@/components/gallery/GalleryCategoryFilter'
import { GalleryGrid } from '@/components/gallery/GalleryGrid'
import { GalleryUploadModal } from '@/components/gallery/GalleryUploadModal'

export default function GalleryPage() {
  const navigate = useNavigate()
  const { user, isLoading: authLoading } = useAuth()

  const {
    villas,
    selectedVillaId,
    setSelectedVillaId,
    selectedVilla,
    galleryLoading,
    refetchGallery,
    loading,
    error,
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
  } = useGalleryManager()

  // Navigate to edit page when clicking a photo
  const handleOpenEdit = (mediaId: number) => {
    if (!selectedVilla) return
    const slug =
      selectedVilla.slug ||
      selectedVilla.nama_villa.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    navigate(`/gallery/${slug}/${mediaId}`)
  }

  // Redirect jika sesi habis / belum login
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login')
    }
  }, [user, authLoading, navigate])

  if (authLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!user) return null

  return (
    <ProtectedPage requiredPermissions={['ViewAny:Gallery']}>
      <AdminLayout title="Gallery" contentClassName="flex flex-col gap-4">
        {/* Error Alert */}
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="pt-2">
              <p>{error}</p>
              {error.includes(titles.pages.gallery.errorMessages.unauthenticated) && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => {
                    localStorage.removeItem('auth_token')
                    navigate('/login')
                  }}
                >
                  {titles.pages.gallery.errorMessages.goLogin}
                </Button>
              )}
            </AlertDescription>
          </Alert>
        )}

        {/* Success Alert */}
        {success && (
          <Card className="border-emerald-500/50 bg-emerald-500/10">
            <CardContent className="py-3 px-4">
              <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                {success}
              </p>
            </CardContent>
          </Card>
        )}

        {/* 1. Villa Selector */}
        <GalleryVillaSelector
          villas={villas}
          selectedVillaId={selectedVillaId}
          onSelectVilla={(id) => setSelectedVillaId(id)}
        />

        {/* 2. Gallery Content Section */}
        {selectedVillaId && (
          <Card>
            <CardHeader>
              <GalleryToolbar
                totalPhotos={draftImages.length}
                maxQuota={40}
                hasUnsavedChanges={hasUnsavedChanges}
                savingEdits={savingEdits}
                onOpenUploadModal={() => setIsUploadModalOpen(true)}
                onSaveAllChanges={saveAllChanges}
                onDiscardChanges={discardChanges}
                onDeleteAll={handleDeleteAllImages}
              />
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Category Filter Pills */}
              <GalleryCategoryFilter
                totalCount={draftImages.length}
                categoryCounts={categoryCounts}
                selectedCategory={categoryFilter}
                onSelectCategory={setCategoryFilter}
              />

              {/* Photo Grid — klik foto navigasi ke edit page */}
              <GalleryGrid
                images={filteredImages}
                draftImages={draftImages}
                loading={galleryLoading || loading}
                hasUnsavedChanges={hasUnsavedChanges}
                categoryFilter={categoryFilter}
                gridItemRefs={gridItemRefs}
                onOpenLightbox={(idx) => {
                  const img = filteredImages[idx]
                  if (img) handleOpenEdit(img.id)
                }}
                onEdit={(img) => handleOpenEdit(img.id)}
                onDelete={handleDeleteImage}
                onSetCover={handleSetCover}
                onOpenUploadModal={() => setIsUploadModalOpen(true)}
              />
            </CardContent>
          </Card>
        )}

        {/* 3. Upload & Optimization Modal (Multi-size WebP to Cloudflare R2) */}
        {selectedVilla && (
          <GalleryUploadModal
            isOpen={isUploadModalOpen}
            onClose={() => setIsUploadModalOpen(false)}
            villaId={selectedVilla.id}
            villaName={selectedVilla.nama_villa}
            villaSlug={
              selectedVilla.slug ||
              selectedVilla.nama_villa.toLowerCase().replace(/[^a-z0-9]+/g, '-')
            }
            currentPhotoCount={draftImages.length}
            maxQuota={40}
            onUploadSuccess={async () => {
              await refetchGallery()
              setSuccess('Foto baru berhasil diunggah ke Cloudflare R2!')
              setTimeout(() => setSuccess(''), 3000)
            }}
          />
        )}
      </AdminLayout>
    </ProtectedPage>
  )
}
