# Katalog Villa — Admin Panel

## Overview
React-based admin SPA for managing villa properties, bookings, invoices, channels, and OTA integrations.

- **URL:** https://admin.villapuncak.store
- **Framework:** React + Vite + TypeScript
- **UI Library:** shadcn/ui (Radix UI + Tailwind CSS)
- **Auth:** Laravel Sanctum (token stored in localStorage)
- **Build:** Bun (bundled to `dist/`, served via Nginx)

---

## Architecture

```
react-app/
├── src/
│   ├── api/              # API clients (one per domain)
│   ├── components/
│   │   ├── ui/           # shadcn components (Button, Table, Card, Badge, etc.)
│   │   ├── layouts/      # AdminLayout, AdminPageHeader
│   │   └── ...           # Domain-specific components
│   ├── config/
│   │   └── sidebar-menu.json   ← SINGLE SOURCE OF TRUTH for nav items
│   ├── context/          # AuthContext
│   ├── hooks/            # usePermission, useTitles, etc.
│   ├── pages/            # One folder per domain
│   │   ├── auth/
│   │   ├── bookings/
│   │   ├── dashboard/
│   │   ├── invoices/
│   │   ├── operations/
│   │   ├── ota/          ← NEW: Channel Manager / PMS pages
│   │   ├── users/
│   │   └── villas/
│   ├── types/
│   └── utils/
│       └── formatters.ts  # formatRupiah() — always use this for currency
└── dist/                  # Production build output (served by Nginx)
```

---

## How to Add a New Page

1. Create the page in `src/pages/<domain>/YourPage.tsx`
2. Wrap with `<ProtectedPage>` + `<AdminLayout title="...">`
3. Add lazy import + `<Route>` in `src/App.tsx`
4. Add entry to `src/config/sidebar-menu.json`

### Page Template
```tsx
import { ProtectedPage } from '@/components/ProtectedPage'
import { AdminLayout } from '@/components/layouts/AdminLayout'

export default function YourPage() {
  return (
    <ProtectedPage requiredPermissions={['ViewAny:SomeModel']}>
      <AdminLayout title="Page Title" contentClassName="flex flex-col gap-4 p-0 md:p-0">
        {/* content */}
      </AdminLayout>
    </ProtectedPage>
  )
}
```

---

## How to Add a Sidebar Menu Item

Edit `src/config/sidebar-menu.json`. No component code change needed.

```jsonc
// Single link:
{ "title": "My Page", "url": "/my-page", "icon": "Home" }

// Group with submenu:
{
  "title": "My Group",
  "icon": "Settings",
  "isGroup": true,
  "items": [
    { "title": "Sub Item", "url": "/my-page/sub", "requiredPermission": "ViewAny:Model" }
  ]
}
```

---

## Conventions

| Thing | Convention |
|---|---|
| Currency formatting | `formatRupiah(value)` from `@/utils/formatters` |
| Icons | `lucide-react` — no emoji in UI |
| Colors | Semantic tokens only: `text-muted-foreground`, `bg-card`, `border-border` |
| UI primitives | Always from `@/components/ui/` (shadcn) |
| API clients | Class-based, self-contained Axios instance, one file per domain in `src/api/` |
| Loading state | `<Loader2 className="h-6 w-6 animate-spin" />` |
| Error display | `<Alert variant="destructive">` |

---

## Building

```bash
# From host — triggers bun build in container
cd /opt/docker/katalogvilla
docker compose run --rm react-app sh -c 'bun run build'
```

---

## Routes

| Path | Page | Status |
|---|---|---|
| `/admin` | Dashboard | ✅ |
| `/admin/bookings` | Booking Management | ✅ |
| `/admin/invoices` | Invoices | ✅ |
| `/admin/villas` | Villas (Katalog) | ✅ |
| `/katalog/create` | Add Villa | ✅ |
| `/katalog/:id/edit` | Edit Villa | ✅ |
| `/pricing` | Legacy Pricing (edit per villa) | ⚠️ Uses old fields |
| `/calendar` | Booking Calendar | ✅ |
| `/admin/villa-base-prices` | Base Prices | ✅ |
| `/admin/booking-links` | Link Bookings | ✅ |
| `/admin/invoices/:id/edit` | Edit Invoice | ✅ |
| `/admin/invoice-archives` | Invoice Archives | ✅ |
| `/admin/users` | Users | ✅ |
| `/admin/customers` | Customers | ✅ |
| `/admin/roles` | Roles | ✅ |
| `/admin/settings` | Settings | ✅ |
| `/admin/booking-traces` | Booking Traces | ✅ |
| `/admin/booking-reviews` | Reviews | ✅ |
| `/admin/chat` | Support Chat | ✅ |
| `/admin/fixed-price-quotes` | Fixed Quotes | ✅ |
| `/ota/properties` | OTA Properties List | ✅ NEW |
| `/ota/properties/:id/pricing` | Rate Calendar | ✅ NEW |
| `/ota/properties/:id/channels` | Channel Manager | ✅ NEW |

---

Last updated: 2026-05-02
