// Define role-based permissions
export type UserRole = 'admin' | 'editor';

type Permission = {
    [key: string]: UserRole[];
};

export const routePermissions: Permission = {
    '/admin': ['admin', 'editor'],
    '/admin/villas': ['admin', 'editor'],
    '/admin/gallery': ['admin', 'editor'],
    '/admin/bookings': ['admin', 'editor'],
    '/admin/wishlist': ['admin'],
    '/admin/contact': ['admin'],
    '/admin/algolia': ['admin'],
    '/admin/users': ['admin'],
    '/admin/roles': ['admin'],
    '/admin/permissions': ['admin'],
    '/admin/content': ['admin', 'editor'],
    '/admin/content/hero': ['admin', 'editor'],
    '/admin/content/villa': ['admin', 'editor'],
    '/admin/content/availability': ['admin', 'editor'],
    '/admin/content/discount': ['admin', 'editor'],
    '/admin/content/features': ['admin', 'editor'],
    '/admin/content/faq': ['admin', 'editor'],
    '/admin/content/about': ['admin', 'editor'],
    '/admin/content/contact': ['admin', 'editor'],
    '/admin/settings': ['admin'],
    '/admin/theme': ['admin'],
    '/admin/seo': ['admin'],
    '/admin/profile': ['admin', 'editor'],
};

/**
 * Check if a user role has permission for a route
 */
export function hasRoutePermission(pathname: string, userRole?: string): boolean {
    const role = (userRole || 'admin') as UserRole;

    // Check exact match
    if (routePermissions[pathname]) {
        return routePermissions[pathname].includes(role);
    }

    // Check with dynamic segments - match prefix
    for (const [route, allowedRoles] of Object.entries(routePermissions)) {
        // Remove [id] or dynamic segments for prefix matching
        const routePrefix = route.replace(/\/\[[^\]]+\]/g, '');
        if (pathname.startsWith(routePrefix) && allowedRoles.includes(role)) {
            return true;
        }
    }

    // Default deny
    return false;
}

/**
 * Get all allowed routes for a role
 */
export function getAllowedRoutes(userRole?: string): string[] {
    const role = (userRole || 'admin') as UserRole;
    return Object.entries(routePermissions)
        .filter(([_, allowedRoles]) => allowedRoles.includes(role))
        .map(([route]) => route);
}
