import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { usePermission } from '@/hooks/usePermission';
import { Loader2 } from 'lucide-react';

interface ProtectedPageProps {
    children: React.ReactNode;
    requiredPermissions: string | string[];
    fallback?: React.ReactNode;
}

/**
 * Wrapper component to protect pages based on permissions
 * Redirects to /403 if user doesn't have required permissions
 */
export function ProtectedPage({
    children,
    requiredPermissions,
    fallback,
}: ProtectedPageProps) {
    const { user, isLoading } = useAuth();
    const navigate = useNavigate();

    // Convert single permission to array
    const permissions = Array.isArray(requiredPermissions)
        ? requiredPermissions
        : [requiredPermissions];

    const hasPermission = usePermission(permissions);

    // Navigate in useEffect — NEVER during render (causes Error #185)
    React.useEffect(() => {
        if (isLoading) return;
        if (!user) {
            navigate('/login');
        } else if (!hasPermission) {
            navigate('/403');
        }
    }, [user, isLoading, hasPermission, navigate]);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    if (!user || !hasPermission) {
        if (!hasPermission && fallback) {
            return <>{fallback}</>;
        }
        return null;
    }

    return <>{children}</>;
}

/**
 * Hook version for more flexible permission checking
 */
export function usePageProtection(requiredPermissions: string | string[]): {
    isProtected: boolean;
    isLoading: boolean;
    user: any;
} {
    const { user, isLoading } = useAuth();
    const permissions = Array.isArray(requiredPermissions)
        ? requiredPermissions
        : [requiredPermissions];
    const hasPermission = usePermission(permissions);

    return {
        isProtected: hasPermission,
        isLoading,
        user,
    };
}
