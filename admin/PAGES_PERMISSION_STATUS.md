# Pages Requiring Permission Protection

## Overview
This document lists all admin pages and their required permissions. Pages should be wrapped with `ProtectedPage` component and include permission checks in their UI.

## Implementation Status

### ✅ Users Management
- **Page**: [UsersPage.tsx](./src/pages/users/UsersPage.tsx)
- **Permission**: `ViewAny:User`
- **Status**: ✅ WRAPPED with ProtectedPage
- **Protection**: Direct URL access blocked, permission-based redirect to /403

### 🟡 Villas / Katalog
- **Page**: [VillasPage.tsx](./src/pages/villas/VillasPage.tsx)
- **Permission**: `ViewAny:Villa`
- **Status**: ⚠️ Not wrapped
- **TODO**: Add ProtectedPage wrapper

### 🟡 Gallery
- **Page**: [GalleryPage.tsx](./src/pages/gallery/GalleryPage.tsx)
- **Permission**: `ViewAny:Gallery`
- **Status**: ⚠️ Not wrapped
- **TODO**: Add ProtectedPage wrapper

### 🟡 Bookings
- **Page**: [BookingManagementPage.tsx](./src/pages/bookings/BookingManagementPage.tsx)
- **Permission**: `ViewAny:Booking`
- **Status**: ⚠️ Not wrapped
- **TODO**: Add ProtectedPage wrapper

### 🟡 Invoices
- **Page**: [InvoicesPage.tsx](./src/pages/invoices/InvoicesPage.tsx)
- **Permission**: `ViewAny:Invoice`
- **Status**: ⚠️ Not wrapped
- **TODO**: Add ProtectedPage wrapper

### 🟡 Roles
- **Page**: [RolesPage.tsx](./src/pages/users/RolesPage.tsx)
- **Permission**: `ViewAny:Role`
- **Status**: ⚠️ Not wrapped
- **TODO**: Add ProtectedPage wrapper

### 🟡 Pricing
- **Page**: [PricingPage.tsx](./src/pages/villas/PricingPage.tsx)
- **Permission**: `ViewAny:Villa` (implied)
- **Status**: ⚠️ Not wrapped
- **TODO**: Add ProtectedPage wrapper

### 🟡 Villa Base Prices
- **Page**: [VillaBasePricesPage.tsx](./src/pages/villas/VillaBasePricesPage.tsx)
- **Permission**: `ViewAny:Villa` (implied)
- **Status**: ⚠️ Not wrapped
- **TODO**: Add ProtectedPage wrapper

### 🟡 Fixed Price Quotes
- **Page**: [FixedPriceQuotesPage.tsx](./src/pages/operations/FixedPriceQuotesPage.tsx)
- **Permission**: TBD (likely `ViewAny:Report` or custom)
- **Status**: ⚠️ Not wrapped
- **TODO**: Add ProtectedPage wrapper

### 🟡 Invoice Archives
- **Page**: [InvoiceArchivesPage.tsx](./src/pages/invoices/InvoiceArchivesPage.tsx)
- **Permission**: TBD
- **Status**: ⚠️ Not wrapped
- **TODO**: Add ProtectedPage wrapper

### 🟡 Booking Reviews
- **Page**: [BookingReviewsPage.tsx](./src/pages/operations/BookingReviewsPage.tsx)
- **Permission**: TBD
- **Status**: ⚠️ Not wrapped
- **TODO**: Add ProtectedPage wrapper

### 🟡 Booking Traces
- **Page**: [BookingTracesPage.tsx](./src/pages/operations/BookingTracesPage.tsx)
- **Permission**: TBD
- **Status**: ⚠️ Not wrapped
- **TODO**: Add ProtectedPage wrapper

### 🟡 Chat
- **Page**: [ChatPage.tsx](./src/pages/operations/ChatPage.tsx)
- **Permission**: TBD
- **Status**: ⚠️ Not wrapped
- **TODO**: Add ProtectedPage wrapper

### 🟡 System Content
- **Page**: [SystemContentPage.tsx](./src/pages/settings/SystemContentPage.tsx)
- **Permission**: TBD (likely settings-related)
- **Status**: ⚠️ Not wrapped
- **TODO**: Add ProtectedPage wrapper

## How to Add Protection

### Step 1: Identify Required Permission
Check backend route or sidebar-menu.json for `requiredPermission`:
```json
{
  "title": "Users",
  "url": "/admin/users",
  "icon": "Users",
  "requiredPermission": "ViewAny:User"
}
```

### Step 2: Wrap Page Component
```tsx
import { ProtectedPage } from '@/components/ProtectedPage';

// OLD: export default function UsersPage() { ... }

// NEW: Rename function and wrap with ProtectedPage
function UsersPageContent() { ... }

export default function UsersPage() {
  return (
    <ProtectedPage requiredPermissions={['ViewAny:User']}>
      <UsersPageContent />
    </ProtectedPage>
  );
}
```

### Step 3: Add UI-Level Permission Checks (Optional)
For pages with different permission levels:
```tsx
import { usePermission } from '@/hooks/usePermission';

function UsersPageContent() {
  const canCreate = usePermission(['Create:User']);
  const canDelete = usePermission(['Delete:User']);

  return (
    <div>
      {canCreate && <CreateUserButton />}
      {canDelete && <DeleteButtons />}
    </div>
  );
}
```

## Testing Checklist

For each page being protected:

- [ ] Normal user with permission can access page
- [ ] User without permission accessing via URL redirects to /403
- [ ] User without permission doesn't see menu item in sidebar
- [ ] Sidebar menu item appears when permission is granted
- [ ] Direct database permission removal hides page immediately on refresh
- [ ] Permission restoration shows page again on refresh

## Permission Reference

### Common Permission Patterns
- `ViewAny:Resource` - List/view all resources
- `View:Resource` - View specific resource
- `Create:Resource` - Create new resource
- `Update:Resource` - Edit resource
- `Delete:Resource` - Delete resource

### Available Resources
- User
- Villa
- Gallery
- Booking
- Invoice
- Role
- Report (custom)
- And any new resources added via artisan commands

## Notes

1. **Sidebar Filtering**: Already dynamic - menu items hide/show based on actual permissions
2. **Page-Level Protection**: Use ProtectedPage wrapper for direct URL access prevention
3. **Feature-Level Protection**: Use usePermission hook in component for UI elements
4. **Backend Enforcement**: API routes validate permissions server-side

The combination of these three levels provides comprehensive permission enforcement:
- Sidebar: Hide from view
- Page: Prevent direct access
- Feature: Show/hide controls
- Backend: Reject operations

All three are needed for a secure permission system.
