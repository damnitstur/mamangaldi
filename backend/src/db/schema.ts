import {
  pgTable,
  serial,
  varchar,
  text,
  integer,
  numeric,
  boolean,
  timestamp,
  date,
  jsonb,
  index,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// ─── 1. ADMIN & USERS ────────────────────────────────────────────────────────
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  role: varchar('role', { length: 50 }).notNull().default('admin'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const userTasks = pgTable('user_tasks', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  taskType: varchar('task_type', { length: 50 }).notNull().default('villa_data_completion'),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  propertyIds: jsonb('property_ids').$type<number[]>().notNull(),
  currentPropertyIndex: integer('current_property_index').notNull().default(0),
  currentStep: integer('current_step').notNull().default(1),
  draftAnswers: jsonb('draft_answers').$type<Record<string, any>>().default({}),
  isCompleted: boolean('is_completed').notNull().default(false),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// ─── 2. VILLAS (NORMALIZED) ───────────────────────────────────────────────────

// Master Taxonomy Tipe Properti (Villa, Glamping, Home Stay, Resort, dll.)
export const propertyTypes = pgTable('property_types', {
  id: serial('id').primaryKey(),
  slug: varchar('slug', { length: 50 }).notNull().unique(),
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description'),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// Tabel Induk Properti
export const properties = pgTable('properties', {
  id: serial('id').primaryKey(),
  uuid: varchar('uuid', { length: 36 }).notNull().unique(),
  slug: varchar('slug', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull(),
  propertyType: varchar('property_type', { length: 50 }).notNull().default('villa'),
  timezone: varchar('timezone', { length: 50 }).notNull().default('Asia/Jakarta'),
  status: varchar('status', { length: 50 }).notNull().default('published'), // draft, published, archived
  isFeatured: boolean('is_featured').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// Detail Deskripsi & Aturan (1-to-1)
export const propertyDetails = pgTable('property_details', {
  propertyId: integer('property_id')
    .primaryKey()
    .references(() => properties.id, { onDelete: 'cascade' }),
  about: text('about'),
  additionalNotes: text('additional_notes'),
  houseRules: text('house_rules'),
  cancellationPolicy: text('cancellation_policy'),
  customAmenities: jsonb('custom_amenities').$type<string[]>(),
  acNotes: text('ac_notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// Kapasitas Tamu (1-to-1)
export const propertyCapacity = pgTable('property_capacity', {
  propertyId: integer('property_id')
    .primaryKey()
    .references(() => properties.id, { onDelete: 'cascade' }),
  defaultCapacity: integer('default_capacity').notNull().default(2),
  recommendedGuests: integer('recommended_guests').notNull().default(2),
  maxGuests: integer('max_guests').notNull().default(2),
  extraBedCapacity: integer('extra_bed_capacity').notNull().default(0),
  extraBedFee: numeric('extra_bed_fee', { precision: 12, scale: 2 }).default('0'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// Spesifikasi Bangunan & Kolam (1-to-1)
export const propertySpecs = pgTable('property_specs', {
  propertyId: integer('property_id')
    .primaryKey()
    .references(() => properties.id, { onDelete: 'cascade' }),
  bedroomCount: integer('bedroom_count').notNull().default(1),
  bathroomCount: integer('bathroom_count').notNull().default(1),
  floorCount: integer('floor_count').notNull().default(1),
  buildingCount: integer('building_count').notNull().default(1),
  totalArea: numeric('total_area', { precision: 10, scale: 2 }),
  poolType: varchar('pool_type', { length: 50 }).default('none'), // none, private, shared
  poolLength: numeric('pool_length', { precision: 6, scale: 2 }),
  poolWidth: numeric('pool_width', { precision: 6, scale: 2 }),
  poolDepthShallow: integer('pool_depth_shallow'),
  poolDepthDeep: integer('pool_depth_deep'),
  poolRules: text('pool_rules'),
  floatiesIncluded: boolean('floaties_included').default(false),
  floatiesIsFree: boolean('floaties_is_free').default(true),
  floatiesFee: numeric('floaties_fee', { precision: 12, scale: 2 }).default('0'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// Lokasi & Peta (1-to-1)
export const propertyLocations = pgTable('property_locations', {
  propertyId: integer('property_id')
    .primaryKey()
    .references(() => properties.id, { onDelete: 'cascade' }),
  address: text('address'),
  city: varchar('city', { length: 100 }),
  latitude: numeric('latitude', { precision: 11, scale: 8 }),
  longitude: numeric('longitude', { precision: 11, scale: 8 }),
  distanceFromMainRoad: varchar('distance_from_main_road', { length: 100 }),
  gmapsUrl: varchar('gmaps_url', { length: 500 }),
  gmapsText: varchar('gmaps_text', { length: 255 }),
  gmaps: text('gmaps'),
  parking: varchar('parking', { length: 100 }),
  parkingCars: integer('parking_cars').default(0),
  parkingMotorcycles: integer('parking_motorcycles').default(0),
  viewType: varchar('view_type', { length: 100 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// Pemasaran & SEO (1-to-1)
export const propertyMarketing = pgTable('property_marketing', {
  propertyId: integer('property_id')
    .primaryKey()
    .references(() => properties.id, { onDelete: 'cascade' }),
  rating: numeric('rating', { precision: 3, scale: 2 }).default('5.00'),
  reviewCount: integer('review_count').default(0),
  pros: jsonb('pros').$type<string[]>(),
  cons: jsonb('cons').$type<string[]>(),
  seoTitle: varchar('seo_title', { length: 255 }),
  seoDescription: text('seo_description'),
  airbnbLink: varchar('airbnb_link', { length: 500 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// Operasional (1-to-1)
export const propertyOperations = pgTable('property_operations', {
  propertyId: integer('property_id')
    .primaryKey()
    .references(() => properties.id, { onDelete: 'cascade' }),
  operationalStatus: varchar('operational_status', { length: 30 }).notNull().default('active'), // active, maintenance, inactive
  checkinTime: varchar('checkin_time', { length: 10 }).notNull().default('14:00'),
  checkoutTime: varchar('checkout_time', { length: 10 }).notNull().default('12:00'),
  picName: varchar('pic_name', { length: 100 }),
  picPhone: varchar('pic_phone', { length: 30 }),
  internalNotes: text('internal_notes'),
  bankName: varchar('bank_name', { length: 100 }).notNull().default('BCA'),
  bankAccountNumber: varchar('bank_account_number', { length: 50 }).notNull().default('-'),
  bankAccountName: varchar('bank_account_name', { length: 255 }).notNull().default('MAMANG ALDI'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// Harga Dasar & Tarif (1-to-1)
export const propertyPricing = pgTable('property_pricing', {
  propertyId: integer('property_id')
    .primaryKey()
    .references(() => properties.id, { onDelete: 'cascade' }),
  priceWeekday: numeric('price_weekday', { precision: 12, scale: 2 }).notNull().default('0'),
  priceFriday: numeric('price_friday', { precision: 12, scale: 2 }).notNull().default('0'),
  priceWeekend: numeric('price_weekend', { precision: 12, scale: 2 }).notNull().default('0'),
  cleaningFee: numeric('cleaning_fee', { precision: 12, scale: 2 }).default('0'),
  depositAmount: numeric('deposit_amount', { precision: 12, scale: 2 }).default('0'),
  discounts: jsonb('discounts').$type<any[]>(),
  pricingRules: jsonb('pricing_rules').$type<any[]>(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// Media / Galeri (1-to-many)
export const propertyMedia = pgTable('property_media', {
  id: serial('id').primaryKey(),
  propertyId: integer('property_id')
    .notNull()
    .references(() => properties.id, { onDelete: 'cascade' }),
  type: varchar('type', { length: 20 }).notNull().default('image'), // image, video, floorplan
  url: varchar('url', { length: 2048 }).notNull(),
  altText: varchar('alt_text', { length: 255 }),
  category: varchar('category', { length: 50 }).default('general'), // exterior, interior, bedroom, pool, etc.
  isCover: boolean('is_cover').notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
  metadata: jsonb('metadata').$type<{
    sizes?: {
      thumbnail?: string;
      medium?: string;
      high?: string;
      original?: string;
    };
    width?: number;
    height?: number;
    format?: string;
    fileSize?: number;
    fileName?: string;
    category?: string;
  }>(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// Ulasan Properti / Reviews Google Maps (1-to-many)
export const propertyReviews = pgTable('property_reviews', {
  id: serial('id').primaryKey(),
  propertyId: integer('property_id')
    .notNull()
    .references(() => properties.id, { onDelete: 'cascade' }),
  authorName: varchar('author_name', { length: 255 }).notNull(),
  authorPhotoUrl: text('author_photo_url'),
  rating: integer('rating').notNull().default(5),
  reviewText: text('review_text'),
  reviewDate: varchar('review_date', { length: 100 }),
  publishedAtDate: timestamp('published_at_date', { withTimezone: true }),
  reviewUrl: text('review_url'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// Kamar Tidur (1-to-many)
export const propertyRooms = pgTable('property_rooms', {
  id: serial('id').primaryKey(),
  propertyId: integer('property_id')
    .notNull()
    .references(() => properties.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 100 }).notNull(),
  floor: integer('floor').notNull().default(1),
  capacity: integer('capacity').notNull().default(2),
  bathroomType: varchar('bathroom_type', { length: 50 }), // ensuite, shared
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// Tempat Tidur per Kamar (1-to-many ke Room)
export const propertyBeds = pgTable('property_beds', {
  id: serial('id').primaryKey(),
  propertyRoomId: integer('property_room_id')
    .notNull()
    .references(() => propertyRooms.id, { onDelete: 'cascade' }),
  bedType: varchar('bed_type', { length: 50 }).notNull(), // king, queen, single, bunk, sofa, double
  quantity: integer('quantity').notNull().default(1),
  size: varchar('size', { length: 50 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// FAQ Properti / Pertanyaan Umum (1-to-many)
export const propertyFaqs = pgTable('property_faqs', {
  id: serial('id').primaryKey(),
  propertyId: integer('property_id')
    .notNull()
    .references(() => properties.id, { onDelete: 'cascade' }),
  question: text('question').notNull(),
  answer: text('answer').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// Koneksi OTA & Channel Manager (1-to-many)
export const propertyOtaChannels = pgTable('property_ota_channels', {
  id: serial('id').primaryKey(),
  propertyId: integer('property_id')
    .notNull()
    .references(() => properties.id, { onDelete: 'cascade' }),
  channel: varchar('channel', { length: 50 }).notNull(), // airbnb, booking, agoda, other
  channelName: varchar('channel_name', { length: 100 }).notNull().default('Airbnb'),
  listingUrl: varchar('listing_url', { length: 500 }),
  icalUrl: varchar('ical_url', { length: 1000 }),
  syncEnabled: boolean('sync_enabled').notNull().default(true),
  syncStatus: varchar('sync_status', { length: 30 }).notNull().default('idle'), // idle, healthy, warning, failed
  lastSyncedAt: timestamp('last_synced_at', { withTimezone: true }),
  lastSyncError: text('last_sync_error'),
  apiConfig: jsonb('api_config').$type<{
    apiKey?: string;
    clientId?: string;
    propertyIdInOta?: string;
    webhookSecret?: string;
    sandboxMode?: boolean;
  }>(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
},
(t) => [index('idx_ota_channels_property').on(t.propertyId)]);

// Integrasi Google Calendar 2-Way Realtime Sync (1-to-1 per properti)
export const propertyGoogleCalendars = pgTable('property_google_calendars', {
  id: serial('id').primaryKey(),
  propertyId: integer('property_id')
    .notNull()
    .unique()
    .references(() => properties.id, { onDelete: 'cascade' }),
  googleAccountEmail: varchar('google_account_email', { length: 255 }),
  calendarId: varchar('calendar_id', { length: 255 }).notNull().default('primary'),
  calendarName: varchar('calendar_name', { length: 255 }).default('Primary Calendar'),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  tokenExpiresAt: timestamp('token_expires_at', { withTimezone: true }),
  syncToken: varchar('sync_token', { length: 500 }),
  channelId: varchar('channel_id', { length: 255 }),
  resourceId: varchar('resource_id', { length: 255 }),
  channelExpiration: timestamp('channel_expiration', { withTimezone: true }),
  isActive: boolean('is_active').notNull().default(true),
  apiClientId: varchar('api_client_id', { length: 255 }),
  apiClientSecret: text('api_client_secret'),
  lastSyncedAt: timestamp('last_synced_at', { withTimezone: true }),
  lastSyncError: text('last_sync_error'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// Master Fasilitas / Amenities
export const amenities = pgTable('amenities', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  slug: varchar('slug', { length: 100 }).notNull().unique(),
  icon: varchar('icon', { length: 100 }),
  category: varchar('category', { length: 50 }).default('general'),
});

// Relasi Properti <-> Amenities (Many-to-Many)
export const propertyAmenities = pgTable('property_amenities', {
  propertyId: integer('property_id')
    .notNull()
    .references(() => properties.id, { onDelete: 'cascade' }),
  amenityId: integer('amenity_id')
    .notNull()
    .references(() => amenities.id, { onDelete: 'cascade' }),
});

// ─── 3. CAFE NU SAE (PRODUCTS & CATEGORIES) ──────────────────────────────────
export const cafeCategories = pgTable('cafe_categories', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  slug: varchar('slug', { length: 100 }).notNull().unique(),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const cafeProducts = pgTable('cafe_products', {
  id: serial('id').primaryKey(),
  categoryId: integer('category_id')
    .notNull()
    .references(() => cafeCategories.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 255 }).notNull().unique(),
  description: text('description'),
  price: numeric('price', { precision: 12, scale: 2 }).notNull(),
  discountedPrice: numeric('discounted_price', { precision: 12, scale: 2 }),
  imageUrl: varchar('image_url', { length: 2048 }),
  isFeatured: boolean('is_featured').notNull().default(false), // untuk section unggulan di beranda
  isAvailable: boolean('is_available').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  tags: jsonb('tags').$type<string[]>(), // e.g. ["signature", "cold", "bestseller"]
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// ─── 4. BOOKINGS & AVAILABILITY ──────────────────────────────────────────────
export const bookings = pgTable('bookings', {
  id: serial('id').primaryKey(),
  bookingCode: varchar('booking_code', { length: 50 }).notNull().unique(),
  propertyId: integer('property_id')
    .notNull()
    .references(() => properties.id, { onDelete: 'restrict' }),
  customerName: varchar('customer_name', { length: 255 }).notNull(),
  customerPhone: varchar('customer_phone', { length: 50 }).notNull(),
  customerEmail: varchar('customer_email', { length: 255 }),
  checkIn: date('check_in').notNull(),
  checkOut: date('check_out').notNull(),
  guestCount: integer('guest_count').notNull().default(2),
  totalPrice: numeric('total_price', { precision: 12, scale: 2 }).notNull(),
  status: varchar('status', { length: 30 }).notNull().default('pending'), // pending, confirmed, cancelled, completed
  notes: text('notes'),
  googleEventId: varchar('google_event_id', { length: 255 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
},
(t) => [
  index('idx_bookings_property_status').on(t.propertyId, t.status),
  index('idx_bookings_checkout').on(t.checkOut),
]);

export const propertyUnavailableDates = pgTable('property_unavailable_dates', {
  id: serial('id').primaryKey(),
  propertyId: integer('property_id')
    .notNull()
    .references(() => properties.id, { onDelete: 'cascade' }),
  date: date('date').notNull(),
  reason: varchar('reason', { length: 50 }).notNull().default('booked'), // booked, maintenance, manual_block
  notes: text('notes'),
  bookingId: integer('booking_id').references(() => bookings.id, { onDelete: 'set null' }),
  googleEventId: varchar('google_event_id', { length: 255 }),
},
(t) => [index('idx_unavailable_property_date').on(t.propertyId, t.date)]);

// ─── 5. INVOICES (FINANCIAL DOCUMENTS) ──────────────────────────────────
// Invoice is a snapshot of financial data. Once issued, content is immutable.

export const invoices = pgTable('invoices', {
  id: serial('id').primaryKey(),
  invoiceNo: varchar('invoice_no', { length: 50 }).notNull().unique(),
  bookingCode: varchar('booking_code', { length: 50 }),
  propertyId: integer('property_id')
    .notNull()
    .references(() => properties.id, { onDelete: 'restrict' }),

  // Customer snapshot
  customerName: varchar('customer_name', { length: 255 }).notNull(),
  customerPhone: varchar('customer_phone', { length: 50 }).notNull(),
  customerEmail: varchar('customer_email', { length: 255 }),
  guestName: varchar('guest_name', { length: 255 }),

  // Villa snapshot
  villaName: varchar('villa_name', { length: 255 }).notNull(),
  villaAddress: text('villa_address'),

  // Financial summary
  subTotal: numeric('sub_total', { precision: 15, scale: 2 }).notNull().default('0'),
  otherFees: numeric('other_fees', { precision: 15, scale: 2 }).notNull().default('0'),
  totalPrice: numeric('total_price', { precision: 15, scale: 2 }).notNull().default('0'),
  dpAmount: numeric('dp_amount', { precision: 15, scale: 2 }).notNull().default('0'),
  paidAmount: numeric('paid_amount', { precision: 15, scale: 2 }).notNull().default('0'),
  dueAmount: numeric('due_amount', { precision: 15, scale: 2 }).notNull().default('0'),

  // Financial separation (from katalogvila logic)
  invoiceTotal: numeric('invoice_total', { precision: 15, scale: 2 }).notNull().default('0'),
  depositTotal: numeric('deposit_total', { precision: 15, scale: 2 }).notNull().default('0'),
  grandTotalDue: numeric('grand_total_due', { precision: 15, scale: 2 }).notNull().default('0'),

  // Stay details
  checkInDate: date('checkin_date'),
  checkOutDate: date('checkout_date'),
  pax: integer('pax'),

  // Daily pricing snapshot (JSON)
  dailyPricing: jsonb('daily_pricing'),
  specialPriceDates: jsonb('special_price_dates'),
  lineItems: jsonb('line_items'), // snapshot of line items

  // Pricing details
  customWeekdayPrice: numeric('custom_weekday_price', { precision: 15, scale: 2 }),
  customFridayPrice: numeric('custom_friday_price', { precision: 15, scale: 2 }),
  customWeekendPrice: numeric('custom_weekend_price', { precision: 15, scale: 2 }),

  // Payment info
  paymentMethod: varchar('payment_method', { length: 50 }),
  paymentExpiresAt: timestamp('payment_expires_at', { withTimezone: true }),

  // Bank snapshot (per-villa rekening, fallback ke propertyOperations jika null)
  bankName: varchar('bank_name', { length: 100 }),
  bankAccountNumber: varchar('bank_account_number', { length: 50 }),
  bankAccountName: varchar('bank_account_name', { length: 255 }),

  // Status axes
  status: varchar('status', { length: 30 }).notNull().default('unpaid'), // unpaid, partial, paid, overdue, refunded
  lifecycleStatus: varchar('lifecycle_status', { length: 20 }).notNull().default('draft'), // draft, issued, closed, void
  isPaid: boolean('is_paid').notNull().default(false),

  // Lifecycle timestamps & actors
  issuedAt: timestamp('issued_at', { withTimezone: true }),
  issuedBy: integer('issued_by').references(() => users.id, { onDelete: 'set null' }),
  voidedAt: timestamp('voided_at', { withTimezone: true }),
  voidedBy: integer('voided_by').references(() => users.id, { onDelete: 'set null' }),
  voidReason: text('void_reason'),
  closedAt: timestamp('closed_at', { withTimezone: true }),
  closedBy: integer('closed_by').references(() => users.id, { onDelete: 'set null' }),

  // Admin notes (always mutable)
  adminNotes: text('admin_notes'),

  // Email tracking
  emailSentAt: timestamp('email_sent_at', { withTimezone: true }),
  emailSentTo: varchar('email_sent_to', { length: 255 }),

  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const invoiceItems = pgTable('invoice_items', {
  id: serial('id').primaryKey(),
  invoiceId: integer('invoice_id')
    .notNull()
    .references(() => invoices.id, { onDelete: 'cascade' }),
  date: date('date'),
  label: varchar('label', { length: 255 }).notNull(),
  qty: integer('qty').notNull().default(1),
  price: numeric('price', { precision: 15, scale: 2 }).notNull().default('0'),
  total: numeric('total', { precision: 15, scale: 2 }).notNull().default('0'),
  note: text('note'),
  category: varchar('category', { length: 50 }).notNull().default('accommodation'), // accommodation, fee, deposit, extra_charge, discount, tax
  itemType: varchar('item_type', { length: 50 }),
  paymentType: varchar('payment_type', { length: 20 }), // dp, pelunasan
  paymentSequence: integer('payment_sequence'),
  isPayment: boolean('is_payment').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const invoiceBillings = pgTable('invoice_billings', {
  id: serial('id').primaryKey(),
  uuid: varchar('uuid', { length: 36 }).notNull().unique(),
  invoiceId: integer('invoice_id')
    .notNull()
    .references(() => invoices.id, { onDelete: 'cascade' }),
  label: varchar('label', { length: 255 }).notNull(),
  billingType: varchar('billing_type', { length: 50 }).notNull().default('standard'), // standard, down_payment, settlement, deposit, custom
  amount: numeric('amount', { precision: 15, scale: 2 }).notNull(),
  dueDate: date('due_date'),
  status: varchar('status', { length: 30 }).notNull().default('unpaid'), // unpaid, paid, cancelled
  paymentMethodMode: varchar('payment_method_mode', { length: 30 }).notNull().default('both'), // midtrans, manual, both
  paymentUrl: varchar('payment_url', { length: 500 }),
  issuedAt: timestamp('issued_at', { withTimezone: true }),
  paidAt: timestamp('paid_at', { withTimezone: true }),
  cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
  createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// ─── RELATIONS DEFINITION ────────────────────────────────────────────────────
export const propertiesRelations = relations(properties, ({ one, many }) => ({
  details: one(propertyDetails, {
    fields: [properties.id],
    references: [propertyDetails.propertyId],
  }),
  capacity: one(propertyCapacity, {
    fields: [properties.id],
    references: [propertyCapacity.propertyId],
  }),
  specs: one(propertySpecs, {
    fields: [properties.id],
    references: [propertySpecs.propertyId],
  }),
  location: one(propertyLocations, {
    fields: [properties.id],
    references: [propertyLocations.propertyId],
  }),
  marketing: one(propertyMarketing, {
    fields: [properties.id],
    references: [propertyMarketing.propertyId],
  }),
  operations: one(propertyOperations, {
    fields: [properties.id],
    references: [propertyOperations.propertyId],
  }),
  pricing: one(propertyPricing, {
    fields: [properties.id],
    references: [propertyPricing.propertyId],
  }),
  media: many(propertyMedia),
  rooms: many(propertyRooms),
  unavailableDates: many(propertyUnavailableDates),
  bookings: many(bookings),
  amenityLinks: many(propertyAmenities),
  reviews: many(propertyReviews),
  faqs: many(propertyFaqs),
  otaChannels: many(propertyOtaChannels),
  googleCalendar: one(propertyGoogleCalendars, {
    fields: [properties.id],
    references: [propertyGoogleCalendars.propertyId],
  }),
}));

export const propertyGoogleCalendarsRelations = relations(propertyGoogleCalendars, ({ one }) => ({
  property: one(properties, {
    fields: [propertyGoogleCalendars.propertyId],
    references: [properties.id],
  }),
}));

export const propertyOtaChannelsRelations = relations(propertyOtaChannels, ({ one }) => ({
  property: one(properties, {
    fields: [propertyOtaChannels.propertyId],
    references: [properties.id],
  }),
}));

export const propertyFaqsRelations = relations(propertyFaqs, ({ one }) => ({
  property: one(properties, {
    fields: [propertyFaqs.propertyId],
    references: [properties.id],
  }),
}));

export const propertyReviewsRelations = relations(propertyReviews, ({ one }) => ({
  property: one(properties, {
    fields: [propertyReviews.propertyId],
    references: [properties.id],
  }),
}));

export const propertyRoomsRelations = relations(propertyRooms, ({ one, many }) => ({
  property: one(properties, {
    fields: [propertyRooms.propertyId],
    references: [properties.id],
  }),
  beds: many(propertyBeds),
}));

export const propertyBedsRelations = relations(propertyBeds, ({ one }) => ({
  room: one(propertyRooms, {
    fields: [propertyBeds.propertyRoomId],
    references: [propertyRooms.id],
  }),
}));

export const propertyAmenitiesRelations = relations(propertyAmenities, ({ one }) => ({
  property: one(properties, {
    fields: [propertyAmenities.propertyId],
    references: [properties.id],
  }),
  amenity: one(amenities, {
    fields: [propertyAmenities.amenityId],
    references: [amenities.id],
  }),
}));

export const cafeCategoriesRelations = relations(cafeCategories, ({ many }) => ({
  products: many(cafeProducts),
}));

export const cafeProductsRelations = relations(cafeProducts, ({ one }) => ({
  category: one(cafeCategories, {
    fields: [cafeProducts.categoryId],
    references: [cafeCategories.id],
  }),
}));

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  property: one(properties, {
    fields: [bookings.propertyId],
    references: [properties.id],
  }),
  unavailableDates: many(propertyUnavailableDates),
}));

// ─── INVOICE RELATIONS ──────────────────────────────────────
export const invoicesRelations = relations(invoices, ({ one, many }) => ({
  property: one(properties, {
    fields: [invoices.propertyId],
    references: [properties.id],
  }),
  items: many(invoiceItems),
  billings: many(invoiceBillings),
  issuedByUser: one(users, {
    fields: [invoices.issuedBy],
    references: [users.id],
  }),
  voidedByUser: one(users, {
    fields: [invoices.voidedBy],
    references: [users.id],
  }),
  closedByUser: one(users, {
    fields: [invoices.closedBy],
    references: [users.id],
  }),
}));

export const invoiceItemsRelations = relations(invoiceItems, ({ one }) => ({
  invoice: one(invoices, {
    fields: [invoiceItems.invoiceId],
    references: [invoices.id],
  }),
}));

export const invoiceBillingsRelations = relations(invoiceBillings, ({ one }) => ({
  invoice: one(invoices, {
    fields: [invoiceBillings.invoiceId],
    references: [invoices.id],
  }),
  createdByUser: one(users, {
    fields: [invoiceBillings.createdBy],
    references: [users.id],
  }),
}));
