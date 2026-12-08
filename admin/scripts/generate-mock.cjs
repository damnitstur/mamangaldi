const fs = require('fs');
const path = require('path');

const raw = fs.readFileSync('/opt/mamangaldi/backend/storage/json/index.json', 'utf8');
const indexJson = JSON.parse(raw);

const mockVillas = indexJson.map((v, idx) => {
  const numId = v.numeric_id || idx + 1;
  const weekday = Number(v.pricing?.weekday ?? v.public_base_price?.price_weekday ?? v.harga_minggu_kamis ?? 0);
  const friday = Number(v.pricing?.friday ?? v.public_base_price?.price_friday ?? v.harga_jumat ?? 0);
  const weekend = Number(v.pricing?.weekend ?? v.public_base_price?.price_weekend ?? v.harga_sabtu ?? 0);

  return {
    id: numId,
    numeric_id: numId,
    nama_villa: (v.name || `Villa ${numId}`).trim(),
    slug: v.slug || `villa-${numId}`,
    tentang_villa: v.description || v.tentang_villa || '',
    kapasitas: Number(v.capacity || v.kapasitas || 10),
    bedroom: Number(v.bedrooms || v.bedroom || 2),
    bathroom: Number(v.bathrooms || v.bathroom || 1),
    bed_configuration: v.bed_configuration || [],
    private_pool: v.private_pool ?? (v.amenities ? !!v.amenities.private_pool : true),
    pool_length: String(v.pool_length || (v.pool && v.pool.length) || '8'),
    pool_width: String(v.pool_width || (v.pool && v.pool.width) || '4'),
    pool_depth_shallow: String(v.pool_depth_shallow || (v.pool && v.pool.depth_shallow) || '1.2'),
    pool_depth_deep: String(v.pool_depth_deep || (v.pool && v.pool.depth_deep) || '1.6'),
    jumlah_bangunan: Number(v.jumlah_bangunan || (v.property && v.property.jumlah_bangunan) || 1),
    luas_total: String(v.luas_total || (v.property && v.property.luas_total) || '500'),
    jumlah_lantai: Number(v.jumlah_lantai || (v.property && v.property.jumlah_lantai) || 2),
    detail_lantai: v.detail_lantai || '',
    karaoke: v.karaoke ?? (v.amenities ? !!v.amenities.karaoke : true),
    wifi: v.wifi ?? (v.amenities ? !!v.amenities.wifi : true),
    water_heater: v.water_heater ?? (v.amenities ? !!v.amenities.water_heater : true),
    kitchen_set: v.kitchen_set ?? (v.amenities ? !!v.amenities.kitchen_set : true),
    alat_bbq: v.alat_bbq ?? (v.amenities ? !!v.amenities.alat_bbq : true),
    biliard: v.biliard ?? (v.amenities ? !!v.amenities.biliard : false),
    tenis: v.tenis ?? (v.amenities ? !!v.amenities.tenis : false),
    gathering_space: v.gathering_space ?? (v.amenities ? !!v.amenities.gathering_space : true),
    playground: v.playground ?? (v.amenities ? !!v.amenities.playground : false),
    floaties: v.floaties ?? (v.amenities ? !!v.amenities.floaties : false),
    smart_tv: v.smart_tv ?? (v.amenities ? !!v.amenities.smart_tv : true),
    maps_text: v.maps_text || (v.location && v.location.maps_text) || '',
    maps_url: v.maps_url || (v.location && v.location.maps_url) || '',
    gmaps: v.gmaps || (v.location && v.location.gmaps) || '',
    alamat: v.alamat || (v.location && v.location.address) || 'Puncak, Cisarua, Bogor, Jawa Barat',
    latitude: v.latitude || (v.location && v.location.latitude) || -6.6875,
    longitude: v.longitude || (v.location && v.location.longitude) || 106.9458,
    dari_jalan_utama: v.dari_jalan_utama || (v.location && v.location.dari_jalan_utama) || '500 meter',
    parkir: v.parkir || (v.location && v.location.parkir) || 'Kapasitas 6 Mobil',
    pemandangan: v.pemandangan || (v.location && v.location.pemandangan) || 'Pegunungan & City Light',
    airbnb_link: v.airbnb_link || '',
    airbnb_html: v.airbnb_html || '',
    ical_url: v.ical_url || '',
    harga_minggu_kamis: weekday,
    harga_jumat: friday,
    harga_sabtu: weekend,
    base_price: {
      price_weekday: weekday,
      price_friday: friday,
      price_weekend: weekend,
    },
    public_base_price: {
      price_weekday: weekday,
      price_friday: friday,
      price_weekend: weekend,
    },
    diskon: v.diskon || [],
    additional: v.additional || v.additional_notes || '',
    house_rules: v.house_rules || (v.rules && v.rules.house_rules) || 'Dilarang merokok di dalam kamar tidur.',
    cancellation_policy: v.cancellation_policy || (v.rules && v.rules.cancellation_policy) || 'Kebijakan refund sesuai ketentuan.',
    checkin_time: v.checkin_time || (v.operational && v.operational.checkin_time) || '14:00',
    checkout_time: v.checkout_time || (v.operational && v.operational.checkout_time) || '12:00',
    pic_name: v.pic_name || (v.operational && v.operational.pic_name) || 'Pak Agus',
    pic_phone: v.pic_phone || (v.operational && v.operational.pic_phone) || '081234567890',
    rating: v.rating || '4.9',
    status: v.status || (v.isActive !== false ? 'published' : 'draft'),
    property_type: v.property_type || 'Villa',
    kelebihan: v.kelebihan || [],
    kekurangan: v.kekurangan || [],
    thumbnail: v.thumbnail || (v.media && v.media[0] && v.media[0].url) || '/images/placeholder.jpg',
    media: v.media || [],
    gallery_images: v.gallery_images || [],
    created_at: v.created_at || '2024-01-01T00:00:00.000Z',
    updated_at: v.updated_at || '2026-09-12T00:00:00.000Z',
  };
});

fs.mkdirSync('/opt/mamangaldi/admin/src/mock/data', { recursive: true });
const content = `import { Villa } from "@/api/VillaApiClient";\n\nexport const initialMockVillas: Villa[] = ${JSON.stringify(mockVillas, null, 2)};\n`;
fs.writeFileSync('/opt/mamangaldi/admin/src/mock/data/mockVillas.ts', content, 'utf8');
console.log('SUCCESS: Written mockVillas.ts with', mockVillas.length, 'villas');
