# Permission System Testing Guide

## Quick Test: Verify Sidebar Fix Works

### Prerequisites
- Login dengan akun `admin_1` (yang punya limited permissions)
- Database dengan permissions sudah ter-seed
- Sidebar harus load dengan permissions dari backend

### Test Case 1: Sidebar Shows Only Permitted Items

**Setup**:
1. Login sebagai `admin_1`
2. Open browser DevTools Console
3. Run this check for sidebar-menu.json config:

```javascript
// Check what permissions sidebar expects
fetch('/api/v1/admin/roles/permissions')
  .then(r => r.json())
  .then(data => console.log('Available permissions:', data))
```

**Expected Result**:
- Sidebar hanya menampilkan menu items yang ada di `requiredPermission` field
- User `admin_1` punya ~12 permissions, jadi hanya ~12 menu items seharusnya visible
- Items seperti "Users", "Roles", "System Content" mungkin tidak terlihat (tergantung permissions)

### Test Case 2: Removing Permissions Hides Menu Items

**Steps**:
1. Navigate ke `/admin/roles` 
2. Edit `admin_1` role
3. Uncheck semua permissions 
4. Save
5. Refresh halaman `/admin`

**Expected Behavior**:
- ✅ **AFTER FIX**: Menu items hilang dari sidebar (karena dynamic check)
- ❌ **BEFORE FIX**: Menu items masih visible (karena hardcoded switch hanya check 6 items)

**Terminal Check**:
```javascript
// In browser console, after permissions removed
const userPermsElement = document.querySelector('[data-user-permissions]');
console.log('User permissions:', JSON.parse(userPermsElement.dataset.userPermissions));
```

### Test Case 3: Adding Back Permissions Shows Items

**Steps**:
1. Navigate ke `/admin/roles`
2. Edit `admin_1` role
3. Check `ViewAny:User` permission
4. Save
5. Refresh halaman `/admin`

**Expected Behavior**:
- ✅ Users menu item appears in sidebar
- Uses menu item is clickable
- Clicking navigates to `/admin/users`

### Test Case 4: Direct URL Access Without Permission

**Steps**:
1. Ensure `admin_1` role has NO `ViewAny:User` permission
2. In URL bar, navigate directly to: `http://localhost:5173/admin/users` (or your port)
3. Press Enter

**Expected Behavior**:
- ✅ **AFTER FIX**: Page redirects to `/403` (Forbidden page)
- Shows message: "Anda tidak memiliki akses ke halaman ini"
- Links to go back or return to dashboard
- ❌ **BEFORE FIX**: Page still loads (no page-level protection)

### Test Case 5: Page Override Direct URL Block

**Steps**:
1. Ensure `admin_1` role HAS `ViewAny:User` permission
2. Navigate to `/admin/users` directly
3. Page should load normally

**Expected Behavior**:
- ✅ Users page loads and displays user list
- No 403 error
- All functionality works

## APIendpoint Tests (Backend)

### Check User Permissions
```bash
# Get current user with permissions
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:8000/api/v1/admin/me
```

Expected response includes `permissions` array.

### Check Role Permissions
```bash
# Get all available permissions
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:8000/api/v1/admin/roles/permissions
```

### Test Permission Enforcement
```bash
# Try accessing users endpoint without ViewAny:User permission
curl -H "Authorization: Bearer RESTRICTED_TOKEN" \
  http://localhost:8000/api/v1/admin/users
```

Expected: `403 Unauthorized` or `401 Forbidden` error.

## Frontend Component Tests

### Test ProtectedPage Component
```tsx
// Test file: src/components/ProtectedPage.test.tsx
import { render, screen } from '@testing-library/react';
import { ProtectedPage } from '@/components/ProtectedPage';
import { AuthContext } from '@/context/AuthContext';

test('ProtectedPage allows access with permission', () => {
  const mockAuth = {
    user: { id: 1, name: 'Test', email: 'test@test.com' },
    userPermissions: ['ViewAny:User'],
    isLoading: false,
  };

  render(
    <AuthContext.Provider value={mockAuth}>
      <ProtectedPage requiredPermissions={['ViewAny:User']}>
        <div>Protected Content</div>
      </ProtectedPage>
    </AuthContext.Provider>
  );

  expect(screen.getByText('Protected Content')).toBeInTheDocument();
});

test('ProtectedPage redirects without permission', () => {
  const mockAuth = {
    user: { id: 1, name: 'Test', email: 'test@test.com' },
    userPermissions: [],
    isLoading: false,
  };

  render(
    <AuthContext.Provider value={mockAuth}>
      <ProtectedPage requiredPermissions={['ViewAny:User']}>
        <div>Protected Content</div>
      </ProtectedPage>
    </AuthContext.Provider>
  );

  // Should redirect or show fallback
  expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
});
```

