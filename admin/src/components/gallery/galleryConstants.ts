export const GALLERY_SELECTED_VILLA_KEY = 'mamangaldi_gallery_selected_villa'

export interface GalleryCategoryOption {
  value: string
  label: string
}

export const GALLERY_CATEGORIES: GalleryCategoryOption[] = [
  { value: 'bedroom', label: 'Kamar Tidur (Bedroom)' },
  { value: 'pool', label: 'Kolam Renang (Pool)' },
  { value: 'living-room', label: 'Ruang Keluarga (Living Room)' },
  { value: 'bathroom', label: 'Kamar Mandi (Bathroom)' },
  { value: 'dining-room', label: 'Ruang Makan (Dining Room)' },
  { value: 'kitchen', label: 'Dapur (Kitchen)' },
  { value: 'exterior', label: 'Area Luar (Exterior)' },
  { value: 'balcony', label: 'Balkon (Balcony)' },
  { value: 'garden', label: 'Taman (Garden)' },
  { value: 'general', label: 'Lainnya (General)' },
]

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}
