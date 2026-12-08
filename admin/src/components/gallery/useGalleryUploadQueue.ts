import { useState, useMemo, useCallback } from 'react'
import {
  processMultiSizeImage,
  MultiSizeImageItem,
} from '@/utils/multiSizeConverter'
import { galleryApiClient } from '@/api/GalleryApiClient'

interface UseGalleryUploadQueueParams {
  villaId: number
  villaName: string
  currentPhotoCount: number
  maxQuota?: number
  onUploadSuccess: () => void
  onClose: () => void
}

export function useGalleryUploadQueue({
  villaId,
  villaName,
  currentPhotoCount,
  maxQuota = 40,
  onUploadSuccess,
  onClose,
}: UseGalleryUploadQueueParams) {
  const [stagedFiles, setStagedFiles] = useState<MultiSizeImageItem[]>([])
  const [isResizing, setIsResizing] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgressText, setUploadProgressText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [bulkCategory, setBulkCategory] = useState<string>('bedroom')

  const remainingQuota = Math.max(0, maxQuota - currentPhotoCount)
  const isQuotaFull = remainingQuota <= 0

  // Total ukuran terkompresi dari file yang sudah ready
  const totalCompressedBytes = useMemo(() => {
    return stagedFiles.reduce((acc, file) => {
      let sum = 0
      if (file.sizes) {
        Object.values(file.sizes).forEach((s) => {
          if (s?.sizeBytes) sum += s.sizeBytes
        })
      }
      return acc + sum
    }, 0)
  }, [stagedFiles])

  // Reset modal state & revoke object URLs
  const resetQueue = useCallback(() => {
    stagedFiles.forEach((file) => {
      if (file.sizes) {
        Object.values(file.sizes).forEach((s) => {
          if (s?.previewUrl) URL.revokeObjectURL(s.previewUrl)
        })
      }
    })
    setStagedFiles([])
    setIsResizing(false)
    setIsUploading(false)
    setError(null)
  }, [stagedFiles])

  const handleClose = useCallback(() => {
    if (isResizing || isUploading) {
      if (!window.confirm('Proses sedang berjalan. Apakah Anda yakin ingin membatalkan?')) {
        return
      }
    }
    resetQueue()
    onClose()
  }, [isResizing, isUploading, resetQueue, onClose])

  // Handle file select & background resize loop
  const handleFileSelect = async (files: File[]) => {
    if (files.length === 0) return

    setError(null)

    // Validasi batch 5 - 10 file
    if (files.length > 10) {
      setError(`Batas upload maksimal 10 file dalam satu sesi. Anda memilih ${files.length} file.`)
      return
    }

    // Validasi kuota villa
    const totalAfterUpload = currentPhotoCount + stagedFiles.length + files.length
    if (totalAfterUpload > maxQuota) {
      setError(
        `Upload melebihi kuota. Villa ${villaName} memiliki ${currentPhotoCount} foto (sisa slot: ${remainingQuota - stagedFiles.length}). Anda mencoba menambahkan ${files.length} foto.`
      )
      return
    }

    // Siapkan daftar item dengan status 'pending'
    const newItems: MultiSizeImageItem[] = files.map((file, idx) => ({
      id: `temp-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 9)}`,
      originalFile: file,
      originalFileName: file.name,
      originalSizeBytes: file.size,
      category: bulkCategory,
      altText: `${villaName} - ${file.name.replace(/\.[^.]+$/, '')}`,
      isCover: false,
      status: 'pending',
      progressText: 'Menunggu antrean resize...',
      completedSizes: [],
      sizes: {
        thumbnail: null,
        medium: null,
        high: null,
        original: null,
      },
    }))

    setStagedFiles((prev) => [...prev, ...newItems])

    // Mulai proses resize background satu per satu
    setIsResizing(true)

    for (let i = 0; i < newItems.length; i++) {
      const item = newItems[i]

      // Update item status to resizing
      setStagedFiles((prev) =>
        prev.map((f) =>
          f.id === item.id
            ? { ...f, status: 'resizing', progressText: 'Me-resize gambar ke 4 ukuran WebP...' }
            : f
        )
      )

      try {
        const processedSizes = await processMultiSizeImage(
          item.originalFile,
          item.category,
          (sizeKey) => {
            setStagedFiles((prev) =>
              prev.map((f) => {
                if (f.id !== item.id) return f
                const completed = [...f.completedSizes]
                if (!completed.includes(sizeKey)) completed.push(sizeKey)
                return {
                  ...f,
                  currentSizeStep: sizeKey,
                  completedSizes: completed,
                  progressText: `Memproses ${sizeKey} (${completed.length}/4)...`,
                }
              })
            )
          }
        )

        // Selesai resize item ini
        setStagedFiles((prev) =>
          prev.map((f) =>
            f.id === item.id
              ? {
                  ...f,
                  status: 'ready',
                  progressText: 'Selesai di-resize (4 ukuran WebP siap)',
                  sizes: processedSizes,
                  completedSizes: ['thumbnail', 'medium', 'high', 'original'],
                }
              : f
          )
        )
      } catch (err: any) {
        console.error('Resize error for file', item.originalFileName, err)
        setStagedFiles((prev) =>
          prev.map((f) =>
            f.id === item.id
              ? {
                  ...f,
                  status: 'error',
                  progressText: `Gagal: ${err.message || 'Error saat resize'}`,
                  error: err.message,
                }
              : f
          )
        )
      }
    }

    setIsResizing(false)
  }

  // Update kategori per item
  const handleUpdateCategory = (id: string, category: string) => {
    setStagedFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, category } : f))
    )
  }

  // Terapkan kategori massal
  const handleApplyBulkCategory = () => {
    setStagedFiles((prev) =>
      prev.map((f) => ({ ...f, category: bulkCategory }))
    )
  }

  // Update alt text per item
  const handleUpdateAltText = (id: string, altText: string) => {
    setStagedFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, altText } : f))
    )
  }

  // Update cover per item
  const handleUpdateCover = (id: string, isCover: boolean) => {
    setStagedFiles((prev) =>
      prev.map((f) => ({
        ...f,
        isCover: f.id === id ? isCover : false, // hanya satu yang bisa jadi cover
      }))
    )
  }

  // Hapus dari staging
  const handleRemoveStaged = (id: string) => {
    const item = stagedFiles.find((f) => f.id === id)
    if (item?.sizes) {
      Object.values(item.sizes).forEach((s) => {
        if (s?.previewUrl) URL.revokeObjectURL(s.previewUrl)
      })
    }
    setStagedFiles((prev) => prev.filter((f) => f.id !== id))
  }

  // Simpan dan upload ke Cloudflare R2
  const handleSaveAndUpload = async () => {
    const readyFiles = stagedFiles.filter((f) => f.status === 'ready')
    if (readyFiles.length === 0) {
      setError('Tidak ada foto yang siap diunggah.')
      return
    }

    try {
      setIsUploading(true)
      setError(null)

      // Upload satu per satu untuk live progress yang transparan dan andal
      for (let i = 0; i < readyFiles.length; i++) {
        const item = readyFiles[i]
        setUploadProgressText(
          `Mengunggah [${i + 1}/${readyFiles.length}] foto ${item.originalFileName} ke Cloudflare R2...`
        )

        const formData = new FormData()
        formData.append('category', item.category)
        formData.append('alt_text', item.altText)
        formData.append('is_cover', item.isCover ? 'true' : 'false')

        if (item.sizes.thumbnail?.blob) {
          formData.append('thumbnail', item.sizes.thumbnail.blob, `${item.category}-thumbnail.webp`)
        }
        if (item.sizes.medium?.blob) {
          formData.append('medium', item.sizes.medium.blob, `${item.category}-medium.webp`)
        }
        if (item.sizes.high?.blob) {
          formData.append('high', item.sizes.high.blob, `${item.category}-high.webp`)
        }
        if (item.sizes.original?.blob) {
          formData.append('original', item.sizes.original.blob, `${item.category}-original.webp`)
        }

        await galleryApiClient.uploadGalleryImage(villaId, formData)
      }

      setUploadProgressText('Sinkronisasi JSON dan cache berhasil diperbarui!')
      onUploadSuccess()
      handleClose()
    } catch (err: any) {
      console.error('Upload error:', err)
      const msg = err.response?.data?.message || err.message || 'Gagal mengunggah foto ke Cloudflare R2'
      setError(msg)
    } finally {
      setIsUploading(false)
    }
  }

  const readyCount = stagedFiles.filter((f) => f.status === 'ready').length

  return {
    stagedFiles,
    isResizing,
    isUploading,
    uploadProgressText,
    error,
    setError,
    bulkCategory,
    setBulkCategory,
    remainingQuota,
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
  }
}
