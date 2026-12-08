export interface BedConfiguration {
  type: 'single' | 'double' | 'king' | 'queen' | 'bunk' | 'sofa'
  count: number
  size: string
  custom_length?: number
  custom_width?: number
}

export interface RoomBed {
  id?: number
  type: 'single' | 'double' | 'king' | 'queen' | 'bunk' | 'sofa'
  bed_type?: 'single' | 'double' | 'king' | 'queen' | 'bunk' | 'sofa'
  count: number
  quantity?: number
  size?: string
}

export interface RoomConfiguration {
  id?: number
  name: string
  floor: number
  capacity?: number
  bathroom_type?: string
  notes?: string
  beds: RoomBed[]
}

export interface Discount {
  start_date?: string
  end_date?: string
  date?: string
  discount_type: 'percentage' | 'fixed'
  discount: number
}

export interface Advantage {
  advantage: string
}

export interface Disadvantage {
  disadvantage: string
}

export interface FaqItem {
  id?: number | string
  question: string
  answer: string
  sort_order?: number
}

export interface KatalogFormData {
  // 1. Informasi Dasar
  nama_villa: string
  tentang_villa: string
  property_type: string
  timezone: string
  luas_total: string
  jumlah_bangunan: string
  jumlah_lantai: string
  pemandangan: string

  // 2. Kapasitas
  kapasitas: string
  kapasitas_max: string
  kapasitas_rekomendasi: string

  // 3. Informasi Kamar
  bedroom: string
  bathroom: string
  rooms: RoomConfiguration[]
  bed_configuration?: BedConfiguration[]
  biaya_extrabed: number
  max_extrabed: string

  // 4. Informasi Kolam
  private_pool: boolean
  pool_type: 'none' | 'private' | 'shared'
  pool_length: string
  pool_width: string
  pool_depth_shallow: string
  pool_depth_deep: string
  pool_rules: string
  floaties: boolean
  floaties_included: boolean
  floaties_is_free: boolean
  floaties_fee: number

  // 5. Lokasi
  maps_text: string
  maps_url: string
  gmaps: string
  alamat: string
  rating: string
  review_count?: string
  latitude: string
  longitude: string
  dari_jalan_utama: string

  // 6. Fasilitas
  wifi: boolean
  kitchen_set: boolean
  karaoke: boolean
  water_heater: boolean
  alat_bbq: boolean
  biliard: boolean
  tenis: boolean
  gathering_space: boolean
  playground: boolean
  smart_tv: boolean
  ac: boolean
  ac_notes: string
  custom_facilities: string[]

  // 7. Informasi Parkir
  parkir: string
  parkir_mobil: string
  parkir_motor: string

  // 8. Informasi Penting
  kelebihan?: Advantage[]
  kekurangan?: Disadvantage[]
  additional: string

  // 9. Peraturan & Operasional
  house_rules: string
  cancellation_policy: string
  checkin_time: string
  checkout_time: string
  pic_name: string
  pic_phone: string
  status: string

  // 10. FAQ / Tanya Jawab
  faqs: FaqItem[]

  // 11. Pricing & Diskon
  harga_minggu_kamis: number
  harga_jumat: number
  harga_sabtu: number
  diskon?: Discount[]

  // Legacy fields (optional)
  airbnb_link?: string
  airbnb_html?: string
  ical_url?: string
}

export const EMPTY_KATALOG_FORM: KatalogFormData = {
  nama_villa: '',
  tentang_villa: '',
  property_type: 'villa',
  timezone: 'Asia/Jakarta',
  luas_total: '',
  jumlah_bangunan: '1',
  jumlah_lantai: '1',
  pemandangan: '',

  kapasitas: '2',
  kapasitas_max: '2',
  kapasitas_rekomendasi: '2',

  bedroom: '1',
  bathroom: '1',
  rooms: [
    {
      name: 'Kamar 1 (Lantai 1)',
      floor: 1,
      capacity: 2,
      beds: [{ type: 'double', bed_type: 'double', count: 1, quantity: 1, size: '120x200cm' }],
    },
  ],
  bed_configuration: [{ type: 'double', count: 1, size: '120x200cm' }],
  biaya_extrabed: 0,
  max_extrabed: '0',

  private_pool: false,
  pool_type: 'none',
  pool_length: '',
  pool_width: '',
  pool_depth_shallow: '',
  pool_depth_deep: '',
  pool_rules: '',
  floaties: false,
  floaties_included: false,
  floaties_is_free: true,
  floaties_fee: 0,

  maps_text: '',
  maps_url: '',
  gmaps: '',
  alamat: '',
  rating: '',
  review_count: '',
  latitude: '',
  longitude: '',
  dari_jalan_utama: '',

  wifi: false,
  kitchen_set: false,
  karaoke: false,
  water_heater: false,
  alat_bbq: false,
  biliard: false,
  tenis: false,
  gathering_space: false,
  playground: false,
  smart_tv: false,
  ac: false,
  ac_notes: '',
  custom_facilities: [],

  parkir: '',
  parkir_mobil: '0',
  parkir_motor: '0',

  kelebihan: [],
  kekurangan: [],
  additional: '',

  house_rules: '',
  cancellation_policy: '',
  checkin_time: '14:00',
  checkout_time: '12:00',
  pic_name: '',
  pic_phone: '',
  status: 'draft',

  faqs: [],

  harga_minggu_kamis: 0,
  harga_jumat: 0,
  harga_sabtu: 0,
  diskon: [],

  airbnb_link: '',
  airbnb_html: '',
  ical_url: '',
}