## Manual Acceptance Test

**Scenario**: Verify complete permission flow

1. **Setup**:
   - Login as `admin_1`
   - Verify sidebar shows appropriate menu items
   
2. **Remove Permissions**:
   - Go to `/admin/roles`
   - Edit `admin_1` role
   - Remove 50% of permissions
   - Save changes
   
3. **Verify Sidebar Changes**:
   - Menu should update (no page refresh needed)
   - Some items disappear
   - Users can still see resources they have permission for
   
4. **Test Direct URL Block**:
   - For hidden menu items, try accessing via URL
   - Should show 403 Forbidden page
   - Cannot bypass permission via URL
   
5. **Re-add Permissions**:
   - Edit role again
   - Add back some permissions
   - Save
   - Sidebar should show more items
   - Direct URLs should work for those resources

## Debugging Commands

### Check AuthContext State
```javascript
// In browser console
// Find auth context value in React Dev Tools
// Or add this to page:
window.__AUTH_DEBUG__ = {
  user: // from AuthContext
  userPermissions: // from AuthContext
  userRoles: // from AuthContext
}
```

### Check Sidebar Calculations
```tsx
// Add temporary debug logging in app-sidebar.tsx
console.log('Sidebar filtering:');
navData.navMain.forEach(item => {
  const has = userPermissions.includes(item.requiredPermission);
  console.log(`${item.title}: ${item.requiredPermission} -> ${has}`);
});
```

### Check S idebar Menu Config
```javascript
// Verify menu config has requiredPermission fields
fetch('/config/sidebar-menu.json')
  .then(r => r.json())
  .then(data => {
    console.log('Sidebar menu items:');
    data.navMain.forEach(item => {
      console.log(`${item.title}: ${item.requiredPermission}`);
      if (item.items) {
        item.items.forEach(sub => {
          console.log(`  └─ ${sub.title}: ${sub.requiredPermission}`);
        });
      }
    });
  });
```

## Expected Behavior Summary

### ✅ After Fix Applied

| Action | Result |
|--------|--------|
| Remove permission from role | Menu item disappears from sidebar on refresh |
| Add permission to role | Menu item appears in sidebar on refresh |
| Access restricted page via URL | Redirect to `/403` Forbidden |
| Access permitted page via URL | Page loads normally |
| New permission added dynamically | Works immediately without code changes |
| Multiple permissions required | All checked dynamically |

### ❌ Before Fix (Hardcoded Switch)

| Action | Result |
|--------|--------|
| Remove permission | Menu item still visible (not in switch) |
| Add permission | Menu item still hidden (not in switch case) |
| New permission | Requires code change to add to switch |
| Only 6 permissions checked | Others always hide |

## Troubleshooting

### Menu Items Not Hiding After Permission Removal
- [ ] Check that browser cache is cleared
- [ ] Verify permission removal was saved to database
- [ ] Check that userPermissions array is updated in AuthContext
- [ ] Verify sidebar-menu.json has correct requiredPermission fields

### 403 Page Not Working
- [ ] Verify `/403` route exists in App.tsx
- [ ] Check ForbiddenPage.tsx is imported correctly
- [ ] Ensure ProtectedPage component is wrapping the page
- [ ] Check browser console for errors

### Dynamic Permission Check Not Working
- [ ] Verify `userPermissions` is populated from backend
- [ ] Check that sidebar gets `userPermissions` from AuthContext
- [ ] Verify sidebar-menu.json has `requiredPermission` field populated
- [ ] Look for console errors related to permissions

## Success Criteria

✅ **Permission System Working Correctly When**:
1. Removing all permissions hides all admin menu items
2. Certain sidebar items immediately disappear on permission removal
3. Direct URL access to restricted pages redirects to 403
4. New permissions automatically work in sidebar (no code changes needed)
5. Users can't bypass permissions via URL manipulation
