import { useAuth } from '@/context/AuthContext';

/**
 * Hook to check if user has specific permission(s)
 * Usage:
 * - const canViewUsers = usePermission(['ViewAny:User']);
 * - const canEdit = usePermission(['Update:Villa', 'Update:Invoice']);
 */
export function usePermission(requiredPermissions: string[]): boolean {
  const { userPermissions } = useAuth();

  if (!userPermissions || userPermissions.length === 0) {
    return false;
  }

  // Superuser / wildcard support
  if (userPermissions.includes('*')) {
    return true;
  }

  // Check if user has ANY of the required permissions
  const hasPermission = requiredPermissions.some((perm) =>
    userPermissions.includes(perm)
  );
  
  return hasPermission;
}

/**
 * Hook to check if user has specific role(s)
 * Usage:
 * - const isAdmin = useRole(['admin_1', 'super_admin']);
 * - const isDeveloper = useRole(['developer']);
 */
export function useRole(requiredRoles: string[]): boolean {
  const { user } = useAuth();

  if (!user || !user.roles || user.roles.length === 0) {
    return false;
  }

  // Superuser roles have access to all role-gated features
  if (user.roles.includes('admin') || user.roles.includes('super_admin') || user.roles.includes('developer')) {
    return true;
  }

  // Check if user has ANY of the required roles
  return requiredRoles.some((role) =>
    user.roles?.includes(role)
  );
}

/**
 * Hook to check if user can access a resource based on permission
 * More readable alias for usePermission
 */
export function useCanAccess(permission: string | string[]): boolean {
  const permissions = Array.isArray(permission) ? permission : [permission];
  return usePermission(permissions);
}
