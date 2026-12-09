import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs'
import { Loader2, ArrowLeft } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { villaApiClient, Villa } from '@/api/VillaApiClient'
import { useAuth } from '@/context/AuthContext'
import { KatalogFormData, EMPTY_KATALOG_FORM, RoomConfiguration } from '@/types/Katalog'
import { useTitles } from '@/hooks/useTitles'
import { AdminLayout } from '@/components/layouts/AdminLayout'
import titles from '@/config/titles.json'

// Sub-sections
import { InformasiDasarSection } from './sections/InformasiDasarSection'
import { KapasitasSection } from './sections/KapasitasSection'
import { InformasiKamarSection } from './sections/InformasiKamarSection'
import { InformasiKolamSection } from './sections/InformasiKolamSection'
import { LokasiSection } from './sections/LokasiSection'
import { FasilitasSection } from './sections/FasilitasSection'
import { InformasiParkirSection } from './sections/InformasiParkirSection'
import { InformasiPentingSection } from './sections/InformasiPentingSection'
import { PeraturanOperasionalSection } from './sections/PeraturanOperasionalSection'
import { FaqSection } from './sections/FaqSection'

export default function KatalogFormPage() {
  const navigate = useNavigate()
  const { slug } = useParams()
  const { user, isLoading } = useAuth()

  const [formData, setFormData] = useState<KatalogFormData>(EMPTY_KATALOG_FORM)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [isEdit, setIsEdit] = useState(false)
  const [activeTab, setActiveTab] = useState('dasar')
  const [villaId, setVillaId] = useState<number | null>(null)

  const [fetchingLocation, setFetchingLocation] = useState(false)
  const [locationSuccess, setLocationSuccess] = useState('')
  const [formReviews, setFormReviews] = useState<any[]>([])
  const [syncingReviews, setSyncingReviews] = useState(false)

  // Tarik Data Lokasi dari Google Maps
  const handleFetchLocation = async () => {
    const mapsUrl = formData.maps_url?.trim()
    if (!mapsUrl) {
      setError('Harap masukkan Link Google Maps (URL) terlebih dahulu sebelum menarik data lokasi')
      return
    }

    try {
      setFetchingLocation(true)
      setError('')
      setLocationSuccess('')

      const res = await villaApiClient.fetchLocationFromMaps({ url: mapsUrl })

      if (res.success && res.data) {
        const d = res.data
        setFormData((prev) => ({
          ...prev,
          maps_text: d.title || prev.maps_text,
          maps_url: d.maps_url || prev.maps_url,
          gmaps: d.gmaps || d.maps_url || prev.gmaps,
          alamat: d.address || prev.alamat,
          latitude: d.latitude ? String(d.latitude) : prev.latitude,
          longitude: d.longitude ? String(d.longitude) : prev.longitude,
          rating: d.rating ? String(d.rating) : prev.rating,
          review_count:
            d.review_count != null
              ? String(d.review_count)
              : d.reviews_count != null
              ? String(d.reviews_count)
              : prev.review_count,
        }))
        if (d.reviews && d.reviews.length > 0) {
          setFormReviews(d.reviews)
        }
        setLocationSuccess(
          `Data lokasi & ${d.reviews?.length || 0} ulasan berhasil ditarik: ${d.title || d.address}`
        )
        setTimeout(() => setLocationSuccess(''), 6000)
      } else {
        setError(res.message || 'Lokasi tidak ditemukan di Google Maps')
      }
    } catch (err: any) {
      setError('Gagal menarik data lokasi: ' + (err.response?.data?.message || err.message))
    } finally {
      setFetchingLocation(false)
    }
  }

  // Sinkronisasi Ulasan Google Maps
  const handleSyncReviews = async () => {
    const idToUse = villaId || slug
    if (!idToUse) {
      setError('Villa harus disimpan terlebih dahulu sebelum sinkronisasi ulasan')
      return
    }

    try {
      setSyncingReviews(true)
      setError('')
      const res = await villaApiClient.syncVillaReviews(idToUse)
      if (res.success && res.data) {
        setFormData((prev) => ({
          ...prev,
          rating: res.data.rating ? String(res.data.rating) : prev.rating,
          review_count:
            res.data.review_count != null
              ? String(res.data.review_count)
              : prev.review_count,
        }))
        setFormReviews(res.data.reviews || [])
        setLocationSuccess(res.message || 'Ulasan berhasil disinkronkan dari Google Maps')
        setTimeout(() => setLocationSuccess(''), 6000)
      }
    } catch (err: any) {
      setError('Gagal sinkronisasi ulasan: ' + (err.response?.data?.message || err.message))
    } finally {
      setSyncingReviews(false)
    }
  }

  useEffect(() => {
    if (!isLoading && !user) {
      navigate('/login')
    }
  }, [user, isLoading, navigate])

  useEffect(() => {
    if (slug) {
      loadKatalog()
    }
  }, [slug])

  const loadKatalog = async () => {
    try {
      setLoading(true)
      const villa = await villaApiClient.getVillaBySlug(slug!)
      if (villa) {
        setIsEdit(true)
        setVillaId(villa.id)
        mapVillaToForm(villa)
      }
    } catch (err: any) {
      setError('Failed to load katalog: ' + (err.message || 'Unknown error'))
    } finally {
      setLoading(false)
    }
  }

  const mapVillaToForm = (villa: any) => {
    setFormReviews(villa.reviews || [])

    // Format struktur kamar & bed
    let loadedRooms: RoomConfiguration[] = []
    if (Array.isArray(villa.rooms) && villa.rooms.length > 0) {
      loadedRooms = villa.rooms.map((r: any, rIdx: number) => ({
        id: r.id,
        name: r.name || `Kamar ${rIdx + 1}`,
        floor: Number(r.floor || 1),
        capacity: Number(r.capacity || 2),
        bathroom_type: r.bathroom_type || r.bathroomType || 'ensuite',
        notes: r.notes || '',
        beds: Array.isArray(r.beds || r.bed_configuration)
          ? (r.beds || r.bed_configuration).map((b: any) => ({
              type: b.type || b.bed_type || 'double',
              bed_type: b.bed_type || b.type || 'double',
              count: Number(b.count || b.quantity || 1),
              quantity: Number(b.quantity || b.count || 1),
              size: b.size || '',
            }))
          : [{ type: 'double', bed_type: 'double', count: 1, quantity: 1, size: '120x200cm' }],
      }))
    } else if (Array.isArray(villa.bed_configuration) && villa.bed_configuration.length > 0) {
      loadedRooms = [
        {
          name: 'Kamar 1 (Lantai 1)',
          floor: 1,
          capacity: Number(villa.kapasitas || 2),
          bathroom_type: 'ensuite',
          beds: villa.bed_configuration.map((b: any) => ({
            type: b.type || b.bed_type || 'double',
            bed_type: b.bed_type || b.type || 'double',
            count: Number(b.count || b.quantity || 1),
            quantity: Number(b.quantity || b.count || 1),
            size: b.size || '',
          })),
        },
      ]
    } else {
      loadedRooms = [
        {
          name: 'Kamar 1 (Lantai 1)',
          floor: 1,
          capacity: 2,
          bathroom_type: 'ensuite',
          beds: [{ type: 'double', bed_type: 'double', count: 1, quantity: 1, size: '120x200cm' }],
        },
      ]
    }

    setFormData({
      // 1. Informasi Dasar
      nama_villa: villa.nama_villa || villa.name || '',
      tentang_villa: villa.tentang_villa || villa.description || '',
      property_type: villa.property_type || 'villa',
      timezone: villa.timezone || 'Asia/Jakarta',
      luas_total:
        villa.luas_total?.toString() ||
        villa.property?.luas_total?.toString() ||
        '',
      jumlah_bangunan:
        villa.jumlah_bangunan?.toString() ||
        villa.property?.jumlah_bangunan?.toString() ||
        '1',
      jumlah_lantai:
        villa.jumlah_lantai?.toString() ||
        villa.property?.jumlah_lantai?.toString() ||
        '1',
      pemandangan:
        villa.pemandangan ||
        villa.location?.pemandangan ||
        villa.view_type ||
        '',

      // 2. Kapasitas
      kapasitas: (villa.kapasitas || villa.capacity || 2).toString(),
      kapasitas_max: (
        villa.kapasitas_max ||
        villa.max_capacity ||
        villa.kapasitas ||
        2
      ).toString(),
      kapasitas_rekomendasi: (
        villa.kapasitas_rekomendasi ||
        villa.recommended_guests ||
        villa.kapasitas ||
        2
      ).toString(),

      // 3. Informasi Kamar
      bedroom: (
        villa.bedroom ||
        villa.bedrooms ||
        loadedRooms.length ||
        1
      ).toString(),
      bathroom: (villa.bathroom || villa.bathrooms || 1).toString(),
      rooms: loadedRooms,
      bed_configuration: villa.bed_configuration || [
        { type: 'double', count: 1, size: '120x200cm' },
      ],
      biaya_extrabed: Number(villa.biaya_extrabed || villa.extra_bed_fee || 0),
      max_extrabed: (
        villa.max_extrabed ||
        villa.extra_bed_capacity ||
        0
      ).toString(),

      // 4. Informasi Kolam
      private_pool:
        villa.private_pool ?? villa.amenities?.private_pool ?? false,
      pool_type:
        villa.pool_type ||
        (villa.private_pool || villa.amenities?.private_pool
          ? 'private'
          : 'none'),
      pool_length:
        villa.pool_length?.toString() ||
        villa.pool?.length?.toString() ||
        '',
      pool_width:
        villa.pool_width?.toString() ||
        villa.pool?.width?.toString() ||
        '',
      pool_depth_shallow:
        villa.pool_depth_shallow?.toString() ||
        villa.pool?.depth_shallow?.toString() ||
        '',
      pool_depth_deep:
        villa.pool_depth_deep?.toString() ||
        villa.pool?.depth_deep?.toString() ||
        '',
      pool_rules: villa.pool_rules || villa.pool?.rules || '',
      floaties: villa.floaties ?? villa.amenities?.floaties ?? false,
      floaties_included:
        villa.floaties_included ??
        villa.pool?.floaties_included ??
        villa.floaties ??
        false,
      floaties_is_free:
        villa.floaties_is_free ?? villa.pool?.floaties_is_free ?? true,
      floaties_fee: Number(
        villa.floaties_fee || villa.pool?.floaties_fee || 0
      ),

      // 5. Lokasi
      maps_text:
        villa.maps_text ||
        villa.location?.maps_text ||
        villa.gmaps_text ||
        '',
      maps_url:
        villa.maps_url ||
        villa.location?.maps_url ||
        villa.gmaps_url ||
        '',
      gmaps: villa.gmaps || villa.location?.gmaps || '',
      alamat:
        villa.alamat ||
        villa.location?.address ||
        villa.address ||
        '',
      latitude:
        villa.latitude?.toString() ||
        villa.location?.latitude?.toString() ||
        '',
      longitude:
        villa.longitude?.toString() ||
        villa.location?.longitude?.toString() ||
        '',
      dari_jalan_utama:
        villa.dari_jalan_utama ||
        villa.location?.dari_jalan_utama ||
        villa.distance_from_main_road ||
        '',
      rating: villa.rating?.toString() || '',
      review_count:
        villa.review_count?.toString() ||
        villa.reviews_count?.toString() ||
        '',

      // 6. Fasilitas
      wifi: villa.wifi ?? villa.amenities?.wifi ?? false,
      kitchen_set: villa.kitchen_set ?? villa.amenities?.kitchen_set ?? false,
      karaoke: villa.karaoke ?? villa.amenities?.karaoke ?? false,
      water_heater:
        villa.water_heater ?? villa.amenities?.water_heater ?? false,
      alat_bbq: villa.alat_bbq ?? villa.amenities?.alat_bbq ?? false,
      biliard: villa.biliard ?? villa.amenities?.biliard ?? false,
      tenis: villa.tenis ?? villa.amenities?.tenis ?? false,
      gathering_space:
        villa.gathering_space ?? villa.amenities?.gathering_space ?? false,
      playground: villa.playground ?? villa.amenities?.playground ?? false,
      smart_tv: villa.smart_tv ?? villa.amenities?.smart_tv ?? false,
      ac: villa.ac ?? villa.amenities?.ac ?? false,
      ac_notes: villa.ac_notes ?? villa.acNotes ?? '',
      custom_facilities: Array.isArray(
        villa.custom_facilities || villa.custom_amenities
      )
        ? villa.custom_facilities || villa.custom_amenities
        : [],

      // 7. Informasi Parkir
      parkir:
        villa.parkir ||
        villa.location?.parkir ||
        villa.parking ||
        '',
      parkir_mobil: (
        villa.parkir_mobil ||
        villa.location?.parking_cars ||
        villa.parking_cars ||
        0
      ).toString(),
      parkir_motor: (
        villa.parkir_motor ||
        villa.location?.parking_motorcycles ||
        villa.parking_motorcycles ||
        0
      ).toString(),

      // 8. Informasi Penting
      kelebihan: (villa.kelebihan || [])
        .map((k: any) =>
          typeof k === 'string'
            ? { advantage: k.trim() }
            : k && k.advantage != null
            ? { ...k, advantage: String(k.advantage).trim() }
            : null
        )
        .filter((k: any) => k && k.advantage),
      kekurangan: (villa.kekurangan || [])
        .map((k: any) =>
          typeof k === 'string'
            ? { disadvantage: k.trim() }
            : k && k.disadvantage != null
            ? { ...k, disadvantage: String(k.disadvantage).trim() }
            : null
        )
        .filter((k: any) => k && k.disadvantage),
      additional:
        villa.additional || villa.rules?.additional_notes || '',

      // 9. Peraturan & Operasional
      house_rules: villa.house_rules || villa.rules?.house_rules || '',
      cancellation_policy:
        villa.cancellation_policy || villa.rules?.cancellation_policy || '',
      checkin_time:
        villa.checkin_time || villa.operational?.checkin_time || '14:00',
      checkout_time:
        villa.checkout_time || villa.operational?.checkout_time || '12:00',
      pic_name: villa.pic_name || villa.operational?.pic_name || '',
      pic_phone: villa.pic_phone || villa.operational?.pic_phone || '',
      status: villa.status || 'draft',

      // 10. Harga & Diskon
      harga_minggu_kamis:
        villa.public_base_price || villa.base_price
          ? Number(
              (villa.public_base_price || villa.base_price)?.price_weekday
            )
          : typeof villa.harga_minggu_kamis === 'number'
          ? villa.harga_minggu_kamis
          : parseInt(villa.harga_minggu_kamis as any) || 0,
      harga_jumat:
        villa.public_base_price || villa.base_price
          ? Number((villa.public_base_price || villa.base_price)?.price_friday)
          : typeof villa.harga_jumat === 'number'
          ? villa.harga_jumat
          : parseInt(villa.harga_jumat as any) || 0,
      harga_sabtu:
        villa.public_base_price || villa.base_price
          ? Number(
              (villa.public_base_price || villa.base_price)?.price_weekend
            )
          : typeof villa.harga_sabtu === 'number'
          ? villa.harga_sabtu
          : parseInt(villa.harga_sabtu as any) || 0,
      diskon: villa.diskon || [],
      faqs: villa.faqs || [],
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setError('')
      setLoading(true)

      if (!(formData.nama_villa ?? '').trim()) {
        setError('Nama katalog harus diisi')
        return
      }

      const payload = {
        // 1. Informasi Dasar
        nama_villa: formData.nama_villa,
        name: formData.nama_villa,
        tentang_villa: formData.tentang_villa || undefined,
        description: formData.tentang_villa || undefined,
        property_type: formData.property_type || 'villa',
        timezone: formData.timezone || 'Asia/Jakarta',
        luas_total: formData.luas_total
          ? parseFloat(formData.luas_total.toString())
          : undefined,
        jumlah_bangunan: formData.jumlah_bangunan
          ? parseInt(formData.jumlah_bangunan.toString())
          : undefined,
        jumlah_lantai: formData.jumlah_lantai
          ? parseInt(formData.jumlah_lantai.toString())
          : undefined,
        pemandangan: formData.pemandangan?.trim() || undefined,
        view_type: formData.pemandangan?.trim() || undefined,

        // 2. Kapasitas
        kapasitas: formData.kapasitas ? parseInt(formData.kapasitas) : 2,
        capacity: formData.kapasitas ? parseInt(formData.kapasitas) : 2,
        kapasitas_max: formData.kapasitas_max
          ? parseInt(formData.kapasitas_max)
          : undefined,
        max_guests: formData.kapasitas_max
          ? parseInt(formData.kapasitas_max)
          : undefined,
        kapasitas_rekomendasi: formData.kapasitas_rekomendasi
          ? parseInt(formData.kapasitas_rekomendasi)
          : undefined,
        recommended_guests: formData.kapasitas_rekomendasi
          ? parseInt(formData.kapasitas_rekomendasi)
          : undefined,

        // 3. Informasi Kamar
        bedroom: formData.bedroom ? parseInt(formData.bedroom) : undefined,
        bedrooms: formData.bedroom ? parseInt(formData.bedroom) : undefined,
        bathroom: formData.bathroom ? parseInt(formData.bathroom) : undefined,
        bathrooms: formData.bathroom ? parseInt(formData.bathroom) : undefined,
        rooms: formData.rooms || [],
        biaya_extrabed: formData.biaya_extrabed || 0,
        extra_bed_fee: formData.biaya_extrabed || 0,
        max_extrabed: formData.max_extrabed
          ? parseInt(formData.max_extrabed)
          : 0,
        extra_bed_capacity: formData.max_extrabed
          ? parseInt(formData.max_extrabed)
          : 0,

        // 4. Informasi Kolam
        pool_type: formData.pool_type || 'none',
        private_pool: formData.pool_type === 'private',
        pool_length: formData.pool_length
          ? parseFloat(formData.pool_length.toString())
          : undefined,
        pool_width: formData.pool_width
          ? parseFloat(formData.pool_width.toString())
          : undefined,
        pool_depth_shallow: formData.pool_depth_shallow
          ? parseFloat(formData.pool_depth_shallow.toString())
          : undefined,
        pool_depth_deep: formData.pool_depth_deep
          ? parseFloat(formData.pool_depth_deep.toString())
          : undefined,
        pool_rules: formData.pool_rules?.trim() || undefined,
        floaties: formData.floaties_included,
        floaties_included: formData.floaties_included,
        floaties_is_free: formData.floaties_is_free,
        floaties_fee: formData.floaties_fee || 0,

        // 5. Lokasi
        maps_text: formData.maps_text?.trim() || undefined,
        maps_url: formData.maps_url?.trim() || undefined,
        gmaps_url: formData.maps_url?.trim() || undefined,
        gmaps: formData.gmaps?.trim() || undefined,
        alamat: formData.alamat?.trim() || undefined,
        address: formData.alamat?.trim() || undefined,
        latitude: formData.latitude
          ? parseFloat(formData.latitude.toString())
          : undefined,
        longitude: formData.longitude
          ? parseFloat(formData.longitude.toString())
          : undefined,
        dari_jalan_utama: formData.dari_jalan_utama?.trim() || undefined,
        distance_from_main_road:
          formData.dari_jalan_utama?.trim() || undefined,
        rating: formData.rating
          ? parseFloat(formData.rating.toString())
          : undefined,
        review_count: formData.review_count
          ? parseInt(formData.review_count.toString())
          : undefined,
        reviews: formReviews,

        // 6. Fasilitas
        wifi: formData.wifi,
        kitchen_set: formData.kitchen_set,
        karaoke: formData.karaoke,
        water_heater: formData.water_heater,
        alat_bbq: formData.alat_bbq,
        biliard: formData.biliard,
        tenis: formData.tenis,
        gathering_space: formData.gathering_space,
        playground: formData.playground,
        smart_tv: formData.smart_tv,
        ac: formData.ac,
        ac_notes: formData.ac ? (formData.ac_notes?.trim() || '') : '',
        custom_facilities: formData.custom_facilities || [],

        // 7. Informasi Parkir
        parkir: formData.parkir?.trim() || undefined,
        parking: formData.parkir?.trim() || undefined,
        parkir_mobil: formData.parkir_mobil
          ? parseInt(formData.parkir_mobil)
          : 0,
        parking_cars: formData.parkir_mobil
          ? parseInt(formData.parkir_mobil)
          : 0,
        parkir_motor: formData.parkir_motor
          ? parseInt(formData.parkir_motor)
          : 0,
        parking_motorcycles: formData.parkir_motor
          ? parseInt(formData.parkir_motor)
          : 0,

        // 8. Informasi Penting
        kelebihan:
          formData.kelebihan?.filter((k) => (k.advantage ?? '').trim()) || [],
        kekurangan:
          formData.kekurangan?.filter((k) => (k.disadvantage ?? '').trim()) ||
          [],
        additional: formData.additional?.trim() || undefined,

        // 9. Peraturan & Operasional
        house_rules: formData.house_rules?.trim() || undefined,
        cancellation_policy:
          formData.cancellation_policy?.trim() || undefined,
        checkin_time: formData.checkin_time?.trim() || undefined,
        checkout_time: formData.checkout_time?.trim() || undefined,
        pic_name: formData.pic_name?.trim() || undefined,
        pic_phone: formData.pic_phone?.trim() || undefined,
        status: formData.status,

        // 10. FAQ
        faqs: formData.faqs?.filter((f) => f && f.question?.trim() && f.answer?.trim()) || [],
      }

      let targetId: number | string | null = villaId || slug || null
      if (isEdit && targetId) {
        await villaApiClient.updateVilla(targetId, payload)
      } else {
        await villaApiClient.createVilla(payload)
      }

      navigate('/katalog')
    } catch (err: any) {
      if (err.response?.status === 422 && err.response?.data?.errors) {
        const laravelErrors = err.response.data.errors as Record<
          string,
          string[]
        >
        const errorMessages = Object.entries(laravelErrors)
          .map(([field, messages]) => `• ${field}: ${messages.join(', ')}`)
          .join('\n')
        setError(titles.general.validationFailed + '\n' + errorMessages)
      } else if (err.response?.data?.message) {
        setError(
          titles.pages.villas.errorMessages.createFailed +
            ': ' +
            err.response.data.message
        )
      } else {
        setError(
          titles.pages.villas.errorMessages.createFailed +
            ': ' +
            (err.message || 'Unknown error')
        )
      }
    } finally {
      setLoading(false)
    }
  }

  if (isLoading || !user) {
    return null
  }

  const formTitles = useTitles()

  const tabsConfig = [
    { value: 'dasar', label: '1. Info Dasar' },
    { value: 'kapasitas', label: '2. Kapasitas' },
    { value: 'kamar', label: '3. Kamar & Bed' },
    { value: 'kolam', label: '4. Kolam Renang' },
    { value: 'lokasi', label: '5. Lokasi & Ulasan' },
    { value: 'fasilitas', label: '6. Fasilitas' },
    { value: 'parkir', label: '7. Parkir' },
    { value: 'catatan', label: '8. Info Penting' },
    { value: 'aturan', label: '9. Peraturan & PIC' },
    { value: 'faq', label: '10. FAQ' },
  ]

  return (
    <AdminLayout
      title={
        isEdit
          ? formTitles.pages.villas.form.titleEdit
          : formTitles.pages.villas.form.titleCreate
      }
      rightContent={
        <Button variant="outline" onClick={() => navigate('/katalog')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          {titles.general.back}
        </Button>
      }
    >
      <div className="flex flex-1 flex-col gap-4 p-0 lg:p-4 pt-0">
        {error && (
          <Card className="border-destructive/50 bg-destructive/10">
            <CardContent className="pt-6">
              <p className="text-sm text-destructive whitespace-pre-line">
                {error}
              </p>
            </CardContent>
          </Card>
        )}

        <form onSubmit={handleSubmit}>
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full space-y-4"
          >
            {/* Mobile Dropdown */}
            <div className="sm:hidden">
              <Select value={activeTab} onValueChange={setActiveTab}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Pilih Bagian Form" />
                </SelectTrigger>
                <SelectContent>
                  {tabsConfig.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Desktop Tabs */}
            <div className="hidden sm:block">
              <div className="overflow-x-auto pb-1">
                <TabsList className="inline-flex w-max gap-0 bg-muted/70 p-1">
                  {tabsConfig.map((t) => (
                    <TabsTrigger
                      key={t.value}
                      value={t.value}
                      className="whitespace-nowrap text-xs font-medium px-3 py-1.5"
                    >
                      {t.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </div>
            </div>

            {/* Tab Contents */}
            <TabsContent value="dasar" className="space-y-6">
              <InformasiDasarSection
                formData={formData}
                setFormData={setFormData}
              />
            </TabsContent>

            <TabsContent value="kapasitas" className="space-y-6">
              <KapasitasSection
                formData={formData}
                setFormData={setFormData}
              />
            </TabsContent>

            <TabsContent value="kamar" className="space-y-6">
              <InformasiKamarSection
                formData={formData}
                setFormData={setFormData}
              />
            </TabsContent>

            <TabsContent value="kolam" className="space-y-6">
              <InformasiKolamSection
                formData={formData}
                setFormData={setFormData}
              />
            </TabsContent>

            <TabsContent value="lokasi" className="space-y-6">
              <LokasiSection
                formData={formData}
                setFormData={setFormData}
                formReviews={formReviews}
                fetchingLocation={fetchingLocation}
                syncingReviews={syncingReviews}
                locationSuccess={locationSuccess}
                isEdit={isEdit}
                onFetchLocation={handleFetchLocation}
                onSyncReviews={handleSyncReviews}
              />
            </TabsContent>

            <TabsContent value="fasilitas" className="space-y-6">
              <FasilitasSection
                formData={formData}
                setFormData={setFormData}
              />
            </TabsContent>

            <TabsContent value="parkir" className="space-y-6">
              <InformasiParkirSection
                formData={formData}
                setFormData={setFormData}
              />
            </TabsContent>

            <TabsContent value="catatan" className="space-y-6">
              <InformasiPentingSection
                formData={formData}
                setFormData={setFormData}
              />
            </TabsContent>

            <TabsContent value="aturan" className="space-y-6">
              <PeraturanOperasionalSection
                formData={formData}
                setFormData={setFormData}
              />
            </TabsContent>

            <TabsContent value="faq" className="space-y-6">
              <FaqSection
                formData={formData}
                setFormData={setFormData}
              />
            </TabsContent>
          </Tabs>

          {/* Footer / Action Buttons */}
          <div className="mt-6 flex items-center gap-3">
            <Button type="submit" disabled={loading} className="min-w-[140px]">
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              {isEdit
                ? titles.pages.villas.form.buttonUpdate
                : titles.pages.villas.form.buttonCreate}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/katalog')}
            >
              {titles.general.cancel}
            </Button>
          </div>
        </form>
      </div>
    </AdminLayout>
  )
}
