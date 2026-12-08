# Vilarian Frontend (Next.js 15)

A modern, high-performance web application for **Vilarian** villa rental and catalog management. Built with Next.js 15 (App Router), TypeScript, Tailwind CSS, and `next-intl`.

Deployed on **Vercel** (`villapuncak.store`) with an architecture powered by **Cloudflare R2 / MinIO Storage** and **Pure On-Demand Incremental Static Regeneration (ISR)**.

---

## ⚠️ CRITICAL ARCHITECTURAL RULES (FOR ALL DEVELOPERS)

> [!IMPORTANT]
> **READ CAREFULLY BEFORE WRITING ANY CODE**

1. **NO DIRECT CLIENT-SIDE FETCH TO BACKEND / STORAGE APIS**:
   * **Never** call raw storage endpoints (e.g., `https://storage.itstur.tech/json/...`) or backend URLs directly from client components (`'use client'`).
   * **Never** expose backend API credentials, keys, or direct host URLs to the browser.
   * All public data is pre-rendered at build time / ISR on the Next.js server from R2 storage.

2. **PREFER SERVER COMPONENT PROPS OVER CLIENT FETCH**:
   * Client components **must receive pre-rendered data via props** from the Server Component (`page.tsx`).
   * Do **NOT** add unnecessary `useEffect(() => { fetch(...) }, [])` in client components for data that is already available at build/ISR time (e.g. villa specs, pricing, admin contacts, booked dates).
   * Paging, date availability checks, and price calculations must be performed **in-memory** using the pre-rendered props.

3. **PURE ON-DEMAND ISR DATA FLOW**:
   * All Server Components and Next.js internal API routes (`/api/villas`, `/api/admins`, `/api/gallery`) fetch data from R2 Storage using `{ cache: 'force-cache', next: { tags: ['r2-json'] } }` with `export const revalidate = false`.
   * When data is updated in the Laravel backend/CMS, Laravel automatically sends a webhook request to `POST /api/admin/revalidate` to purge cached tags and layouts on Vercel instantly.

---

## 🏛️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                      Laravel Backend                        │
│         (MySQL / CMS / Admin Dashboard / Cron Jobs)         │
└──────────────────────────────┬──────────────────────────────┘
                               │ Generates static JSON files
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                 Cloudflare R2 / MinIO Storage               │
│  - /json/index.json           - /json/admins.json           │
│  - /json/villas/{slug}.json   - /json/availability/        │
│  - /json/gallery.json         - /json/amenities.json        │
└──────────────────────────────┬──────────────────────────────┘
                               │ Server-to-Server ISR Fetch
                               ▼
