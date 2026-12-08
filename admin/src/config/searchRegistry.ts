export interface SearchablePage {
  label: string;
  route: string;
  keywords: string[];
  requiredPermission?: string;
}

export const searchablePages: SearchablePage[] = [
  { label: "Dashboard", route: "/admin", keywords: ["home", "stats", "ringkasan", "dashboard"] },
  { label: "Katalog Properti", route: "/katalog", keywords: ["villa", "properti", "property", "list", "katalog"], requiredPermission: "ViewAny:Villa" },
  { label: "Gallery Properti", route: "/gallery", keywords: ["foto", "gambar", "ruangan", "galeri", "gallery"], requiredPermission: "ViewAny:Gallery" },
  { label: "Pricing Kalender", route: "/pricing", keywords: ["harga", "biaya", "tarif", "pricing"], requiredPermission: "ViewAny:Villa" },
  { label: "Calendar Events", route: "/calendar", keywords: ["kalender", "ketersediaan", "dates", "calendar", "event", "reservasi", "block"], requiredPermission: "ViewAny:Villa" },
  { label: "Calendar Export", route: "/calendar/export", keywords: ["kalender", "export", "download", "template", "cetak", "gambar", "card"], requiredPermission: "ViewAny:Villa" },
  { label: "Sync Data Publik", route: "/admin/json-sync", keywords: ["nextjs", "sync", "r2", "cloudflare", "sinkronisasi"], requiredPermission: "ViewAny:Villa" },
  { label: "Taxonomies", route: "/admin/settings/taxonomies", keywords: ["kategori", "tag", "amenity", "segmentasi", "taxonomies", "klasifikasi"], requiredPermission: "ViewAny:Villa" },
  { label: "Channel Properties", route: "/ota/properties", keywords: ["channel", "ota", "traveloka", "airbnb", "booking.com", "properti"], requiredPermission: "ViewAny:Villa" },
  { label: "Channel Availability", route: "/ota/availability", keywords: ["availability", "sync", "ota", "kalender"], requiredPermission: "ViewAny:Villa" },
  { label: "OTA Bookings", route: "/ota/bookings", keywords: ["booking", "ota", "reservasi", "pesanan"], requiredPermission: "ViewAny:Booking" },
  { label: "Link Bookings", route: "/admin/booking-links", keywords: ["booking link", "tautan", "link bookings"], requiredPermission: "ViewAny:Booking" },
  { label: "Base Prices", route: "/admin/villa-base-prices", keywords: ["harga dasar", "base price"], requiredPermission: "ViewAny:Villa" },
  { label: "Fixed Price Quotes", route: "/admin/fixed-price-quotes", keywords: ["quote", "penawaran", "fixed price"], requiredPermission: "ViewAny:Villa" },
  { label: "Reservation Offers", route: "/admin/reservation-offers", keywords: ["offer", "penawaran", "assisted", "offers"], requiredPermission: "ViewAny:Booking" },
  { label: "Support Chat", route: "/admin/chat", keywords: ["chat", "pesan", "bantuan", "wa", "whatsapp", "faq"] },
  { label: "All Reservations", route: "/admin/reservations", keywords: ["reservasi", "booking list", "booking", "semua reservasi"], requiredPermission: "ViewAny:Booking" },
  { label: "Reservation Requests", route: "/admin/reservation-requests", keywords: ["request", "pending", "permintaan"], requiredPermission: "ViewAny:Booking" },
  { label: "Booking Reviews", route: "/admin/booking-reviews", keywords: ["ulasan", "review", "testimoni", "ulasan tamu"], requiredPermission: "ViewAny:BookingReview" },
  { label: "Booking Traces", route: "/admin/booking-traces", keywords: ["trace", "log", "riwayat", "audit"], requiredPermission: "ViewAny:BookingTrace" },
  { label: "Invoices", route: "/admin/invoices", keywords: ["invoice", "tagihan", "pembayaran", "invoices"], requiredPermission: "ViewAny:Invoice" },
  { label: "Invoice Archives", route: "/admin/invoice-archives", keywords: ["arsip", "google drive", "dokumen"], requiredPermission: "ViewAny:InvoiceArchive" },
  { label: "Users List", route: "/admin/users", keywords: ["user", "admin", "petugas", "pengguna"], requiredPermission: "ViewAny:User" },
  { label: "Customers List", route: "/admin/customers", keywords: ["customer", "tamu", "guest", "pelanggan"], requiredPermission: "ViewAny:User" },
  { label: "Roles Management", route: "/admin/roles", keywords: ["role", "hak akses", "permission", "peran"], requiredPermission: "ViewAny:Role" },
];
