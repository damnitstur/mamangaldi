/**
 * Feature-to-Permissions Mapping
 * 
 * Defines what permissions are required for each admin feature.
 * This makes it easier for non-technical super admins to understand
 * what permissions to assign for each feature/page.
 */

export interface FeaturePermissionGroup {
    id: string;
    label: string;
    description: string;
    permissions: string[];
    icon: string;
}

export const featurePermissionGroups: FeaturePermissionGroup[] = [
    {
        id: 'dashboard',
        label: 'Dashboard',
        description: 'View analytics and overview',
        permissions: ['ViewAny:Booking', 'ViewAny:Invoice', 'ViewAny:Villa', 'ViewAny:User'],
        icon: 'LayoutDashboard',
    },
    {
        id: 'bookings',
        label: 'Bookings Management',
        description: 'View, create, and manage bookings',
        permissions: ['ViewAny:Booking', 'View:Booking', 'Create:Booking', 'Update:Booking', 'Delete:Booking'],
        icon: 'Calendar',
    },
    {
        id: 'invoices',
        label: 'Invoices',
        description: 'View, create, and manage invoices',
        permissions: ['ViewAny:Invoice', 'View:Invoice', 'Create:Invoice', 'Update:Invoice', 'Delete:Invoice'],
        icon: 'FileText',
    },
    {
        id: 'invoice-archives',
        label: 'Invoice Archives',
        description: 'View and manage archived invoices',
        permissions: ['ViewAny:InvoiceArchive', 'Update:InvoiceArchive', 'Delete:InvoiceArchive'],
        icon: 'Archive',
    },
    {
        id: 'villas',
        label: 'Villas Management',
        description: 'View, create, and manage villas',
        permissions: ['ViewAny:Villa', 'View:Villa', 'Create:Villa', 'Update:Villa', 'Delete:Villa'],
        icon: 'Building2',
    },
    {
        id: 'gallery',
        label: 'Gallery Management',
        description: 'View and manage villa galleries',
        permissions: ['ViewAny:Gallery', 'View:Gallery', 'Create:Gallery', 'Update:Gallery', 'Delete:Gallery'],
        icon: 'Images',
    },
    {
        id: 'users',
        label: 'Users Management',
        description: 'View, create, and manage users',
        permissions: ['ViewAny:User', 'View:User', 'Create:User', 'Update:User', 'Delete:User'],
        icon: 'Users',
    },
    {
        id: 'roles',
        label: 'Roles & Permissions',
        description: 'View, create, and manage roles and permissions',
        permissions: ['ViewAny:Role', 'View:Role', 'Create:Role', 'Update:Role', 'Delete:Role', 'ViewAny:Permission', 'View:Permission', 'Create:Permission', 'Update:Permission', 'Delete:Permission'],
        icon: 'Shield',
    },
    {
        id: 'booking-reviews',
        label: 'Booking Reviews',
        description: 'Manage booking reviews',
        permissions: ['ViewAny:BookingReview', 'View:BookingReview', 'Create:BookingReview', 'Update:BookingReview', 'Delete:BookingReview'],
        icon: 'MessageSquare',
    },
    {
        id: 'booking-traces',
        label: 'Booking Traces',
        description: 'View booking activity logs',
        permissions: ['ViewAny:BookingTrace', 'View:BookingTrace', 'Create:BookingTrace', 'Update:BookingTrace', 'Delete:BookingTrace'],
        icon: 'Activity',
    },

];

/**
 * Get feature group by ID
 */
export function getFeatureGroupById(id: string): FeaturePermissionGroup | undefined {
    return featurePermissionGroups.find(group => group.id === id);
}

/**
 * Get all permissions for selected features
 */
export function getPermissionsForFeatures(featureIds: string[]): string[] {
    const permissions = new Set<string>();

    featureIds.forEach(featureId => {
        const feature = getFeatureGroupById(featureId);
        if (feature) {
            feature.permissions.forEach(perm => permissions.add(perm));
        }
    });

    return Array.from(permissions);
}

/**
 * Get features that have all their permissions in the given permission set
 */
export function getFeaturesFromPermissions(permissions: string[]): string[] {
    const permissionSet = new Set(permissions);

    return featurePermissionGroups
        .filter(feature =>
            feature.permissions.every(perm => permissionSet.has(perm))
        )
        .map(feature => feature.id);
}
