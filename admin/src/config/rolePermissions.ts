/**
 * Role to Permission Mapping
 * Maps roles to their permissions for frontend checks
 * This mirrors the backend permission configuration
 */

export const rolePermissionMapping: Record<string, string[]> = {
  developer: [
    // User Management
    'ViewAny:User', 'View:User', 'Create:User', 'Update:User', 'Delete:User',
    // Role Management
    'ViewAny:Role', 'View:Role', 'Create:Role', 'Update:Role', 'Delete:Role',
    // Permission Management
    'ViewAny:Permission', 'View:Permission',
    // Booking
    'ViewAny:Booking', 'View:Booking', 'Create:Booking', 'Update:Booking', 'Delete:Booking',
    // Booking Reviews & Traces
    'ViewAny:BookingReview', 'View:BookingReview', 'Create:BookingReview', 'Update:BookingReview', 'Delete:BookingReview',
    'ViewAny:BookingTrace', 'View:BookingTrace', 'Create:BookingTrace', 'Update:BookingTrace', 'Delete:BookingTrace',
    // Invoice
    'ViewAny:Invoice', 'View:Invoice', 'Create:Invoice', 'Update:Invoice', 'Delete:Invoice',
    // Invoice Archive
    'ViewAny:InvoiceArchive', 'Update:InvoiceArchive', 'Delete:InvoiceArchive',
    // Villa
    'ViewAny:Villa', 'View:Villa', 'Create:Villa', 'Update:Villa', 'Delete:Villa',
    // Gallery
    'ViewAny:Gallery', 'View:Gallery', 'Create:Gallery', 'Update:Gallery', 'Delete:Gallery',
    // Blog
    'ViewAny:BlogPost', 'View:BlogPost', 'Create:BlogPost', 'Update:BlogPost', 'Delete:BlogPost',
    // System Content
    'ViewAny:SystemContent', 'View:SystemContent', 'Create:SystemContent', 'Update:SystemContent', 'Delete:SystemContent',
  ],
  super_admin: [
    // User Management (all)
    'ViewAny:User', 'View:User', 'Create:User', 'Update:User', 'Delete:User',
    // Role Management (all except permission management)
    'ViewAny:Role', 'View:Role', 'Create:Role', 'Update:Role', 'Delete:Role',
    // Booking
    'ViewAny:Booking', 'View:Booking', 'Create:Booking', 'Update:Booking', 'Delete:Booking',
    // Booking Reviews & Traces
    'ViewAny:BookingReview', 'View:BookingReview', 'Create:BookingReview', 'Update:BookingReview', 'Delete:BookingReview',
    'ViewAny:BookingTrace', 'View:BookingTrace', 'Create:BookingTrace', 'Update:BookingTrace', 'Delete:BookingTrace',
    // Invoice
    'ViewAny:Invoice', 'View:Invoice', 'Create:Invoice', 'Update:Invoice', 'Delete:Invoice',
    // Invoice Archive
    'ViewAny:InvoiceArchive', 'Update:InvoiceArchive', 'Delete:InvoiceArchive',
    // Villa
    'ViewAny:Villa', 'View:Villa', 'Create:Villa', 'Update:Villa', 'Delete:Villa',
    // Gallery
    'ViewAny:Gallery', 'View:Gallery', 'Create:Gallery', 'Update:Gallery', 'Delete:Gallery',
    // Blog
    'ViewAny:BlogPost', 'View:BlogPost', 'Create:BlogPost', 'Update:BlogPost', 'Delete:BlogPost',
    // System Content
    'ViewAny:SystemContent', 'View:SystemContent', 'Create:SystemContent', 'Update:SystemContent', 'Delete:SystemContent',
  ],
  admin_management: [
    // User Management
    'ViewAny:User', 'View:User', 'Create:User', 'Update:User', 'Delete:User',
    // Booking
    'ViewAny:Booking', 'View:Booking',
    // Booking Reviews & Traces
    'ViewAny:BookingReview', 'View:BookingReview', 'Create:BookingReview', 'Update:BookingReview', 'Delete:BookingReview',
    'ViewAny:BookingTrace', 'View:BookingTrace',
    // Invoice
    'ViewAny:Invoice', 'View:Invoice',
    // Invoice Archive
    'ViewAny:InvoiceArchive', 'Update:InvoiceArchive', 'Delete:InvoiceArchive',
  ],
  admin_1: [
    // Booking
    'ViewAny:Booking', 'View:Booking', 'Create:Booking', 'Update:Booking',
    // Booking Reviews & Traces
    'ViewAny:BookingReview', 'View:BookingReview', 'Create:BookingReview', 'Update:BookingReview',
    'ViewAny:BookingTrace', 'View:BookingTrace',
    // Invoice
    'ViewAny:Invoice', 'View:Invoice', 'Create:Invoice', 'Update:Invoice',
    // Invoice Archive
    'ViewAny:InvoiceArchive', 'Update:InvoiceArchive',
  ],
  admin_2: [
    // Booking
    'ViewAny:Booking', 'View:Booking', 'Create:Booking', 'Update:Booking',
    // Booking Reviews & Traces
    'ViewAny:BookingReview', 'View:BookingReview', 'Create:BookingReview', 'Update:BookingReview',
    'ViewAny:BookingTrace', 'View:BookingTrace',
    // Invoice
    'ViewAny:Invoice', 'View:Invoice', 'Create:Invoice', 'Update:Invoice',
    // Invoice Archive
    'ViewAny:InvoiceArchive', 'Update:InvoiceArchive',
  ],
  editor: [
    // Villa
    'ViewAny:Villa', 'View:Villa', 'Create:Villa', 'Update:Villa', 'Delete:Villa',
    // Gallery
    'ViewAny:Gallery', 'View:Gallery', 'Create:Gallery', 'Update:Gallery', 'Delete:Gallery',
    // Blog
    'ViewAny:BlogPost', 'View:BlogPost', 'Create:BlogPost', 'Update:BlogPost', 'Delete:BlogPost',
  ],
  panel_user: [
    // Read-only access
    'ViewAny:Booking', 'View:Booking',
    'ViewAny:BookingReview', 'View:BookingReview',
    'ViewAny:BookingTrace', 'View:BookingTrace',
    'ViewAny:Invoice', 'View:Invoice',
    'ViewAny:Villa', 'View:Villa',
  ],
};

/**
 * Get permissions for a user based on their roles
 * Returns unique permissions by combining all roles
 */
export function getUserPermissions(roles: string[] | undefined): string[] {
  if (!roles || roles.length === 0) {
    return [];
  }

  const permissions = new Set<string>();

  roles.forEach((role) => {
    const rolePermissions = rolePermissionMapping[role] || [];
    rolePermissions.forEach((perm) => permissions.add(perm));
  });

  return Array.from(permissions);
}
