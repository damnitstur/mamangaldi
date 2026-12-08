import React, { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Loader2, Upload, X, AlertCircle, CheckCircle2 } from 'lucide-react'
import {
    processImagesForUpload,
    formatFileSize,
    calculateCompressionRatio,
} from '@/utils/imageConverter'
import { galleryApiClient } from '@/api/GalleryApiClient'

interface GalleryUploadProps {
    villaId: number
    onUploadSuccess: () => void
    onError: (error: string) => void
    onSuccess: (message: string) => void
}

interface UploadingFile {
    file: File
    original: File
    converted: boolean
    stats?: {
        originalSize: number
        newSize: number
    }
    status: 'pending' | 'uploading' | 'success' | 'error'
    error?: string
}

export function GalleryUpload({
    villaId,
    onUploadSuccess,
    onError,
    onSuccess,
}: GalleryUploadProps) {
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([])
    const [isProcessing, setIsProcessing] = useState(false)
    const [category, setCategory] = useState('other')
    const [title, setTitle] = useState('')
    const [isCover, setIsCover] = useState(false)

    /**
     * Handle file selection and convert to WebP
     */
    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || [])
        if (files.length === 0) return

        try {
            setIsProcessing(true)
            onError('') // Clear previous errors

            // Process files (convert to WebP)
            const processed = await processImagesForUpload(files, { quality: 0.8 })

            // Calculate total stats
            const originalTotal = processed.reduce((sum, p) => sum + p.original.size, 0)
            const newTotal = processed.reduce((sum, p) => sum + p.file.size, 0)
            const ratio = calculateCompressionRatio(originalTotal, newTotal)

            // Log compression stats
            console.log('[Gallery Upload]', {
                filesCount: processed.length,
                originalSize: formatFileSize(originalTotal),
                newSize: formatFileSize(newTotal),
                ratio: `${ratio.ratio}x`,
                saved: `${ratio.percentage}%`,
                files: processed.map((p) => ({
                    name: p.file.name,
                    original: formatFileSize(p.original.size),
                    convertedSize: formatFileSize(p.file.size),
                    wasConverted: p.converted,
                })),
            })

            // Create upload items
            const uploadItems: UploadingFile[] = processed.map((p) => ({
                file: p.file,
                original: p.original,
                converted: p.converted,
                stats: p.stats,
                status: 'pending',
            }))

            setUploadingFiles(uploadItems)
        } catch (error) {
            onError(`Failed to process files: ${error instanceof Error ? error.message : 'Unknown error'}`)
        } finally {
            setIsProcessing(false)
            // Reset file input
            if (fileInputRef.current) {
                fileInputRef.current.value = ''
            }
        }
    }

    /**
     * Upload all pending files
     */
    const handleUpload = async () => {
        if (uploadingFiles.length === 0) return

        try {
            // Update all to uploading status
            setUploadingFiles((prev) =>
                prev.map((f) => ({ ...f, status: 'uploading' as const }))
            )

            // Prepare FormData with all files
            const formData = new FormData()
            uploadingFiles.forEach((uf) => {
                formData.append('files[]', uf.file)
            })
            formData.append('category', category)
            if (title) formData.append('title', title)
            if (isCover) formData.append('is_cover', 'true')

            // Upload
            const response = await galleryApiClient.uploadGalleryImages(villaId, formData as any)

            // Mark all as success
            setUploadingFiles((prev) =>
                prev.map((f) => ({ ...f, status: 'success' as const }))
            )

            onSuccess(`✅ Uploaded ${uploadingFiles.length} images (${calculateCompressionStats(uploadingFiles)})`)
            onUploadSuccess()

            // Clear after 2 seconds
            setTimeout(() => {
                setUploadingFiles([])
                setTitle('')
                setCategory('other')
                setIsCover(false)
            }, 2000)
        } catch (err: any) {
            const errMsg = err.response?.data?.message || err.message || 'Upload failed'
            onError(`Upload failed: ${errMsg}`)

            // Mark all as error
            setUploadingFiles((prev) =>
                prev.map((f) => ({ ...f, status: 'error' as const, error: errMsg }))
            )
        }
    }

    /**
     * Remove a file from upload queue
     */
    const removeFile = (index: number) => {
        setUploadingFiles((prev) => prev.filter((_, i) => i !== index))
    }

    /**
     * Calculate compression stats for display
     */
    const calculateCompressionStats = (files: UploadingFile[]): string => {
        const stats = files
            .filter((f) => f.converted && f.stats)
            .reduce(
                (acc, f) => ({
                    saved: acc.saved + (f.stats!.originalSize - f.stats!.newSize),
                    count: acc.count + 1,
                }),
                { saved: 0, count: 0 }
            )

        if (stats.count === 0) return 'no conversion'
        return `${stats.count} converted, saved ${formatFileSize(stats.saved)}`
    }

    const hasFilesToUpload = uploadingFiles.length > 0
    const isUploading = uploadingFiles.some((f) => f.status === 'uploading')
    const allSuccess = uploadingFiles.every((f) => f.status === 'success')
    const totalOriginalSize = uploadingFiles.reduce((sum, f) => sum + f.original.size, 0)
    const totalNewSize = uploadingFiles.reduce((sum, f) => sum + f.file.size, 0)

    return (
        <Card>
            <CardHeader>
                <CardTitle>📤 Upload Gallery Images</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {/* File Input */}
                    <div className="grid gap-2">
                        <Label htmlFor="gallery-files">Select Images (JPG, PNG, WebP)</Label>
                        <div className="relative">
                            <Input
                                ref={fileInputRef}
                                id="gallery-files"
                                type="file"
                                multiple
                                accept="image/*"
                                onChange={handleFileSelect}
                                disabled={isProcessing || isUploading}
                                className="hidden"
                            />
                            <Button
                                onClick={() => fileInputRef.current?.click()}
                                disabled={isProcessing || isUploading}
                                variant="outline"
                                className="w-full"
                            >
                                {isProcessing ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        <Upload className="mr-2 h-4 w-4" />
                                        Choose Images
                                    </>
                                )}
                            </Button>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Images will be converted to WebP automatically (client-side, no server processing)
                        </p>
                    </div>

                    {/* Options */}
                    {hasFilesToUpload && (
                        <div className="space-y-3 p-3 bg-muted rounded-lg">
                            <div className="grid gap-2">
                                <Label htmlFor="category-select" className="text-xs">
                                    Category
                                </Label>
                                <select
                                    id="category-select"
                                    value={category}
                                    onChange={(e) => setCategory(e.target.value)}
                                    className="h-8 px-3 text-sm border border-input rounded-md bg-background"
                                    disabled={isUploading}
                                >
                                    <option value="other">General / Others</option>
                                    <option value="bedroom">Bedroom</option>
                                    <option value="bathroom">Bathroom</option>
                                    <option value="kitchen">Kitchen</option>
                                    <option value="pool">Pool</option>
                                    <option value="living">Living Area</option>
                                    <option value="outdoor">Outdoor / Exterior</option>
                                </select>
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="title-input" className="text-xs">
                                    Title (optional)
                                </Label>
                                <Input
                                    id="title-input"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="Auto-generated if empty"
                                    disabled={isUploading}
                                    className="h-8 text-sm"
                                />
                            </div>

                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={isCover}
                                    onChange={(e) => setIsCover(e.target.checked)}
                                    disabled={isUploading}
                                    className="w-4 h-4"
                                />
                                <span className="text-xs font-medium">Mark as cover image</span>
                            </label>
                        </div>
                    )}

                    {/* File List with Compression Stats */}
                    {hasFilesToUpload && (
                        <div className="space-y-2 max-h-64 overflow-y-auto">
                            <div className="text-xs font-medium text-muted-foreground">
                                📦 {uploadingFiles.length} file{uploadingFiles.length !== 1 ? 's' : ''} •{' '}
                                {formatFileSize(totalOriginalSize)} → {formatFileSize(totalNewSize)} (
                                {calculateCompressionRatio(totalOriginalSize, totalNewSize).percentage}% reduction)
                            </div>

                            {uploadingFiles.map((uf, index) => (
                                <div
                                    key={index}
                                    className="p-2.5 border border-input rounded-lg flex items-start justify-between gap-2 bg-background/50"
                                >
                                    <div className="flex-1 min-w-0">
                                        <p className="text-xs font-medium truncate">{uf.file.name}</p>
                                        <div className="flex items-center gap-1 mt-0.5 text-xs text-muted-foreground">
                                            {uf.converted ? (
                                                <>
                                                    <span className="text-green-600">✓ WebP</span>
                                                    <span>
                                                        {formatFileSize(uf.original.size)} →{' '}
                                                        {formatFileSize(uf.stats?.newSize || 0)}
                                                    </span>
                                                    <span className="text-green-600">
                                                        (
                                                        {calculateCompressionRatio(
                                                            uf.stats?.originalSize || 0,
                                                            uf.stats?.newSize || 0
                                                        ).percentage}
                                                        %)
                                                    </span>
                                                </>
                                            ) : (
                                                <span>{formatFileSize(uf.file.size)}</span>
                                            )}
                                        </div>

                                        {/* Status */}
                                        {uf.status === 'uploading' && (
                                            <div className="flex items-center gap-1 mt-1">
                                                <Loader2 className="h-3 w-3 animate-spin" />
                                                <span className="text-xs">Uploading...</span>
                                            </div>
                                        )}
                                        {uf.status === 'success' && (
                                            <div className="flex items-center gap-1 mt-1">
                                                <CheckCircle2 className="h-3 w-3 text-green-600" />
                                                <span className="text-xs text-green-600">Uploaded</span>
                                            </div>
                                        )}
                                        {uf.status === 'error' && (
                                            <div className="flex items-center gap-1 mt-1">
                                                <AlertCircle className="h-3 w-3 text-destructive" />
                                                <span className="text-xs text-destructive">{uf.error}</span>
                                            </div>
                                        )}
                                    </div>

                                    {!isUploading && uf.status !== 'success' && (
                                        <Button
                                            onClick={() => removeFile(index)}
                                            size="sm"
                                            variant="ghost"
                                            className="h-6 w-6 p-0 shrink-0"
                                        >
                                            <X className="h-3.5 w-3.5" />
                                        </Button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Upload Button */}
                    {hasFilesToUpload && (
                        <div className="flex gap-2">
                            <Button
                                onClick={handleUpload}
                                disabled={isUploading || allSuccess}
                                className="flex-1"
                            >
                                {isUploading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Uploading...
                                    </>
                                ) : allSuccess ? (
                                    '✓ Done'
                                ) : (
                                    `Upload ${uploadingFiles.length} File${uploadingFiles.length !== 1 ? 's' : ''}`
                                )}
                            </Button>
                            <Button
                                onClick={() => {
                                    setUploadingFiles([])
                                    setTitle('')
                                    setCategory('other')
                                    setIsCover(false)
                                }}
                                disabled={isUploading}
                                variant="outline"
                            >
                                Clear
                            </Button>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    )
}
