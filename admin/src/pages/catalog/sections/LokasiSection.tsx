import React from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { MapPin, Loader2, Star, RefreshCw } from 'lucide-react'
import { KatalogFormData } from '@/types/Katalog'

interface Props {
  formData: KatalogFormData
  setFormData: React.Dispatch<React.SetStateAction<KatalogFormData>>
  formReviews: any[]
  fetchingLocation: boolean
  syncingReviews: boolean
  locationSuccess: string
  isEdit: boolean
  onFetchLocation: () => void
  onSyncReviews: () => void
}

export function LokasiSection({
  formData,
  setFormData,
  formReviews,
  fetchingLocation,
  syncingReviews,
  locationSuccess,
  isEdit,
  onFetchLocation,
  onSyncReviews,
}: Props) {
  const hasMapsUrl = Boolean(formData.maps_url && formData.maps_url.trim())

  // Ekstrak URL iframe aman dari embed code atau koordinat
  const getIframeSrc = () => {
    const raw = formData.gmaps?.trim()
    if (raw) {
      if (raw.includes('<iframe')) {
        const match = raw.match(/src="([^"]+)"/)
        if (match) return match[1]
      }
      if (raw.includes('output=embed') || raw.includes('/maps/embed') || raw.startsWith('http')) {
        return raw
      }
    }
    if (formData.latitude && formData.longitude) {
      return `https://maps.google.com/maps?q=${formData.latitude},${formData.longitude}&hl=id&z=15&output=embed`
    }
    return ''
  }

  const iframeSrc = getIframeSrc()

  return (
    <div className="py-6">
      <FieldGroup>
        <FieldSet>
          {/* Banner Auto-Fetch dari Google Maps */}
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="space-y-0.5">
                <h4 className="font-semibold text-sm text-foreground">Auto-Fetch dari Google Maps</h4>
                <p className="text-xs text-muted-foreground">
                  Masukkan Link Google Maps di bawah, lalu klik tombol untuk menarik alamat, embed peta, koordinat, rating, dan ulasan secara otomatis.
                </p>
                {!hasMapsUrl && (
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium pt-1">
                    ⚠️ Masukkan link Google Maps pada kolom di bawah terlebih dahulu untuk mengaktifkan tombol ini.
                  </p>
                )}
              </div>
              <Button
                type="button"
                size="sm"
                onClick={onFetchLocation}
                disabled={fetchingLocation || !hasMapsUrl}
                className="gap-2 shrink-0"
                title={!hasMapsUrl ? 'Harap masukkan link Google Maps terlebih dahulu' : 'Tarik Data Lokasi'}
              >
                {fetchingLocation ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Mencari di Google Maps...</span>
                  </>
                ) : (
                  <>
                    <MapPin className="h-4 w-4" />
                    <span>Tarik Data Lokasi</span>
                  </>
                )}
              </Button>
            </div>
            {locationSuccess && (
              <p className="text-xs font-medium text-green-700 bg-green-500/10 p-2.5 rounded-lg border border-green-500/20">
                ✓ {locationSuccess}
              </p>
            )}
          </div>

          <FieldSeparator />

          {/* URL Maps & Nama Lokasi */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field>
              <FieldLabel htmlFor="maps_url">Link Google Maps (URL) *</FieldLabel>
              <Input
                id="maps_url"
                value={formData.maps_url}
                onChange={(e) => setFormData((prev) => ({ ...prev, maps_url: e.target.value }))}
                placeholder="https://maps.app.goo.gl/xxxx atau https://google.com/maps/place/..."
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="maps_text">Informasi Lokasi / Judul Maps</FieldLabel>
              <Input
                id="maps_text"
                value={formData.maps_text}
                onChange={(e) => setFormData((prev) => ({ ...prev, maps_text: e.target.value }))}
                placeholder="Contoh: Mamang Aldi Puncak, Tugu Selatan"
              />
            </Field>
          </div>

          {/* Embed Google Maps (HTML Iframe) */}
          <Field>
            <FieldLabel htmlFor="gmaps">Embed Google Maps (HTML Iframe) *</FieldLabel>
            <Textarea
              id="gmaps"
              value={formData.gmaps || ''}
              onChange={(e) => setFormData((prev) => ({ ...prev, gmaps: e.target.value }))}
              placeholder='<iframe src="https://www.google.com/maps/embed?pb=..." width="100%" height="450" style="border:0;" allowfullscreen="" loading="lazy"></iframe>'
              rows={3}
              className="font-mono text-xs"
            />
            <FieldDescription>
              Otomatis terisi saat "Tarik Data Lokasi", atau salin manual dari Google Maps: <i>Bagikan &gt; Sematkan peta (Embed a map) &gt; Salin HTML</i>.
            </FieldDescription>
          </Field>

          {/* Live Preview Embed Maps */}
          {iframeSrc && (
            <div className="rounded-lg border overflow-hidden bg-muted/20 space-y-0">
              <div className="px-3 py-2 bg-muted/50 border-b text-xs font-medium text-muted-foreground flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-semibold text-foreground">
                  <MapPin className="w-3.5 h-3.5 text-primary" /> Preview Peta Sematan (Live Embed)
                </span>
                <span className="text-[10px] text-green-700 bg-green-500/10 px-2 py-0.5 rounded font-medium border border-green-500/20">
                  Peta Terhubung
                </span>
              </div>
              <div className="w-full h-64 bg-background relative">
                <iframe
                  src={iframeSrc}
                  title="Google Maps Preview"
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          )}

          <FieldSeparator />

          {/* Alamat Villa */}
          <Field>
            <FieldLabel htmlFor="alamat">Alamat Lengkap Villa *</FieldLabel>
            <Textarea
              id="alamat"
              value={formData.alamat}
              onChange={(e) => setFormData((prev) => ({ ...prev, alamat: e.target.value }))}
              placeholder="Jl. Sukamaju 1, Tugu Sel., Kec. Cisarua, Kabupaten Bogor, Jawa Barat 16750"
              rows={2}
            />
          </Field>

          {/* Latitude, Longitude, & Jarak dari Jalan Utama */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field>
              <FieldLabel htmlFor="latitude">Latitude</FieldLabel>
              <Input
                id="latitude"
                type="number"
                step="any"
                value={formData.latitude}
                onChange={(e) => setFormData((prev) => ({ ...prev, latitude: e.target.value }))}
                placeholder="-6.702315"
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="longitude">Longitude</FieldLabel>
              <Input
                id="longitude"
                type="number"
                step="any"
                value={formData.longitude}
                onChange={(e) => setFormData((prev) => ({ ...prev, longitude: e.target.value }))}
                placeholder="106.982315"
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="dari_jalan_utama">Jarak dari Jalan Utama</FieldLabel>
              <Input
                id="dari_jalan_utama"
                value={formData.dari_jalan_utama}
                onChange={(e) => setFormData((prev) => ({ ...prev, dari_jalan_utama: e.target.value }))}
                placeholder="Contoh: 500 meter dari Jl. Raya Puncak"
              />
            </Field>
          </div>

          <FieldSeparator />

          {/* Rating & Review Count */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field>
              <FieldLabel htmlFor="rating">Rating (Bintang)</FieldLabel>
              <Input
                id="rating"
                type="number"
                min="0"
                max="5"
                step="0.1"
                value={formData.rating}
                onChange={(e) => setFormData((prev) => ({ ...prev, rating: e.target.value }))}
                placeholder="Contoh: 4.8"
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="review_count">Jumlah Review Google Maps</FieldLabel>
              <Input
                id="review_count"
                type="number"
                min="0"
                value={formData.review_count || ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, review_count: e.target.value }))}
                placeholder="Contoh: 120"
              />
            </Field>
          </div>

          <FieldSeparator />

          {/* List Preview Ulasan Google Maps */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <FieldLegend className="mb-0">Ulasan Google Maps</FieldLegend>
              {isEdit && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={onSyncReviews}
                  disabled={syncingReviews}
                  className="gap-1 text-xs h-8"
                >
                  {syncingReviews ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Sinkronisasi...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-3.5 h-3.5" />
                      Ambil Review Terbaru
                    </>
                  )}
                </Button>
              )}
            </div>

            {formReviews && formReviews.length > 0 ? (
              <div className="space-y-2.5">
                {formReviews.slice(0, 5).map((rev, idx) => (
                  <div key={idx} className="p-3 bg-muted/30 rounded-lg border text-sm space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {rev.author_photo_url || rev.reviewerPhotoUrl ? (
                          <img
                            src={rev.author_photo_url || rev.reviewerPhotoUrl}
                            alt={rev.author_name || rev.name}
                            className="w-6 h-6 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">
                            {(rev.author_name || rev.name || 'T')[0]}
                          </div>
                        )}
                        <span className="font-medium text-xs text-foreground">
                          {rev.author_name || rev.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="flex items-center text-amber-500 text-xs">
                          <Star className="w-3.5 h-3.5 fill-amber-500" />
                          <span className="ml-1 font-semibold">{rev.rating || rev.stars || 5}</span>
                        </div>
                        {(rev.review_date || rev.publishAt) && (
                          <span className="text-[11px] text-muted-foreground">
                            • {rev.review_date || rev.publishAt}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-3 italic">
                      "{rev.review_text || rev.text || '-'}"
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 bg-muted/20 border border-dashed rounded-lg text-center text-xs text-muted-foreground">
                Belum ada ulasan yang tersimpan. Masukkan URL Maps di atas lalu klik "Tarik Data Lokasi".
              </div>
            )}
          </div>
        </FieldSet>
      </FieldGroup>
    </div>
  )
}