┌─────────────────────────────────────────────────────────────┐
│             Next.js 15 Frontend (Vercel)                    │
│                                                             │
│  ┌───────────────────────────────────────────────────────┐  │
│  │ Server Components (page.tsx)                          │  │
│  │ - Fetches R2 JSON with tags: ['r2-json']              │  │
│  │ - Bakes HTML statically via Pure On-Demand ISR        │  │
│  └───────────────────────────┬───────────────────────────┘  │
│                              │ Passes props                 │
│                              ▼                              │
│  ┌───────────────────────────────────────────────────────┐  │
│  │ Client Components ('use client')                      │  │
│  │ - 100% Instant In-Memory Filter & Render (0ms delay)  │  │
│  │ - Zero unnecessary public API network requests        │  │
│  └───────────────────────────────────────────────────────┘  │
│                                                             │
│  Webhook Endpoint:                                          │
│  POST /api/admin/revalidate -> revalidateTag('r2-json')     │
└─────────────────────────────────────────────────────────────┘
```

---

## 🚀 Tech Stack

* **Framework**: Next.js 15 (App Router, Turbopack)
* **Language**: TypeScript
* **Styling**: Tailwind CSS, Radix UI / Shadcn UI components
* **Icons**: Lucide Icons
* **Internationalization**: `next-intl` (id, en)
* **Search**: Algolia InstantSearch
* **Data Layer**: Cloudflare R2 / MinIO Object Storage (JSON artifacts)
* **Caching Strategy**: On-Demand Incremental Static Regeneration (ISR) with Tag-based Invalidation

---

## 📂 Project Structure

```
nextjs/
├── app/
│   ├── [locale]/                      # Localized routes (e.g. /id, /en)
│   │   ├── page.tsx                   # Homepage (Server Component - ISR)
│   │   ├── villa/[id]/                # Single Villa Detail (Server Component - ISR)
│   │   │   ├── page.tsx               # Fetches villa detail & passes props
│   │   │   ├── VillaDetailClient.tsx  # In-memory UI & Lightbox
│   │   │   └── components/            # Specs, pricing, contact, operations
│   │   ├── villas/                    # Villa Catalog & Filter
│   │   │   ├── page.tsx               # Server Component
│   │   │   └── VillasClient.tsx       # In-memory instant filtering
│   │   ├── booking/                   # Booking Page & WhatsApp Flow
│   │   │   ├── page.tsx               # Pre-renders villas & admin contacts
│   │   │   └── BookingClient.tsx      # In-memory date check & form handler
│   │   └── booking-guide/             # Booking guide & official rules
│   │       ├── page.tsx               # Pre-renders active admins
│   │       └── BookingGuideClient.tsx # Client presentation
│   ├── api/                           # Internal API Routes (Server-side proxy & cache)
│   │   ├── admin/revalidate/          # Webhook for on-demand ISR cache invalidation
│   │   ├── admins/                    # Internal ISR endpoint for admin contacts
│   │   ├── villas/                    # Internal ISR endpoint for villas
│   │   ├── gallery/                   # Internal ISR endpoint for gallery
│   │   ├── availability/              # Internal ISR endpoint for availability
│   │   └── bookings/                  # Rate-limited & honeypot-protected booking handler
│   └── lib/                           # Core utilities
│       ├── r2.ts                      # Cloudflare R2 / MinIO JSON fetcher with ISR cache tags
│       ├── whatsapp-admins.ts         # Admin contact resolver (Server R2 + Client fallback)
│       └── pricing-calculator.ts      # Pure in-memory pricing rules & discount calculator
├── components/                        # Shared UI components
│   ├── ui/                            # Shadcn / Radix UI primitives
│   └── forms/                         # Booking & contact forms
├── messages/                          # Translation files (id.json, en.json)
└── public/                            # Static assets (images, icons)
```

---

## ⚙️ Environment Variables

Create `.env.local` based on `.env.example`:

```env
# Site Configuration
NEXT_PUBLIC_SITE_URL="https://www.villapuncak.store"

# Storage / CDN URL (MinIO / Cloudflare R2)
NEXT_PUBLIC_STORAGE_URL="https://villapuncak.store/storage"

# Algolia Search
NEXT_PUBLIC_ALGOLIA_APP_ID="your-algolia-app-id"
NEXT_PUBLIC_ALGOLIA_SEARCH_API_KEY="your-algolia-search-key"
NEXT_PUBLIC_ALGOLIA_INDEX_NAME="villas"

# Internal Revalidation Secret (for Laravel Webhook)
REVALIDATE_SECRET="your-revalidate-secret-token"
```

---

## 🛠️ Development

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Local Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the application.

### 3. Testing Revalidation Webhook
To purge and revalidate Next.js cache manually:
```bash
curl -X POST http://localhost:3000/api/admin/revalidate \
  -H "Content-Type: application/json" \
  -d '{"type": "all"}'
```

---

## 📋 Guidelines for Creating New Pages / Components

1. **Always start with a Server Component (`page.tsx`)**:
   Fetch the necessary JSON from R2 using helpers in [`app/lib/r2.ts`](./app/lib/r2.ts).
2. **Set Pure ISR**:
   Add `export const revalidate = false;` in your `page.tsx` or route handler.
3. **Pass Data via Props**:
   Pass all dynamic data to your `'use client'` component via props. Do not use client-side `fetch()` for data already fetched on the server.
4. **Register in Revalidation Webhook**:
   If you created a new cached API endpoint or layout, make sure it is included in [`app/api/admin/revalidate/route.ts`](./app/api/admin/revalidate/route.ts).
5. **No Emojis / Style Integrity**:
   Follow project design tokens strictly. Use Lucide icons only (no emoji icons in UI).

---

## 📄 License
Private repository for Vilarian. All rights reserved.
